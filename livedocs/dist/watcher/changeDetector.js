/**
 * Detects rename operations from add/delete pairs.
 * When a file is deleted and another is added within a short window,
 * and they share similar content or naming, it's likely a rename.
 */
export class ChangeDetector {
    pendingDeletes = new Map();
    renameWindowMs;
    constructor(renameWindowMs = 500) {
        this.renameWindowMs = renameWindowMs;
    }
    /**
     * Processes raw file system events and produces structured change events,
     * coalescing add+delete pairs into rename events when appropriate.
     */
    processRawEvent(eventType, filePath) {
        const now = Date.now();
        if (eventType === 'unlink') {
            // Store delete event, might be part of a rename
            this.pendingDeletes.set(filePath, { path: filePath, timestamp: now });
            // Schedule a check - if no matching add comes, emit the delete
            return null;
        }
        if (eventType === 'add') {
            // Check if this matches a recent delete (rename detection)
            const basename = getBasename(filePath);
            for (const [deletedPath, deleteInfo] of this.pendingDeletes) {
                if (now - deleteInfo.timestamp < this.renameWindowMs &&
                    getBasename(deletedPath) === basename) {
                    this.pendingDeletes.delete(deletedPath);
                    return {
                        type: 'rename',
                        path: filePath,
                        oldPath: deletedPath,
                        timestamp: now,
                    };
                }
            }
            return { type: 'add', path: filePath, timestamp: now };
        }
        if (eventType === 'change') {
            return { type: 'modify', path: filePath, timestamp: now };
        }
        return null;
    }
    /**
     * Flushes any pending delete events that weren't matched with adds.
     * Should be called after the debounce window to emit remaining deletes.
     */
    flushPendingDeletes() {
        const now = Date.now();
        const changes = [];
        for (const [path, info] of this.pendingDeletes) {
            if (now - info.timestamp >= this.renameWindowMs) {
                changes.push({ type: 'delete', path, timestamp: info.timestamp });
                this.pendingDeletes.delete(path);
            }
        }
        return changes;
    }
}
function getBasename(filePath) {
    const parts = filePath.split('/');
    return parts[parts.length - 1] || filePath;
}
//# sourceMappingURL=changeDetector.js.map