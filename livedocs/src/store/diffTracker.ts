import { createLogger } from '../utils/logger.js';

const log = createLogger('diff-tracker');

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
export class DiffTracker {
  private previousDocs: Map<string, Map<string, string>> = new Map();

  /** Records the current documentation for later comparison */
  recordDoc(filePath: string, docType: string, content: string): void {
    if (!this.previousDocs.has(filePath)) {
      this.previousDocs.set(filePath, new Map());
    }
    this.previousDocs.get(filePath)!.set(docType, content);
  }

  /** Computes the diff between previous and new documentation */
  computeDiff(filePath: string, docType: string, newContent: string): DocDiff {
    const previousContent = this.previousDocs.get(filePath)?.get(docType) ?? null;

    let changeType: DocDiff['changeType'];
    if (previousContent === null) {
      changeType = 'added';
    } else if (previousContent === newContent) {
      changeType = 'unchanged';
    } else {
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
  summarizeDiff(diff: DocDiff): string {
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
  clearFile(filePath: string): void {
    this.previousDocs.delete(filePath);
  }

  /** Clears all tracked docs */
  clearAll(): void {
    this.previousDocs.clear();
  }
}
