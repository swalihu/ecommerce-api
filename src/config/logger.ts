import type { DestinationStream, Logger, LoggerOptions } from 'pino';
import pino from 'pino';

type LogLevel = 'fatal' | 'error' | 'warn' | 'info' | 'debug' | 'trace';

const isDevelopment = process.env.NODE_ENV === 'development';
const defaultLevel: LogLevel = isDevelopment ? 'debug' : 'info';

/**
 * Create a structured (JSON) logger.
 *
 * - Log level defaults to `debug` in development, `info` otherwise, and can be
 *   overridden via the `level` option.
 * - Sensitive fields (`password`, `authorization`, `token`) are redacted so
 *   they never appear in log output.
 * - In development, output is pretty-printed via `pino-pretty`; otherwise JSON
 *   is written to the destination stream (default stdout).
 */
export function createLogger(
  opts: {
    level?: LogLevel;
    stream?: DestinationStream;
  } = {}
): Logger {
  const { level, stream } = opts;
  const options: LoggerOptions = {
    level: level ?? defaultLevel,
    redact: ['password', 'authorization', 'token', 'headers.authorization'],
  };

  if (stream) {
    return pino(options, stream);
  }
  if (isDevelopment) {
    const transport = pino.transport({
      target: 'pino-pretty',
      options: { colorize: true },
    });
    return pino(options, transport);
  }
  return pino(options);
}

export const logger = createLogger();
