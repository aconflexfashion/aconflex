import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import type { AdminProfile, ApiSuccessResponse } from '@fashion-store/shared';
import { prisma } from '../config/database.js';
import { env } from '../config/env.js';
import {
  ADMIN_COOKIE_NAME,
  requireSuperAdmin,
  type AuthenticatedAdminRequest,
} from '../middleware/auth.js';
import { authRateLimiter } from '../middleware/rateLimit.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  keepLoggedIn: z.boolean().optional(),
});

router.post(
  '/login',
  authRateLimiter,
  asyncHandler(async (req, res) => {
    const { email, password, keepLoggedIn = true } = loginSchema.parse(req.body);

    const admin = await prisma.adminUser.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!admin || !admin.isActive) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    const passwordValid = await bcrypt.compare(password, admin.passwordHash);
    if (!passwordValid) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    const durationMs = keepLoggedIn ? 30 * 24 * 60 * 60 * 1000 : 12 * 60 * 60 * 1000;
    const rawSessionId = crypto.randomUUID();
    const tokenHash = crypto.createHash('sha256').update(rawSessionId).digest('hex');
    const expiresAt = new Date(Date.now() + durationMs);

    const session = await prisma.adminSession.create({
      data: {
        adminUserId: admin.id,
        tokenHash,
        userAgent: req.get('user-agent')?.slice(0, 512) ?? null,
        ipAddress: req.ip ?? null,
        expiresAt,
      },
    });

    await prisma.adminUser.update({
      where: { id: admin.id },
      data: {
        lastLoginAt: new Date(),
        lastLoginIp: req.ip ?? null,
      },
    });

    const token = jwt.sign(
      { sub: admin.id, email: admin.email, sessionId: session.id },
      env.jwtSecret,
      { expiresIn: (keepLoggedIn ? '30d' : env.jwtExpiresIn) as jwt.SignOptions['expiresIn'] }
    );

    res.cookie(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      secure: env.isProduction,
      sameSite: 'lax',
      maxAge: durationMs,
    });

    const payload: ApiSuccessResponse<{ admin: AdminProfile }> = {
      success: true,
      data: {
        admin: {
          id: admin.id,
          email: admin.email,
          fullName: admin.fullName,
          lastLoginAt: admin.lastLoginAt?.toISOString() ?? null,
        },
      },
    };

    res.json(payload);
  })
);

router.post(
  '/logout',
  requireSuperAdmin,
  asyncHandler(async (req: AuthenticatedAdminRequest, res) => {
    if (req.admin?.sessionId) {
      await prisma.adminSession.updateMany({
        where: { id: req.admin.sessionId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    res.clearCookie(ADMIN_COOKIE_NAME);
    res.json({ success: true, data: { loggedOut: true } });
  })
);

router.get(
  '/me',
  requireSuperAdmin,
  asyncHandler(async (req: AuthenticatedAdminRequest, res) => {
    const admin = await prisma.adminUser.findUnique({
      where: { id: req.admin?.sub },
      select: {
        id: true,
        email: true,
        fullName: true,
        lastLoginAt: true,
        isActive: true,
      },
    });

    if (!admin || !admin.isActive) {
      throw new AppError(401, 'UNAUTHORIZED', 'Super Admin account not active.');
    }

    const payload: ApiSuccessResponse<{ admin: AdminProfile }> = {
      success: true,
      data: {
        admin: {
          id: admin.id,
          email: admin.email,
          fullName: admin.fullName,
          lastLoginAt: admin.lastLoginAt?.toISOString() ?? null,
        },
      },
    };

    res.json(payload);
  })
);

export { router as adminAuthRouter };
