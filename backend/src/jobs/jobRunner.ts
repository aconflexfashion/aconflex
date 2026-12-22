import { logger } from '../utils/logger.js';

export interface BackgroundJob<TPayload = unknown> {
  name: string;
  payload: TPayload;
  run: (payload: TPayload) => Promise<void>;
}

/**
 * Lightweight in-process job dispatcher for Phase 1.
 * Keeps async side effects (emails, inventory sync, cleanup) decoupled
 * from HTTP handlers without introducing Redis prematurely.
 */
export function dispatchBackgroundJob<TPayload>(job: BackgroundJob<TPayload>): void {
  queueMicrotask(async () => {
    try {
      await job.run(job.payload);
    } catch (error) {
      logger.error(`Background job "${job.name}" failed`, error);
    }
  });
}
