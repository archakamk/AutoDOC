import { createLogger } from '../utils/logger.js';
const log = createLogger('impact-analyzer');
/**
 * Determines which files need their documentation updated
 * when a given file changes, based on the dependency graph.
 */
export class ChangeImpactAnalyzer {
    graph;
    constructor(graph) {
        this.graph = graph;
    }
    /**
     * Gets all files whose docs might be stale due to a change in the given file.
     * Includes direct dependents and files up to `maxDepth` hops away.
     */
    getImpactedFiles(changedFile, maxDepth = 2) {
        const impacted = this.graph.getTransitiveDependents(changedFile, maxDepth);
        log.debug(`Impact analysis for ${changedFile}`, {
            directDependents: this.graph.getDependents(changedFile).length,
            totalImpacted: impacted.size,
        });
        return [...impacted];
    }
    /**
     * For a batch of changed files, computes the full set of impacted files,
     * deduplicating and prioritizing.
     */
    getImpactedFilesForBatch(changedFiles) {
        const allImpacted = new Set();
        const changedSet = new Set(changedFiles);
        for (const file of changedFiles) {
            const impacted = this.getImpactedFiles(file);
            for (const f of impacted) {
                if (!changedSet.has(f)) {
                    allImpacted.add(f);
                }
            }
        }
        return [...allImpacted];
    }
    /**
     * Returns the impact radius score for a file (how many files would be
     * affected if this file changes). Higher = more central/critical.
     */
    getImpactScore(filePath) {
        return this.graph.getTransitiveDependents(filePath, 5).size;
    }
    /**
     * Returns all files sorted by their impact score (most impactful first).
     * Useful for the coverage report to show critical files.
     */
    getFilesByImpact() {
        const files = this.graph.getAllNodes();
        return files
            .map((path) => ({ path, score: this.getImpactScore(path) }))
            .sort((a, b) => b.score - a.score);
    }
}
//# sourceMappingURL=changeImpactAnalyzer.js.map