import type { DependencyEdge } from '../analyzer/dependencyGraph.js';
/** A file record from the database */
export interface FileRecord {
    id: number;
    path: string;
    hash: string;
    last_parsed: string;
    language: string;
}
/** A documentation record */
export interface DocRecord {
    id: number;
    file_id: number;
    doc_type: string;
    content_markdown: string;
    generated_at: string;
    model_used: string;
    prompt_tokens: number;
    completion_tokens: number;
}
/** A changelog entry */
export interface ChangelogEntry {
    id: number;
    timestamp: string;
    files_changed: string;
    summary: string;
    diff_description: string;
}
/** A search result */
export interface SearchResult {
    filePath: string;
    docType: string;
    snippet: string;
    score: number;
}
/** Overall documentation stats */
export interface DocStats {
    totalFiles: number;
    documentedFiles: number;
    staleFiles: number;
    undocumentedFiles: number;
    coveragePercent: number;
    lastUpdate: string | null;
}
/** Coverage data for a single file */
export interface FileCoverage {
    fileId: number;
    filePath: string;
    totalExports: number;
    documentedExports: number;
    coveragePercent: number;
}
/**
 * SQLite-backed store for all generated documentation, file metadata,
 * dependencies, changelog entries, and coverage data.
 */
export declare class DocStore {
    private projectRoot;
    private db;
    private readonly dbPath;
    constructor(projectRoot: string);
    /** Initializes the database and creates tables */
    initialize(): void;
    private createTables;
    /** Inserts or updates a file record */
    upsertFile(filePath: string, hash: string, language: string): number;
    /** Gets a file record by path */
    getFile(filePath: string): FileRecord | undefined;
    /** Gets all file records */
    getAllFiles(): FileRecord[];
    /** Deletes a file and its associated docs */
    deleteFile(filePath: string): void;
    /** Checks if a file's hash has changed */
    hasFileChanged(filePath: string, newHash: string): boolean;
    /** Upserts documentation for a file */
    upsertDoc(fileId: number, docType: string, contentMarkdown: string, modelUsed: string, promptTokens: number, completionTokens: number): void;
    /** Gets all documentation for a file */
    getDocsForFile(filePath: string): DocRecord[];
    /** Gets docs by relative path */
    getDocsByRelPath(relPath: string): DocRecord[];
    /** Gets a specific doc type for a file */
    getDoc(filePath: string, docType: string): DocRecord | undefined;
    /** Full-text search across all docs */
    search(query: string, limit?: number): SearchResult[];
    /** Syncs dependencies from the in-memory graph to the database */
    syncDependencies(edges: DependencyEdge[]): void;
    /** Gets all dependencies from the database */
    getAllDependencies(): DependencyEdge[];
    /** Adds a changelog entry */
    addChangelogEntry(filesChanged: string[], summary: string, diffDescription?: string): void;
    /** Gets recent changelog entries */
    getChangelog(limit?: number): ChangelogEntry[];
    /** Updates coverage data for a file */
    updateCoverage(fileId: number, totalExports: number, documentedExports: number): void;
    /** Gets coverage data for all files */
    getCoverageData(): FileCoverage[];
    /** Gets overall project statistics */
    getStats(): DocStats;
    /** Gets file tree structure for the sidebar */
    getFileTree(): Array<{
        path: string;
        language: string;
        hasDoc: boolean;
    }>;
    /** Gets token usage statistics */
    getTokenStats(): {
        totalPrompt: number;
        totalCompletion: number;
        totalCost: number;
    };
    /** Closes the database connection */
    close(): void;
}
//# sourceMappingURL=docStore.d.ts.map