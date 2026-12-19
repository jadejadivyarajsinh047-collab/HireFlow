import User from '../models/User.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { verifyAccess } from '../utils/tokens.js';

export const protect = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new AppError('Authentication required', 401);
  let payload;
  try { payload = verifyAccess(token); } catch { throw new AppError('Session expired', 401); }
  const user = await User.findById(payload.sub);
  if (!user || !user.isActive) throw new AppError('Account unavailable', 401);
  req.user = user;
  next();
});

export const requireRole = (...roles) => (req, _res, next) => {
  if (!req.user || !roles.includes(req.user.role)) return next(new AppError('You do not have access to this resource', 403));
  next();
};

// Attaches req.user when a valid token is present; never rejects.
export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    try {
      const user = await User.findById(verifyAccess(header.slice(7)).sub);
      if (user?.isActive) req.user = user;
    } catch { /* anonymous */ }
  }
  next();
});
