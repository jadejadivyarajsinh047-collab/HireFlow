import { Router } from 'express';
import * as c from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { registerSchema, loginSchema, forgotSchema, resetSchema, verifySchema } from '../validators/auth.js';

const r = Router();
r.post('/register', authLimiter, validate(registerSchema), c.register);
r.post('/login', authLimiter, validate(loginSchema), c.login);
r.post('/refresh', c.refresh);
r.post('/logout', c.logout);
r.get('/me', protect, c.me);
r.post('/verify-email', authLimiter, validate(verifySchema), c.verifyEmail);
r.post('/resend-verification', protect, authLimiter, c.resendVerification);
r.post('/forgot-password', authLimiter, validate(forgotSchema), c.forgotPassword);
r.post('/reset-password', authLimiter, validate(resetSchema), c.resetPassword);
export default r;
