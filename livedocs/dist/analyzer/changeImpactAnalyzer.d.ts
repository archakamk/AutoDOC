import { DependencyGraph } from './dependencyGraph.js';
/**
 * Determines which files need their documentation updated
 * when a given file changes, based on the dependency graph.
 */
export declare class ChangeImpactAnalyzer {
    private graph;
    constructor(graph: DependencyGraph);
    /**
     * Gets all files whose docs might be stale due to a change in the given file.
     * Includes direct dependents and files up to `maxDepth` hops away.
     */
    getImpactedFiles(changedFile: string, maxDepth?: number): string[];
    /**
     * For a batch of changed files, computes the full set of impacted files,
     * deduplicating and prioritizing.
     */
    getImpactedFilesForBatch(changedFiles: string[]): string[];
    /**
     * Returns the impact radius score for a file (how many files would be
     * affected if this file changes). Higher = more central/critical.
     */
    getImpactScore(filePath: string): number;
    /**
     * Returns all files sorted by their impact score (most impactful first).
     * Useful for the coverage report to show critical files.
     */
    getFilesByImpact(): Array<{
        path: string;
        score: number;
    }>;
}
//# sourceMappingURL=changeImpactAnalyzer.d.ts.map