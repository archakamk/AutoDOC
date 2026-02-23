import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createLogger } from '../utils/logger.js';
import type { LiveDocsConfig } from '../utils/config.js';

const log = createLogger('snapshot');

/**
 * Maintains the current state of the codebase by scanning directories,
 * computing file hashes, and tracking which files exist.
 */
export class CodebaseSnapshot {
  private fileHashes: Map<string, string> = new Map();

  constructor(
    private readonly rootDir: string,
    private readonly config: LiveDocsConfig
  ) {}

  /**
   * Scans the project directory and returns a list of all source file paths.
   * Respects include/exclude patterns from the configuration.
   * If include patterns are specific file paths (no glob wildcards), returns only those files.
   */
  async scan(): Promise<string[]> {
    const includePatterns = this.config.watch.include;
    const excludeSet = new Set(this.config.watch.exclude);

    // Check if all include patterns are specific file paths (no glob wildcards)
    const allSpecificFiles = includePatterns.every(
      (p) => !p.includes('*') && !p.includes('?') && path.extname(p) !== ''
    );

    if (allSpecificFiles) {
      // Return only the explicitly listed files that exist
      const files: string[] = [];
      for (const pattern of includePatterns) {
        const fullPath = path.resolve(this.rootDir, pattern);
        if (fs.existsSync(fullPath)) {
          files.push(fullPath);
        } else {
          log.warn(`Included file not found: ${pattern}`);
        }
      }
      log.debug(`Using ${files.length} explicitly included files`);
      return files;
    }

    // Otherwise, walk directories with glob-based include/exclude
    const files: string[] = [];

    const walk = (dir: string): void => {
      let entries: fs.Dirent[];
      try {
        entries = fs.readdirSync(dir, { withFileTypes: true });
      } catch {
        return;
      }

      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        const relPath = path.relative(this.rootDir, fullPath);

        // Skip excluded directories and hidden files
        if (entry.name.startsWith('.')) continue;
        if (this.isExcluded(relPath, excludeSet)) continue;

        if (entry.isDirectory()) {
          walk(fullPath);
        } else if (entry.isFile() && this.isSourceFile(entry.name)) {
          files.push(fullPath);
        }
      }
    };

    walk(this.rootDir);
    log.debug(`Scanned ${files.length} source files`);
    return files;
  }

  /** Computes and caches a SHA-256 hash of a file's contents */
  computeHash(filePath: string): string {
    const content = fs.readFileSync(filePath, 'utf-8');
    const hash = crypto.createHash('sha256').update(content).digest('hex').slice(0, 16);
    this.fileHashes.set(filePath, hash);
    return hash;
  }

  /** Gets the cached hash for a file, or computes it */
  getHash(filePath: string): string {
    return this.fileHashes.get(filePath) ?? this.computeHash(filePath);
  }

  /** Checks if a file has changed since its hash was last computed */
  hasChanged(filePath: string): boolean {
    const oldHash = this.fileHashes.get(filePath);
    if (!oldHash) return true;
    const newHash = this.computeHash(filePath);
    return oldHash !== newHash;
  }

  private isExcluded(relPath: string, excludeSet: Set<string>): boolean {
    const parts = relPath.split(path.sep);

    for (const pattern of excludeSet) {
      // Simple directory match
      if (!pattern.includes('*') && !pattern.includes('?')) {
        if (parts.includes(pattern) || relPath.startsWith(pattern)) return true;
        continue;
      }

      // Glob-like pattern match for **/*.test.* style patterns
      if (pattern.startsWith('**')) {
        const suffix = pattern.slice(3); // Remove **/
        if (suffix.includes('*')) {
          const parts2 = suffix.split('*').filter(Boolean);
          if (parts2.every((part) => relPath.includes(part))) return true;
        } else if (relPath.includes(suffix)) {
          return true;
        }
      }
    }

    return false;
  }

  private isSourceFile(filename: string): boolean {
    const ext = path.extname(filename).toLowerCase();
    const sourceExts = new Set([
      '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs',
      '.py', '.rb', '.go', '.rs', '.java', '.kt',
      '.c', '.cpp', '.h', '.hpp', '.cs', '.swift',
      '.vue', '.svelte', '.astro',
    ]);
    return sourceExts.has(ext);
  }
}
