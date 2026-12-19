import type { Request, Response, NextFunction } from 'express';

import { jwtVerify } from 'jose';
import { env } from '../../config/env.js';

const jwtSecret = new TextEncoder().encode(env.JWT_SECRET);

export async function authenticateToken(req: Request, res: Response, next: NextFunction) {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required',
    });
  }

  const token = authorization.slice(7);

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required',
    });
  }

  try {
    const { payload } = await jwtVerify(token, jwtSecret, {
      issuer: 'imperionite-hris',
      audience: 'imperionite-hris-api',
      algorithms: ['HS256'],
    });

    res.locals.auth = {
      userId: payload.sub,
      username: payload.username,
    };

    return next();
  } catch {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token',
    });
  }
}
