import type { LiveDocsConfig } from '../utils/config.js';
/**
 * Maintains the current state of the codebase by scanning directories,
 * computing file hashes, and tracking which files exist.
 */
export declare class CodebaseSnapshot {
    private readonly rootDir;
    private readonly config;
    private fileHashes;
    constructor(rootDir: string, config: LiveDocsConfig);
    /**
     * Scans the project directory and returns a list of all source file paths.
     * Respects include/exclude patterns from the configuration.
     */
    scan(): Promise<string[]>;
    /** Computes and caches a SHA-256 hash of a file's contents */
    computeHash(filePath: string): string;
    /** Gets the cached hash for a file, or computes it */
    getHash(filePath: string): string;
    /** Checks if a file has changed since its hash was last computed */
    hasChanged(filePath: string): boolean;
    private isExcluded;
    private isSourceFile;
}
//# sourceMappingURL=codebaseSnapshot.d.ts.map