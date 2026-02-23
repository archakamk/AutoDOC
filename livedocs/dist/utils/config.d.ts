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
/** Resolves the path to the config file, searching upward from cwd */
export declare function findConfigPath(startDir?: string): string | null;
/** Loads the LiveDocs configuration from disk, merging with defaults */
export declare function loadConfig(projectRoot?: string): LiveDocsConfig;
/** Writes a default config file to the given project root */
export declare function writeDefaultConfig(projectRoot: string): string;
/** Returns the .livedocs directory path for a project */
export declare function getLiveDocsDir(projectRoot: string): string;
/** Returns the database file path for a project */
export declare function getDbPath(projectRoot: string): string;
/** Ensures the .livedocs directory exists */
export declare function ensureLiveDocsDir(projectRoot: string): void;
//# sourceMappingURL=config.d.ts.map