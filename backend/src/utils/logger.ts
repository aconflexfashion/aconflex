import { env } from '../config/env.js';

type LogLevel = 'info' | 'warn' | 'error';

function formatLog(level: LogLevel, message: string, meta?: unknown): string {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...(meta !== undefined ? { meta } : {}),
  };
  return env.isProduction ? JSON.stringify(entry) : `[${entry.timestamp}] ${level.toUpperCase()}: ${message}`;
}

export const logger = {
  info: (message: string, meta?: unknown) => {
    console.log(formatLog('info', message, meta));
  },
  warn: (message: string, meta?: unknown) => {
    console.warn(formatLog('warn', message, meta));
  },
  error: (message: string, meta?: unknown) => {
    console.error(formatLog('error', message, meta));
  },
};
