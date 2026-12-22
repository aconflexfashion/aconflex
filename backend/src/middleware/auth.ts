import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/database.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export interface AuthenticatedAdminRequest extends Request {
  admin?: {
    sub: string;
    email: string;
    role: string;
    sessionId: string;
  };
}

export const ADMIN_COOKIE_NAME = 'mv_admin_token';

export async function requireSuperAdmin(
  req: AuthenticatedAdminRequest,
  res: Response,
  next: NextFunction
) {
  const authHeader = req.headers.authorization;
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined;
  const cookieToken = req.cookies?.[ADMIN_COOKIE_NAME] as string | undefined;
  const token = bearerToken || cookieToken;

  if (!token) {
    next(new AppError(401, 'UNAUTHORIZED', 'Authentication is required.'));
    return;
  }

  let payload: { sub: string; email: string; sessionId: string };
  try {
    payload = jwt.verify(token, env.jwtSecret) as {
      sub: string;
      email: string;
      sessionId: string;
    };
  } catch {
    res.clearCookie(ADMIN_COOKIE_NAME);
    next(new AppError(401, 'INVALID_TOKEN', 'Session has expired or is invalid.'));
    return;
  }

  if (!payload.sub || !payload.sessionId) {
    res.clearCookie(ADMIN_COOKIE_NAME);
    next(new AppError(401, 'INVALID_TOKEN', 'Invalid session payload.'));
    return;
  }

  try {
    const session = await prisma.adminSession.findUnique({
      where: { id: payload.sessionId },
      include: {
        adminUser: {
          select: { id: true, email: true, role: true, isActive: true },
        },
      },
    });

    const now = new Date();
    if (
      !session ||
      session.revokedAt !== null ||
      session.expiresAt <= now ||
      !session.adminUser.isActive ||
      session.adminUser.id !== payload.sub
    ) {
      res.clearCookie(ADMIN_COOKIE_NAME);
      next(new AppError(401, 'SESSION_REVOKED', 'Session is revoked or expired.'));
      return;
    }

    req.admin = {
      ...payload,
      role: session.adminUser.role || 'SUPER_ADMIN',
    };
    next();
  } catch (err) {
    next(err);
  }
}

export function requireAdminRole(allowedRoles: string[]) {
  return (req: AuthenticatedAdminRequest, _res: Response, next: NextFunction) => {
    const role = req.admin?.role || 'STAFF';
    if (!allowedRoles.includes(role)) {
      next(new AppError(403, 'FORBIDDEN', 'Insufficient permissions for this action.'));
      return;
    }
    next();
  };
}
