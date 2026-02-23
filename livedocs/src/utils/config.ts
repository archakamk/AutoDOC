import fs from 'node:fs';
import path from 'node:path';

/** Watch configuration for file system monitoring */
export interface WatchConfig {
  include: string[];
  exclude: string[];
  debounceMs: number;
}

/** Documentation generation configuration */
export interface GenerationConfig {
  model: string;
  maxApiCallsPerMinute: number;
  batchSize: number;
  generateExamples: boolean;
  docTypes: string[];
}

/** Web server configuration */
export interface ServerConfig {
  port: number;
  openBrowserOnStart: boolean;
}

/** Language parser configuration */
export interface LanguageConfig {
  parser: string;
}

/** Root configuration for LiveDocs */
export interface LiveDocsConfig {
  watch: WatchConfig;
  generation: GenerationConfig;
  server: ServerConfig;
  languages: Record<string, LanguageConfig>;
}

const CONFIG_FILENAME = 'livedocs.config.json';

const DEFAULT_CONFIG: LiveDocsConfig = {
  watch: {
    include: ['src/**/*', 'lib/**/*'],
    exclude: ['node_modules', 'dist', '.livedocs', '**/*.test.*', '**/*.spec.*'],
    debounceMs: 300,
  },
  generation: {
    model: 'claude-sonnet-4-20250514',
    maxApiCallsPerMinute: 10,
    batchSize: 5,
    generateExamples: true,
    docTypes: ['overview', 'functions', 'relationships'],
  },
  server: {
    port: 4040,
    openBrowserOnStart: true,
  },
  languages: {
    typescript: { parser: 'typescript-ast' },
    python: { parser: 'regex' },
    default: { parser: 'generic' },
  },
};

/** Resolves the path to the config file, searching upward from cwd */
export function findConfigPath(startDir?: string): string | null {
  let dir = startDir ?? process.cwd();
  while (true) {
    const candidate = path.join(dir, CONFIG_FILENAME);
    if (fs.existsSync(candidate)) return candidate;
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

/** Loads the LiveDocs configuration from disk, merging with defaults */
export function loadConfig(projectRoot?: string): LiveDocsConfig {
  const root = projectRoot ?? process.cwd();
  const configPath = path.join(root, CONFIG_FILENAME);

  if (!fs.existsSync(configPath)) {
    return { ...DEFAULT_CONFIG };
  }

  const raw = fs.readFileSync(configPath, 'utf-8');
  const userConfig = JSON.parse(raw) as Partial<LiveDocsConfig>;

  return {
    watch: { ...DEFAULT_CONFIG.watch, ...userConfig.watch },
    generation: { ...DEFAULT_CONFIG.generation, ...userConfig.generation },
    server: { ...DEFAULT_CONFIG.server, ...userConfig.server },
    languages: { ...DEFAULT_CONFIG.languages, ...userConfig.languages },
  };
}

/** Writes a default config file to the given project root */
export function writeDefaultConfig(projectRoot: string): string {
  const configPath = path.join(projectRoot, CONFIG_FILENAME);
  fs.writeFileSync(configPath, JSON.stringify(DEFAULT_CONFIG, null, 2) + '\n', 'utf-8');
  return configPath;
}

/** Returns the .livedocs directory path for a project */
export function getLiveDocsDir(projectRoot: string): string {
  return path.join(projectRoot, '.livedocs');
}

/** Returns the database file path for a project */
export function getDbPath(projectRoot: string): string {
  return path.join(getLiveDocsDir(projectRoot), 'docs.db');
}

/** Ensures the .livedocs directory exists */
export function ensureLiveDocsDir(projectRoot: string): void {
  const dir = getLiveDocsDir(projectRoot);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}
