import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';
import { UnauthorizedError, ForbiddenError } from './error.js';

export type UserRole = 'admin' | 'agent' | 'viewer';

export interface JwtPayload {
  sub: string;      // agentId
  email: string;
  role: UserRole;
  name: string;
}

declare global {
  namespace Express {
    interface Request {
      agent: JwtPayload;
    }
  }
}

export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return next(new UnauthorizedError('Bearer token required'));
  }

  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, config.jwt.secret) as JwtPayload;
    req.agent = payload;
    next();
  } catch (err: unknown) {
    const message = err instanceof Error && err.message.includes('expired')
      ? 'Token expired'
      : 'Invalid token';
    next(new UnauthorizedError(message));
  }
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.agent) return next(new UnauthorizedError());
    if (!roles.includes(req.agent.role)) {
      return next(new ForbiddenError(
        `Role '${req.agent.role}' cannot perform this action`
      ));
    }
    next();
  };
}

// Agents can only see/modify their own data unless admin
export function scopeToAgent(req: Request, _res: Response, next: NextFunction): void {
  if (req.agent.role !== 'admin') {
    req.query['agentId'] = req.agent.sub;
  }
  next();
}
