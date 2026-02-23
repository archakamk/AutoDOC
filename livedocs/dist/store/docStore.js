import Database from 'better-sqlite3';
import path from 'node:path';
import { ensureLiveDocsDir, getDbPath } from '../utils/config.js';
import { createLogger } from '../utils/logger.js';
const log = createLogger('store');
/**
 * SQLite-backed store for all generated documentation, file metadata,
 * dependencies, changelog entries, and coverage data.
 */
export class DocStore {
    projectRoot;
    db;
    dbPath;
    constructor(projectRoot) {
        this.projectRoot = projectRoot;
        this.dbPath = getDbPath(projectRoot);
    }
    /** Initializes the database and creates tables */
    initialize() {
        ensureLiveDocsDir(this.projectRoot);
        this.db = new Database(this.dbPath);
        this.db.pragma('journal_mode = WAL');
        this.db.pragma('foreign_keys = ON');
        this.createTables();
        log.info('Database initialized', { path: this.dbPath });
    }
    createTables() {
        this.db.exec(`
      CREATE TABLE IF NOT EXISTS files (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        path TEXT UNIQUE NOT NULL,
        hash TEXT NOT NULL,
        last_parsed TEXT NOT NULL DEFAULT (datetime('now')),
        language TEXT NOT NULL DEFAULT 'unknown'
      );

      CREATE TABLE IF NOT EXISTS documentation (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        file_id INTEGER NOT NULL,
        doc_type TEXT NOT NULL,
        content_markdown TEXT NOT NULL,
        generated_at TEXT NOT NULL DEFAULT (datetime('now')),
        model_used TEXT NOT NULL DEFAULT '',
        prompt_tokens INTEGER NOT NULL DEFAULT 0,
        completion_tokens INTEGER NOT NULL DEFAULT 0,
        FOREIGN KEY (file_id) REFERENCES files(id) ON DELETE CASCADE,
        UNIQUE(file_id, doc_type)
      );

      CREATE TABLE IF NOT EXISTS dependencies (
        source_file_id INTEGER NOT NULL,
        target_file_id INTEGER NOT NULL,
        relationship_type TEXT NOT NULL DEFAULT 'imports',
        PRIMARY KEY (source_file_id, target_file_id),
        FOREIGN KEY (source_file_id) REFERENCES files(id) ON DELETE CASCADE,
        FOREIGN KEY (target_file_id) REFERENCES files(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS changelog (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        timestamp TEXT NOT NULL DEFAULT (datetime('now')),
        files_changed TEXT NOT NULL,
        summary TEXT NOT NULL,
        diff_description TEXT NOT NULL DEFAULT ''
      );

      CREATE TABLE IF NOT EXISTS coverage (
        file_id INTEGER PRIMARY KEY,
        total_exports INTEGER NOT NULL DEFAULT 0,
        documented_exports INTEGER NOT NULL DEFAULT 0,
        coverage_percentage REAL NOT NULL DEFAULT 0,
        last_checked TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (file_id) REFERENCES files(id) ON DELETE CASCADE
      );

      -- Full-text search index
      CREATE VIRTUAL TABLE IF NOT EXISTS docs_fts USING fts5(
        file_path,
        doc_type,
        content,
        content_rowid='rowid'
      );
    `);
    }
    /** Inserts or updates a file record */
    upsertFile(filePath, hash, language) {
        const relPath = path.relative(this.projectRoot, filePath);
        const stmt = this.db.prepare(`
      INSERT INTO files (path, hash, language, last_parsed)
      VALUES (?, ?, ?, datetime('now'))
      ON CONFLICT(path) DO UPDATE SET
        hash = excluded.hash,
        language = excluded.language,
        last_parsed = excluded.last_parsed
    `);
        stmt.run(relPath, hash, language);
        const row = this.db.prepare('SELECT id FROM files WHERE path = ?').get(relPath);
        return row?.id ?? 0;
    }
    /** Gets a file record by path */
    getFile(filePath) {
        const relPath = path.relative(this.projectRoot, filePath);
        return this.db.prepare('SELECT * FROM files WHERE path = ?').get(relPath);
    }
    /** Gets all file records */
    getAllFiles() {
        return this.db.prepare('SELECT * FROM files ORDER BY path').all();
    }
    /** Deletes a file and its associated docs */
    deleteFile(filePath) {
        const relPath = path.relative(this.projectRoot, filePath);
        this.db.prepare('DELETE FROM files WHERE path = ?').run(relPath);
    }
    /** Checks if a file's hash has changed */
    hasFileChanged(filePath, newHash) {
        const file = this.getFile(filePath);
        if (!file)
            return true;
        return file.hash !== newHash;
    }
    /** Upserts documentation for a file */
    upsertDoc(fileId, docType, contentMarkdown, modelUsed, promptTokens, completionTokens) {
        const stmt = this.db.prepare(`
      INSERT INTO documentation (file_id, doc_type, content_markdown, model_used, prompt_tokens, completion_tokens, generated_at)
      VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(file_id, doc_type) DO UPDATE SET
        content_markdown = excluded.content_markdown,
        model_used = excluded.model_used,
        prompt_tokens = excluded.prompt_tokens,
        completion_tokens = excluded.completion_tokens,
        generated_at = excluded.generated_at
    `);
        stmt.run(fileId, docType, contentMarkdown, modelUsed, promptTokens, completionTokens);
        // Update FTS index
        const filePath = this.db.prepare('SELECT path FROM files WHERE id = ?').get(fileId)?.path;
        if (filePath) {
            // Remove old FTS entry
            this.db.prepare('DELETE FROM docs_fts WHERE file_path = ? AND doc_type = ?').run(filePath, docType);
            // Insert new FTS entry
            this.db.prepare('INSERT INTO docs_fts (file_path, doc_type, content) VALUES (?, ?, ?)').run(filePath, docType, contentMarkdown);
        }
    }
    /** Gets all documentation for a file */
    getDocsForFile(filePath) {
        const relPath = path.relative(this.projectRoot, filePath);
        return this.db
            .prepare(`SELECT d.* FROM documentation d
         JOIN files f ON d.file_id = f.id
         WHERE f.path = ?
         ORDER BY d.doc_type`)
            .all(relPath);
    }
    /** Gets docs by relative path */
    getDocsByRelPath(relPath) {
        return this.db
            .prepare(`SELECT d.* FROM documentation d
         JOIN files f ON d.file_id = f.id
         WHERE f.path = ?
         ORDER BY d.doc_type`)
            .all(relPath);
    }
    /** Gets a specific doc type for a file */
    getDoc(filePath, docType) {
        const relPath = path.relative(this.projectRoot, filePath);
        return this.db
            .prepare(`SELECT d.* FROM documentation d
         JOIN files f ON d.file_id = f.id
         WHERE f.path = ? AND d.doc_type = ?`)
            .get(relPath, docType);
    }
    /** Full-text search across all docs */
    search(query, limit = 20) {
        const results = this.db
            .prepare(`SELECT file_path, doc_type, snippet(docs_fts, 2, '<mark>', '</mark>', '...', 64) as snippet,
                rank
         FROM docs_fts
         WHERE docs_fts MATCH ?
         ORDER BY rank
         LIMIT ?`)
            .all(query, limit);
        return results.map((r) => ({
            filePath: r.file_path,
            docType: r.doc_type,
            snippet: r.snippet,
            score: -r.rank, // FTS5 rank is negative, closer to 0 is better
        }));
    }
    /** Syncs dependencies from the in-memory graph to the database */
    syncDependencies(edges) {
        const deleteAll = this.db.prepare('DELETE FROM dependencies');
        const insert = this.db.prepare(`
      INSERT OR IGNORE INTO dependencies (source_file_id, target_file_id, relationship_type)
      SELECT s.id, t.id, ?
      FROM files s, files t
      WHERE s.path = ? AND t.path = ?
    `);
        const transaction = this.db.transaction(() => {
            deleteAll.run();
            for (const edge of edges) {
                const sourceRel = path.relative(this.projectRoot, edge.source);
                const targetRel = path.relative(this.projectRoot, edge.target);
                insert.run(edge.relationship, sourceRel, targetRel);
            }
        });
        transaction();
    }
    /** Gets all dependencies from the database */
    getAllDependencies() {
        const rows = this.db
            .prepare(`SELECT s.path as source, t.path as target, d.relationship_type as relationship
         FROM dependencies d
         JOIN files s ON d.source_file_id = s.id
         JOIN files t ON d.target_file_id = t.id`)
            .all();
        return rows.map((r) => ({
            source: path.join(this.projectRoot, r.source),
            target: path.join(this.projectRoot, r.target),
            relationship: r.relationship,
        }));
    }
    /** Adds a changelog entry */
    addChangelogEntry(filesChanged, summary, diffDescription = '') {
        const relPaths = filesChanged.map((f) => f.startsWith('/') ? path.relative(this.projectRoot, f) : f);
        this.db
            .prepare(`INSERT INTO changelog (files_changed, summary, diff_description)
         VALUES (?, ?, ?)`)
            .run(JSON.stringify(relPaths), summary, diffDescription);
    }
    /** Gets recent changelog entries */
    getChangelog(limit = 50) {
        return this.db
            .prepare('SELECT * FROM changelog ORDER BY timestamp DESC LIMIT ?')
            .all(limit);
    }
    /** Updates coverage data for a file */
    updateCoverage(fileId, totalExports, documentedExports) {
        const pct = totalExports > 0 ? (documentedExports / totalExports) * 100 : 0;
        this.db
            .prepare(`INSERT INTO coverage (file_id, total_exports, documented_exports, coverage_percentage, last_checked)
         VALUES (?, ?, ?, ?, datetime('now'))
         ON CONFLICT(file_id) DO UPDATE SET
           total_exports = excluded.total_exports,
           documented_exports = excluded.documented_exports,
           coverage_percentage = excluded.coverage_percentage,
           last_checked = excluded.last_checked`)
            .run(fileId, totalExports, documentedExports, pct);
    }
    /** Gets coverage data for all files */
    getCoverageData() {
        return this.db
            .prepare(`SELECT c.file_id as fileId, f.path as filePath,
                c.total_exports as totalExports, c.documented_exports as documentedExports,
                c.coverage_percentage as coveragePercent
         FROM coverage c
         JOIN files f ON c.file_id = f.id
         ORDER BY f.path`)
            .all();
    }
    /** Gets overall project statistics */
    getStats() {
        const totalFiles = this.db.prepare('SELECT COUNT(*) as count FROM files').get().count;
        const documentedFiles = this.db
            .prepare('SELECT COUNT(DISTINCT file_id) as count FROM documentation')
            .get().count;
        const lastUpdate = this.db
            .prepare('SELECT MAX(generated_at) as last_update FROM documentation')
            .get().last_update;
        const staleFiles = 0; // Would compare file hash vs last doc generation
        return {
            totalFiles,
            documentedFiles,
            staleFiles,
            undocumentedFiles: totalFiles - documentedFiles,
            coveragePercent: totalFiles > 0 ? (documentedFiles / totalFiles) * 100 : 0,
            lastUpdate,
        };
    }
    /** Gets file tree structure for the sidebar */
    getFileTree() {
        return this.db
            .prepare(`SELECT f.path, f.language,
                CASE WHEN d.file_id IS NOT NULL THEN 1 ELSE 0 END as hasDoc
         FROM files f
         LEFT JOIN (SELECT DISTINCT file_id FROM documentation) d ON f.id = d.file_id
         ORDER BY f.path`)
            .all();
    }
    /** Gets token usage statistics */
    getTokenStats() {
        const row = this.db
            .prepare(`SELECT COALESCE(SUM(prompt_tokens), 0) as totalPrompt,
                COALESCE(SUM(completion_tokens), 0) as totalCompletion
         FROM documentation`)
            .get();
        // Rough cost estimate (Sonnet pricing)
        const totalCost = (row.totalPrompt / 1_000_000) * 3 + (row.totalCompletion / 1_000_000) * 15;
        return { ...row, totalCost };
    }
    /** Closes the database connection */
    close() {
        if (this.db) {
            this.db.close();
            log.debug('Database closed');
        }
    }
}
//# sourceMappingURL=docStore.js.map