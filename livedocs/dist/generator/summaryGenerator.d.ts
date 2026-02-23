import type { LiveDocsConfig } from '../utils/config.js';
import { DocStore } from '../store/docStore.js';
import { DependencyGraph } from '../analyzer/dependencyGraph.js';
/**
 * Generates project-level and module-level summary documentation.
 * Produces architecture overviews and module indices.
 */
export declare class SummaryGenerator {
    private config;
    private store;
    private depGraph;
    private client;
    private rateLimiter;
    private templateEngine;
    constructor(config: LiveDocsConfig, store: DocStore, depGraph: DependencyGraph);
    /** Generates the project architecture overview */
    generateArchitectureOverview(projectRoot: string): Promise<string | null>;
    /** Generates the module index */
    generateModuleIndex(): Promise<string | null>;
    /** Generates a summary for a specific directory */
    generateDirectorySummary(dirPath: string, files: Array<{
        path: string;
        language: string;
    }>): Promise<string | null>;
    private callClaude;
}
//# sourceMappingURL=summaryGenerator.d.ts.map