/** Types of file changes detected by the watcher */
export type ChangeType = 'add' | 'modify' | 'delete' | 'rename';
/** A structured file change event */
export interface FileChange {
    type: ChangeType;
    path: string;
    oldPath?: string;
    timestamp: number;
}
/**
 * Detects rename operations from add/delete pairs.
 * When a file is deleted and another is added within a short window,
 * and they share similar content or naming, it's likely a rename.
 */
export declare class ChangeDetector {
    private pendingDeletes;
    private readonly renameWindowMs;
    constructor(renameWindowMs?: number);
    /**
     * Processes raw file system events and produces structured change events,
     * coalescing add+delete pairs into rename events when appropriate.
     */
    processRawEvent(eventType: 'add' | 'change' | 'unlink', filePath: string): FileChange | null;
    /**
     * Flushes any pending delete events that weren't matched with adds.
     * Should be called after the debounce window to emit remaining deletes.
     */
    flushPendingDeletes(): FileChange[];
}
//# sourceMappingURL=changeDetector.d.ts.map