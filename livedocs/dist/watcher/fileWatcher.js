import chokidar from 'chokidar';
import path from 'node:path';
import { createLogger } from '../utils/logger.js';
import { ChangeDetector } from './changeDetector.js';
const log = createLogger('watcher');
/**
 * Watches a project directory for file changes using chokidar.
 * Debounces rapid changes and batches them into single update cycles.
 */
export class FileWatcher {
    projectRoot;
    config;
    onChange;
    watcher = null;
    dirtyQueue = [];
    debounceTimer = null;
    changeDetector;
    processing = false;
    constructor(projectRoot, config, onChange) {
        this.projectRoot = projectRoot;
        this.config = config;
        this.onChange = onChange;
        this.changeDetector = new ChangeDetector();
    }
    /** Starts watching for file changes */
    start() {
        const watchPaths = this.config.watch.include.map((p) => path.join(this.projectRoot, p));
        const ignored = this.config.watch.exclude.map((pattern) => {
            if (pattern.startsWith('**') || pattern.startsWith('*'))
                return pattern;
            return path.join(this.projectRoot, pattern);
        });
        // Also ignore hidden dirs and .livedocs
        ignored.push('**/.*', path.join(this.projectRoot, '.livedocs'));
        this.watcher = chokidar.watch(watchPaths, {
            ignored,
            persistent: true,
            ignoreInitial: true,
            awaitWriteFinish: {
                stabilityThreshold: 100,
                pollInterval: 50,
            },
        });
        this.watcher.on('add', (filePath) => this.handleEvent('add', filePath));
        this.watcher.on('change', (filePath) => this.handleEvent('change', filePath));
        this.watcher.on('unlink', (filePath) => this.handleEvent('unlink', filePath));
        this.watcher.on('error', (err) => {
            log.error('Watcher error', { error: String(err) });
        });
        this.watcher.on('ready', () => {
            log.info('File watcher ready');
        });
    }
    /** Stops the file watcher */
    stop() {
        if (this.debounceTimer) {
            clearTimeout(this.debounceTimer);
            this.debounceTimer = null;
        }
        if (this.watcher) {
            this.watcher.close();
            this.watcher = null;
        }
        log.info('File watcher stopped');
    }
    /** Returns the current number of files in the dirty queue */
    get queueSize() {
        return this.dirtyQueue.length;
    }
    /** Whether the watcher is actively processing changes */
    get isProcessing() {
        return this.processing;
    }
    handleEvent(eventType, filePath) {
        // Only process source files
        if (!this.isSourceFile(filePath))
            return;
        const change = this.changeDetector.processRawEvent(eventType, filePath);
        if (change) {
            this.dirtyQueue.push(change);
            log.debug(`File ${change.type}: ${change.path}`);
        }
        this.scheduleBatch();
    }
    scheduleBatch() {
        if (this.debounceTimer) {
            clearTimeout(this.debounceTimer);
        }
        this.debounceTimer = setTimeout(async () => {
            // Flush any pending deletes
            const flushed = this.changeDetector.flushPendingDeletes();
            this.dirtyQueue.push(...flushed);
            if (this.dirtyQueue.length === 0)
                return;
            // Deduplicate: keep the latest change per path
            const changeMap = new Map();
            for (const change of this.dirtyQueue) {
                changeMap.set(change.path, change);
            }
            const batch = [...changeMap.values()];
            this.dirtyQueue = [];
            if (this.processing) {
                // Re-queue if already processing
                this.dirtyQueue.push(...batch);
                this.scheduleBatch();
                return;
            }
            this.processing = true;
            try {
                await this.onChange(batch);
            }
            catch (err) {
                log.error('Error processing changes', { error: String(err) });
            }
            finally {
                this.processing = false;
            }
        }, this.config.watch.debounceMs);
    }
    isSourceFile(filePath) {
        const ext = path.extname(filePath).toLowerCase();
        const sourceExts = new Set([
            '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs',
            '.py', '.rb', '.go', '.rs', '.java', '.kt',
            '.c', '.cpp', '.h', '.hpp', '.cs', '.swift',
            '.vue', '.svelte', '.astro',
        ]);
        return sourceExts.has(ext);
    }
}
//# sourceMappingURL=fileWatcher.js.map