/**
 * Scoped logger. Every module logs through its own child:
 *
 *   const log = logger.child('orders');
 *   log.warn('cancel failed', { orderId, error });
 *
 * Development logs everything; release builds log `warn` and up.
 * `setLogSink` swaps where entries go (e.g. a crash reporter).
 */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';
export type LogContext = Record<string, unknown>;

export type LogEntry = {
  level: LogLevel;
  scope: string;
  message: string;
  context?: LogContext;
  timestamp: number;
};

export type LogSink = (entry: LogEntry) => void;

export interface Logger {
  debug(message: string, context?: LogContext): void;
  info(message: string, context?: LogContext): void;
  warn(message: string, context?: LogContext): void;
  error(message: string, context?: LogContext): void;
  /** A logger for a sub-area: `logger.child('api').child('auth')` logs as `app/api/auth`. */
  child(scope: string): Logger;
}

const LEVEL_RANK: Record<LogLevel, number> = { debug: 10, info: 20, warn: 30, error: 40 };

/* eslint-disable no-console -- the console sink is the one place console is allowed */
export const consoleSink: LogSink = ({ level, scope, message, context }) => {
  const write = level === 'debug' ? console.log : console[level];
  const line = `[${scope}] ${message}`;
  if (context) write(line, context);
  else write(line);
};
/* eslint-enable no-console */

let minLevel: LogLevel = __DEV__ ? 'debug' : 'warn';
let sink: LogSink = consoleSink;

export const setLogLevel = (level: LogLevel) => {
  minLevel = level;
};
export const getLogLevel = () => minLevel;

/** Pass `null` to restore the console sink. */
export const setLogSink = (next: LogSink | null) => {
  sink = next ?? consoleSink;
};

export function createLogger(scope = 'app'): Logger {
  const write = (level: LogLevel, message: string, context?: LogContext) => {
    if (LEVEL_RANK[level] < LEVEL_RANK[minLevel]) return;
    sink({ level, scope, message, context, timestamp: Date.now() });
  };
  return {
    debug: (message, context) => write('debug', message, context),
    info: (message, context) => write('info', message, context),
    warn: (message, context) => write('warn', message, context),
    error: (message, context) => write('error', message, context),
    child: (child) => createLogger(`${scope}/${child}`),
  };
}

export const logger = createLogger('app');
