import type { LiveDocsConfig } from '../utils/config.js';
import { DocStore } from '../store/docStore.js';
import { DependencyGraph } from '../analyzer/dependencyGraph.js';
/** Stats returned after a documentation generation run */
export interface GenerationStats {
    documented: number;
    skipped: number;
    failed: number;
    apiCalls: number;
    totalTokens: number;
}
/**
 * Orchestrates documentation generation using the Claude API.
 * Manages batching, rate limiting, caching, and storage of results.
 */
export declare class DocGenerator {
    private config;
    private store;
    private depGraph;
    private client;
    private rateLimiter;
    private templateEngine;
    private parserFactory;
    constructor(config: LiveDocsConfig, store: DocStore, depGraph: DependencyGraph);
    /**
     * Generates documentation for a list of files.
     * Batches files according to config, respects rate limits, and caches results.
     */
    generateAll(files: string[], projectRoot: string): Promise<GenerationStats>;
    /**
     * Generates a project-level architecture overview and module index.
     */
    generateProjectDocs(projectRoot: string): Promise<void>;
    private processBatch;
    private callClaude;
}
//# sourceMappingURL=docGenerator.d.ts.map