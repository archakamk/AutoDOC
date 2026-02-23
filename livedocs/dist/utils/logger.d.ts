/** Log levels ordered by severity */
export declare enum LogLevel {
    DEBUG = 0,
    INFO = 1,
    WARN = 2,
    ERROR = 3,
    SILENT = 4
}
/** Sets the global log level */
export declare function setLogLevel(level: LogLevel): void;
/** Gets the current log level */
export declare function getLogLevel(): LogLevel;
/** Creates a logger scoped to a specific module */
export declare function createLogger(module: string): {
    debug: (message: string, data?: Record<string, unknown>) => void;
    info: (message: string, data?: Record<string, unknown>) => void;
    warn: (message: string, data?: Record<string, unknown>) => void;
    error: (message: string, data?: Record<string, unknown>) => void;
};
export type Logger = ReturnType<typeof createLogger>;
//# sourceMappingURL=logger.d.ts.map