import chokidar, { type FSWatcher } from 'chokidar';
import path from 'node:path';
import { createLogger } from '../utils/logger.js';
import type { LiveDocsConfig } from '../utils/config.js';
import { ChangeDetector, type FileChange } from './changeDetector.js';

const log = createLogger('watcher');

/** Callback invoked when a batch of file changes is ready */
export type ChangeCallback = (changes: FileChange[]) => Promise<void>;

/**
 * Watches a project directory for file changes using chokidar.
 * Debounces rapid changes and batches them into single update cycles.
 */
export class FileWatcher {
  private watcher: FSWatcher | null = null;
  private dirtyQueue: FileChange[] = [];
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly changeDetector: ChangeDetector;
  private processing = false;

  constructor(
    private readonly projectRoot: string,
    private readonly config: LiveDocsConfig,
    private readonly onChange: ChangeCallback
  ) {
    this.changeDetector = new ChangeDetector();
  }

  /** Starts watching for file changes */
  start(): void {
    const watchPaths = this.config.watch.include.map((p) =>
      path.join(this.projectRoot, p)
    );

    const ignored: string[] = this.config.watch.exclude.map((pattern) => {
      if (pattern.startsWith('**') || pattern.startsWith('*')) return pattern;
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

    this.watcher.on('add', (filePath: string) => this.handleEvent('add', filePath));
    this.watcher.on('change', (filePath: string) => this.handleEvent('change', filePath));
    this.watcher.on('unlink', (filePath: string) => this.handleEvent('unlink', filePath));

    this.watcher.on('error', (err: unknown) => {
      log.error('Watcher error', { error: String(err) });
    });

    this.watcher.on('ready', () => {
      log.info('File watcher ready');
    });
  }

  /** Stops the file watcher */
  stop(): void {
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
  get queueSize(): number {
    return this.dirtyQueue.length;
  }

  /** Whether the watcher is actively processing changes */
  get isProcessing(): boolean {
    return this.processing;
  }

  private handleEvent(eventType: 'add' | 'change' | 'unlink', filePath: string): void {
    // Only process source files
    if (!this.isSourceFile(filePath)) return;

    const change = this.changeDetector.processRawEvent(eventType, filePath);
    if (change) {
      this.dirtyQueue.push(change);
      log.debug(`File ${change.type}: ${change.path}`);
    }

    this.scheduleBatch();
  }

  private scheduleBatch(): void {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }

    this.debounceTimer = setTimeout(async () => {
      // Flush any pending deletes
      const flushed = this.changeDetector.flushPendingDeletes();
      this.dirtyQueue.push(...flushed);

      if (this.dirtyQueue.length === 0) return;

      // Deduplicate: keep the latest change per path
      const changeMap = new Map<string, FileChange>();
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
      } catch (err) {
        log.error('Error processing changes', { error: String(err) });
      } finally {
        this.processing = false;
      }
    }, this.config.watch.debounceMs);
  }

  private isSourceFile(filePath: string): boolean {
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
