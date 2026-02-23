/** Tracks what changed between documentation runs */
export interface DocDiff {
    filePath: string;
    previousDoc: string | null;
    currentDoc: string;
    changeType: 'added' | 'modified' | 'unchanged';
}
/**
 * Tracks changes in generated documentation between runs,
 * enabling changelog generation with meaningful diffs.
 */
export declare class DiffTracker {
    private previousDocs;
    /** Records the current documentation for later comparison */
    recordDoc(filePath: string, docType: string, content: string): void;
    /** Computes the diff between previous and new documentation */
    computeDiff(filePath: string, docType: string, newContent: string): DocDiff;
    /** Generates a simple text diff summary */
    summarizeDiff(diff: DocDiff): string;
    /** Clears stored docs for a file */
    clearFile(filePath: string): void;
    /** Clears all tracked docs */
    clearAll(): void;
}
//# sourceMappingURL=diffTracker.d.ts.map