import User from '../models/User.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import {
  signAccess, signRefresh, verifyRefresh, sha256, randomToken, refreshCookieOptions,
} from '../utils/tokens.js';
import { verifyEmailMail, resetPasswordMail } from '../services/mailer.js';
import { logActivity } from '../services/activity.js';
import { env } from '../config/env.js';

const MAX_SESSIONS = 5;

async function issueSession(user, res) {
  const access = signAccess(user);
  const refresh = signRefresh(user);
  const decoded = verifyRefresh(refresh);
  const fresh = await User.findById(user._id).select('+refreshTokens');
  const live = fresh.refreshTokens.filter((t) => t.expiresAt > new Date());
  live.push({ tokenHash: sha256(refresh), expiresAt: new Date(decoded.exp * 1000) });
  fresh.refreshTokens = live.slice(-MAX_SESSIONS);
  await fresh.save({ validateBeforeSave: false });
  res.cookie('hf_refresh', refresh, refreshCookieOptions);
  return access;
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, companyName } = req.body;
  if (await User.findOne({ email })) throw new AppError('An account with this email already exists', 409);

  const token = randomToken();
  const user = await User.create({
    name, email, password, role,
    company: role === 'recruiter' ? { name: companyName || '' } : undefined,
    emailVerifyToken: sha256(token),
    emailVerifyExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });
  verifyEmailMail(user, `${env.clientUrl}/verify-email?token=${token}`);

  const accessToken = await issueSession(user, res);
  req.user = user;
  logActivity(req, 'auth.register', 'User', user._id, { role });
  res.status(201).json({ success: true, accessToken, user: user.toSafeJSON() });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');
  // same message for unknown email and wrong password (no account enumeration)
  if (!user || !(await user.comparePassword(password))) throw new AppError('Invalid email or password', 401);
  if (!user.isActive) throw new AppError('This account has been deactivated', 403);

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });
  const accessToken = await issueSession(user, res);
  req.user = user;
  logActivity(req, 'auth.login', 'User', user._id);
  res.json({ success: true, accessToken, user: user.toSafeJSON() });
});

export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.hf_refresh;
  if (!token) throw new AppError('No session', 401);
  let payload;
  try { payload = verifyRefresh(token); } catch { throw new AppError('Session expired', 401); }

  const user = await User.findById(payload.sub).select('+refreshTokens');
  const hash = sha256(token);
  const idx = user ? user.refreshTokens.findIndex((t) => t.tokenHash === hash) : -1;
  if (!user || !user.isActive || idx === -1) {
    // reuse of a rotated token: revoke every session for that user
    if (user) { user.refreshTokens = []; await user.save({ validateBeforeSave: false }); }
    res.clearCookie('hf_refresh', { path: refreshCookieOptions.path, sameSite: refreshCookieOptions.sameSite, secure: refreshCookieOptions.secure, httpOnly: true });
    throw new AppError('Session invalid', 401);
  }
  user.refreshTokens.splice(idx, 1); // rotate
  await user.save({ validateBeforeSave: false });
  const accessToken = await issueSession(user, res);
  res.json({ success: true, accessToken, user: user.toSafeJSON() });
});

export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.hf_refresh;
  if (token) {
    try {
      const { sub } = verifyRefresh(token);
      await User.updateOne({ _id: sub }, { $pull: { refreshTokens: { tokenHash: sha256(token) } } });
    } catch { /* already invalid */ }
  }
  res.clearCookie('hf_refresh', { path: refreshCookieOptions.path, sameSite: refreshCookieOptions.sameSite, secure: refreshCookieOptions.secure, httpOnly: true });
  res.json({ success: true });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user.toSafeJSON() });
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const user = await User.findOne({
    emailVerifyToken: sha256(req.body.token), emailVerifyExpires: { $gt: new Date() },
  }).select('+emailVerifyToken +emailVerifyExpires');
  if (!user) throw new AppError('Verification link is invalid or expired', 400);
  user.isEmailVerified = true;
  user.emailVerifyToken = undefined; user.emailVerifyExpires = undefined;
  await user.save({ validateBeforeSave: false });
  res.json({ success: true, message: 'Email verified' });
});

export const resendVerification = asyncHandler(async (req, res) => {
  if (req.user.isEmailVerified) return res.json({ success: true, message: 'Already verified' });
  const token = randomToken();
  req.user.emailVerifyToken = sha256(token);
  req.user.emailVerifyExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await req.user.save({ validateBeforeSave: false });
  verifyEmailMail(req.user, `${env.clientUrl}/verify-email?token=${token}`);
  res.json({ success: true, message: 'Verification email sent' });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email });
  if (user && user.isActive) {
    const token = randomToken();
    user.resetPasswordToken = sha256(token);
    user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000);
    await user.save({ validateBeforeSave: false });
    resetPasswordMail(user, `${env.clientUrl}/reset-password?token=${token}`);
  }
  // identical response whether or not the account exists
  res.json({ success: true, message: 'If that email is registered, a reset link has been sent.' });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({
    resetPasswordToken: sha256(req.body.token), resetPasswordExpires: { $gt: new Date() },
  }).select('+resetPasswordToken +resetPasswordExpires +refreshTokens');
  if (!user) throw new AppError('Reset link is invalid or expired', 400);
  user.password = req.body.password;
  user.resetPasswordToken = undefined; user.resetPasswordExpires = undefined;
  user.refreshTokens = []; // sign out everywhere
  await user.save();
  res.json({ success: true, message: 'Password updated. You can sign in now.' });
});
