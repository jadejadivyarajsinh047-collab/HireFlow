import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { env } from '../config/env.js';

export const signAccess = (user) =>
  jwt.sign({ sub: user._id.toString(), role: user.role }, env.jwt.accessSecret, { expiresIn: env.jwt.accessExpires });

export const signRefresh = (user) =>
  jwt.sign({ sub: user._id.toString(), jti: crypto.randomUUID() }, env.jwt.refreshSecret, { expiresIn: env.jwt.refreshExpires });

export const verifyAccess = (t) => jwt.verify(t, env.jwt.accessSecret);
export const verifyRefresh = (t) => jwt.verify(t, env.jwt.refreshSecret);

export const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
export const randomToken = () => crypto.randomBytes(32).toString('hex');

export const refreshCookieOptions = {
  httpOnly: true,
  // production: client (Vercel) and API (Render) are different sites, so the cookie must be SameSite=None + Secure
  sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
  secure: env.nodeEnv === 'production',
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/api/auth',
};
