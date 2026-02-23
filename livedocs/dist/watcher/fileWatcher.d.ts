import type { LiveDocsConfig } from '../utils/config.js';
import { type FileChange } from './changeDetector.js';
/** Callback invoked when a batch of file changes is ready */
export type ChangeCallback = (changes: FileChange[]) => Promise<void>;
/**
 * Watches a project directory for file changes using chokidar.
 * Debounces rapid changes and batches them into single update cycles.
 */
export declare class FileWatcher {
    private readonly projectRoot;
    private readonly config;
    private readonly onChange;
    private watcher;
    private dirtyQueue;
    private debounceTimer;
    private readonly changeDetector;
    private processing;
    constructor(projectRoot: string, config: LiveDocsConfig, onChange: ChangeCallback);
    /** Starts watching for file changes */
    start(): void;
    /** Stops the file watcher */
    stop(): void;
    /** Returns the current number of files in the dirty queue */
    get queueSize(): number;
    /** Whether the watcher is actively processing changes */
    get isProcessing(): boolean;
    private handleEvent;
    private scheduleBatch;
    private isSourceFile;
}
//# sourceMappingURL=fileWatcher.d.ts.map