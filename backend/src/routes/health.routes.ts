import { Router } from 'express';
import type { ApiSuccessResponse, HealthStatus } from '@fashion-store/shared';
import { checkDatabaseConnection } from '../config/database.js';
import { env } from '../config/env.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.get('/', (_req, res) => {
  const payload: ApiSuccessResponse<HealthStatus> = {
    success: true,
    data: {
      status: 'ok',
      service: 'aconflex-api',
      environment: env.nodeEnv,
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
    },
  };
  res.json(payload);
});

router.get(
  '/db',
  asyncHandler(async (_req, res) => {
    const connected = await checkDatabaseConnection();
    const statusCode = connected ? 200 : 503;

    const payload: ApiSuccessResponse<HealthStatus> = {
      success: true,
      data: {
        status: connected ? 'ok' : 'degraded',
        service: 'aconflex-api',
        environment: env.nodeEnv,
        timestamp: new Date().toISOString(),
        uptimeSeconds: Math.floor(process.uptime()),
        database: connected ? 'connected' : 'disconnected',
      },
    };

    res.status(statusCode).json(payload);
  })
);

export { router as healthRouter };
