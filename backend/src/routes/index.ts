import { Router } from 'express';
import { adminRouter } from './admin.routes.js';
import { aiRouter } from './ai.routes.js';
import { adminAuthRouter } from './auth.routes.js';
import { healthRouter } from './health.routes.js';
import { storeRouter } from './store.routes.js';

const router = Router();

router.use('/health', healthRouter);
router.use('/store', storeRouter);
router.use('/ai', aiRouter);
router.use('/admin/auth', adminAuthRouter);
router.use('/admin', adminRouter);

export { router as apiRouter };
