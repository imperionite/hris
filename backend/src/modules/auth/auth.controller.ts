import type { Request, Response } from 'express';
import { z } from 'zod';
import { SignJWT } from 'jose';

import { env } from '../../config/env.js';
import { authenticateMoodleUser } from './auth.service.js';

const loginSchema = z.object({
  username: z.string().trim().min(1).max(100),
  password: z.string().min(1).max(1024),
});

const jwtSecret = new TextEncoder().encode(env.JWT_SECRET);

export async function login(req: Request, res: Response) {
  const { username, password } = loginSchema.parse(req.body);

  // Authenticate against Moodle.
  const user = await authenticateMoodleUser(username, password);

  // Generate an HRIS application JWT.
  const accessToken = await new SignJWT({
    username: user.username,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(user.id))
    .setIssuer('imperionite-hris')
    .setAudience('imperionite-hris-api')
    .setIssuedAt()
    .setExpirationTime(env.JWT_EXPIRES_IN)
    .sign(jwtSecret);

  return res.status(200).json({
    success: true,
    message: 'Login successful',
    data: {
      user,
      accessToken,
      tokenType: 'Bearer',
      expiresIn: env.JWT_EXPIRES_IN,
    },
  });
}
