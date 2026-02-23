import chalk from 'chalk';
/** Log levels ordered by severity */
export var LogLevel;
(function (LogLevel) {
    LogLevel[LogLevel["DEBUG"] = 0] = "DEBUG";
    LogLevel[LogLevel["INFO"] = 1] = "INFO";
    LogLevel[LogLevel["WARN"] = 2] = "WARN";
    LogLevel[LogLevel["ERROR"] = 3] = "ERROR";
    LogLevel[LogLevel["SILENT"] = 4] = "SILENT";
})(LogLevel || (LogLevel = {}));
let currentLevel = LogLevel.INFO;
/** Sets the global log level */
export function setLogLevel(level) {
    currentLevel = level;
}
/** Gets the current log level */
export function getLogLevel() {
    return currentLevel;
}
function formatTimestamp() {
    return new Date().toISOString().slice(11, 23);
}
function formatEntry(entry) {
    const time = chalk.gray(entry.timestamp);
    const mod = chalk.cyan(`[${entry.module}]`);
    let levelTag;
    switch (entry.level) {
        case LogLevel.DEBUG:
            levelTag = chalk.gray('DBG');
            break;
        case LogLevel.INFO:
            levelTag = chalk.blue('INF');
            break;
        case LogLevel.WARN:
            levelTag = chalk.yellow('WRN');
            break;
        case LogLevel.ERROR:
            levelTag = chalk.red('ERR');
            break;
        default:
            levelTag = '   ';
    }
    let line = `${time} ${levelTag} ${mod} ${entry.message}`;
    if (entry.data && Object.keys(entry.data).length > 0) {
        const dataStr = Object.entries(entry.data)
            .map(([k, v]) => `${chalk.gray(k)}=${typeof v === 'string' ? v : JSON.stringify(v)}`)
            .join(' ');
        line += ` ${dataStr}`;
    }
    return line;
}
/** Creates a logger scoped to a specific module */
export function createLogger(module) {
    function log(level, message, data) {
        if (level < currentLevel)
            return;
        const entry = {
            level,
            timestamp: formatTimestamp(),
            module,
            message,
            data,
        };
        const formatted = formatEntry(entry);
        if (level >= LogLevel.ERROR) {
            console.error(formatted);
        }
        else {
            console.log(formatted);
        }
    }
    return {
        debug: (message, data) => log(LogLevel.DEBUG, message, data),
        info: (message, data) => log(LogLevel.INFO, message, data),
        warn: (message, data) => log(LogLevel.WARN, message, data),
        error: (message, data) => log(LogLevel.ERROR, message, data),
    };
}
//# sourceMappingURL=logger.js.map