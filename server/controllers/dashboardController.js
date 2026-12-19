import User from '../models/User.js';
import Job from '../models/Job.js';
import Application from '../models/Application.js';
import Notification from '../models/Notification.js';
import ActivityLog from '../models/ActivityLog.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { profileCompleteness } from '../services/resume/matcher.js';

const days = (n) => new Date(Date.now() - n * 864e5);

export const candidateDashboard = asyncHandler(async (req, res) => {
  const apps = await Application.find({ candidate: req.user._id, status: { $ne: 'withdrawn' } })
    .sort('-updatedAt').populate('job', 'title companyName').lean();
  const byStage = {};
  apps.forEach((a) => { byStage[a.stage] = (byStage[a.stage] || 0) + 1; });
  const recommended = await Job.find({ status: 'open', _id: { $nin: apps.map((a) => a.job?._id) } }).sort('-createdAt').limit(40).lean();
  const mine = new Set((req.user.skills || []).map((s) => s.toLowerCase()));
  const rec = recommended.map((j) => {
    const req_ = j.requiredSkills || [];
    const hit = req_.filter((s) => mine.has(s.toLowerCase())).length;
    return { ...j, fit: req_.length ? Math.round((hit / req_.length) * 100) : 0 };
  }).sort((a, b) => b.fit - a.fit).slice(0, 4);
  res.json({
    success: true,
    stats: {
      total: apps.length, inProgress: apps.filter((a) => !['selected', 'rejected'].includes(a.stage)).length,
      selected: byStage.selected || 0, rejected: byStage.rejected || 0,
      completeness: Math.round(profileCompleteness(req.user) * 100),
    },
    byStage, recent: apps.slice(0, 5), recommended: rec,
  });
});

export const recruiterDashboard = asyncHandler(async (req, res) => {
  const jobs = await Job.find({ recruiter: req.user._id }).select('title status createdAt').lean();
  const ids = jobs.map((j) => j._id);
  const [byStage, trend, top] = await Promise.all([
    Application.aggregate([{ $match: { job: { $in: ids }, status: 'active' } }, { $group: { _id: '$stage', n: { $sum: 1 } } }]),
    Application.aggregate([
      { $match: { job: { $in: ids }, status: 'active', createdAt: { $gte: days(14) } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, n: { $sum: 1 } } }, { $sort: { _id: 1 } },
    ]),
    Application.find({ job: { $in: ids }, status: 'active', stage: 'applied' }).sort('-match.score').limit(5)
      .populate('candidate', 'name headline').populate('job', 'title').lean(),
  ]);
  const stage = Object.fromEntries(byStage.map((s) => [s._id, s.n]));
  const total = byStage.reduce((a, s) => a + s.n, 0);
  res.json({
    success: true,
    stats: {
      openJobs: jobs.filter((j) => j.status === 'open').length, totalJobs: jobs.length, applicants: total,
      inPipeline: total - (stage.selected || 0) - (stage.rejected || 0) - (stage.applied || 0), hired: stage.selected || 0,
    },
    byStage: stage, trend, topNew: top,
  });
});

export const adminDashboard = asyncHandler(async (_req, res) => {
  const [users, jobs, apps, roles, recent] = await Promise.all([
    User.countDocuments(), Job.countDocuments({ status: 'open' }), Application.countDocuments({ status: 'active' }),
    User.aggregate([{ $group: { _id: '$role', n: { $sum: 1 } } }]),
    ActivityLog.find().sort('-createdAt').limit(10).populate('actor', 'name role').lean(),
  ]);
  res.json({ success: true, stats: { users, openJobs: jobs, applications: apps }, roles: Object.fromEntries(roles.map((r) => [r._id, r.n])), recent });
});

export const listUsers = asyncHandler(async (req, res) => {
  const { q, role } = req.query;
  const filter = {};
  if (role && ['candidate', 'recruiter', 'admin'].includes(role)) filter.role = role;
  if (q) { const re = new RegExp(String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'); filter.$or = [{ name: re }, { email: re }]; }
  const users = await User.find(filter).sort('-createdAt').limit(100).select('name email role isActive isEmailVerified createdAt lastLoginAt').lean();
  res.json({ success: true, users });
});

export const setUserActive = asyncHandler(async (req, res) => {
  if (String(req.params.id) === String(req.user._id)) throw new AppError('You cannot deactivate your own account', 400);
  const user = await User.findByIdAndUpdate(req.params.id, { isActive: !!req.body.isActive }, { new: true }).select('name email role isActive');
  if (!user) throw new AppError('User not found', 404);
  if (!user.isActive) await User.updateOne({ _id: user._id }, { $set: { refreshTokens: [] } });
  res.json({ success: true, user });
});

export const listNotifications = asyncHandler(async (req, res) => {
  const [items, unread] = await Promise.all([
    Notification.find({ user: req.user._id }).sort('-createdAt').limit(30).lean(),
    Notification.countDocuments({ user: req.user._id, read: false }),
  ]);
  res.json({ success: true, notifications: items, unread });
});

export const markRead = asyncHandler(async (req, res) => {
  const filter = { user: req.user._id };
  if (req.params.id) filter._id = req.params.id;
  await Notification.updateMany(filter, { read: true });
  res.json({ success: true });
});
