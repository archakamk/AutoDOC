import type { LiveDocsConfig } from '../utils/config.js';
import { DocStore } from '../store/docStore.js';
import type { FileChange } from '../watcher/changeDetector.js';
/**
 * Auto-generates changelog entries from detected file changes.
 * Uses Claude to summarize what changed and why.
 */
export declare class ChangelogGenerator {
    private config;
    private store;
    private client;
    private rateLimiter;
    constructor(config: LiveDocsConfig, store: DocStore);
    /** Generates a changelog entry for a batch of file changes */
    generateEntry(changes: FileChange[], affectedDocs: string[]): Promise<{
        summary: string;
        description: string;
    }>;
    private generateSimpleSummary;
}
//# sourceMappingURL=changelogGenerator.d.ts.map