import { createLogger } from '../utils/logger.js';
const log = createLogger('diff-tracker');
/**
 * Tracks changes in generated documentation between runs,
 * enabling changelog generation with meaningful diffs.
 */
export class DiffTracker {
    previousDocs = new Map();
    /** Records the current documentation for later comparison */
    recordDoc(filePath, docType, content) {
        if (!this.previousDocs.has(filePath)) {
            this.previousDocs.set(filePath, new Map());
        }
        this.previousDocs.get(filePath).set(docType, content);
    }
    /** Computes the diff between previous and new documentation */
    computeDiff(filePath, docType, newContent) {
        const previousContent = this.previousDocs.get(filePath)?.get(docType) ?? null;
        let changeType;
        if (previousContent === null) {
            changeType = 'added';
        }
        else if (previousContent === newContent) {
            changeType = 'unchanged';
        }
        else {
            changeType = 'modified';
        }
        return {
            filePath,
            previousDoc: previousContent,
            currentDoc: newContent,
            changeType,
        };
    }
    /** Generates a simple text diff summary */
    summarizeDiff(diff) {
        if (diff.changeType === 'added') {
            return `New documentation generated for ${diff.filePath}`;
        }
        if (diff.changeType === 'unchanged') {
            return `No changes in documentation for ${diff.filePath}`;
        }
        // Count approximate changes
        const oldLines = diff.previousDoc?.split('\n') ?? [];
        const newLines = diff.currentDoc.split('\n');
        const added = Math.max(0, newLines.length - oldLines.length);
        const removed = Math.max(0, oldLines.length - newLines.length);
        return `Documentation updated for ${diff.filePath}: ~${added} lines added, ~${removed} lines removed`;
    }
    /** Clears stored docs for a file */
    clearFile(filePath) {
        this.previousDocs.delete(filePath);
    }
    /** Clears all tracked docs */
    clearAll() {
        this.previousDocs.clear();
    }
}
//# sourceMappingURL=diffTracker.js.map