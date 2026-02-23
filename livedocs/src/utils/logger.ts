import chalk from 'chalk';

/** Log levels ordered by severity */
export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
  SILENT = 4,
}

/** Structured log entry */
interface LogEntry {
  level: LogLevel;
  timestamp: string;
  module: string;
  message: string;
  data?: Record<string, unknown>;
}

let currentLevel: LogLevel = LogLevel.INFO;

/** Sets the global log level */
export function setLogLevel(level: LogLevel): void {
  currentLevel = level;
}

/** Gets the current log level */
export function getLogLevel(): LogLevel {
  return currentLevel;
}

function formatTimestamp(): string {
  return new Date().toISOString().slice(11, 23);
}

function formatEntry(entry: LogEntry): string {
  const time = chalk.gray(entry.timestamp);
  const mod = chalk.cyan(`[${entry.module}]`);
  let levelTag: string;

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
export function createLogger(module: string) {
  function log(level: LogLevel, message: string, data?: Record<string, unknown>): void {
    if (level < currentLevel) return;
    const entry: LogEntry = {
      level,
      timestamp: formatTimestamp(),
      module,
      message,
      data,
    };
    const formatted = formatEntry(entry);
    if (level >= LogLevel.ERROR) {
      console.error(formatted);
    } else {
      console.log(formatted);
    }
  }

  return {
    debug: (message: string, data?: Record<string, unknown>) => log(LogLevel.DEBUG, message, data),
    info: (message: string, data?: Record<string, unknown>) => log(LogLevel.INFO, message, data),
    warn: (message: string, data?: Record<string, unknown>) => log(LogLevel.WARN, message, data),
    error: (message: string, data?: Record<string, unknown>) => log(LogLevel.ERROR, message, data),
  };
}

export type Logger = ReturnType<typeof createLogger>;
