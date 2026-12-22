import { createApp } from './app.js';
import { prisma } from './config/database.js';
import { env } from './config/env.js';
import { startAbandonedCartWorker } from './services/abandonedCartService.js';
import { logger } from './utils/logger.js';

const app = createApp();

const server = app.listen(env.port, () => {
  logger.info(`ACONFLEX API listening on http://localhost:${env.port} (${env.nodeEnv})`);
  startAbandonedCartWorker();
});

async function shutdown(signal: string) {
  logger.info(`Received ${signal}. Closing HTTP server and database connections...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
