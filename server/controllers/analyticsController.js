import User from '../models/User.js';
import Job from '../models/Job.js';
import Application from '../models/Application.js';
import Payment from '../models/Payment.js';
import Interview from '../models/Interview.js';
import ActivityLog from '../models/ActivityLog.js';
import Notification from '../models/Notification.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { STAGES } from '../models/Round.js';

const daysAgo = (n) => new Date(Date.now() - n * 864e5);
const day = { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } };

// Fills missing days with 0 so charts have a continuous x-axis. Rows look like { _id: 'YYYY-MM-DD', n }.
export function fillDays(rows, n) {
  const map = new Map(rows.map((r) => [r._id, r.n]));
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(Date.now() - (n - 1 - i) * 864e5).toISOString().slice(0, 10);
    return { date: d, n: map.get(d) || 0 };
  });
}

export const recruiterAnalytics = asyncHandler(async (req, res) => {
  const jobs = await Job.find({ recruiter: req.user._id }).select('title').lean();
  const ids = jobs.map((j) => j._id);
  const match = { job: { $in: ids }, status: 'active' };
  const [funnelRows, perJob, trend, quality, hireTime, interviews] = await Promise.all([
    Application.aggregate([{ $match: match }, { $group: { _id: '$stage', n: { $sum: 1 } } }]),
    Application.aggregate([{ $match: match }, { $group: { _id: '$job', applicants: { $sum: 1 }, avgMatch: { $avg: '$match.score' }, hired: { $sum: { $cond: [{ $eq: ['$stage', 'selected'] }, 1, 0] } } } }, { $sort: { applicants: -1 } }, { $limit: 8 }]),
    Application.aggregate([{ $match: { ...match, createdAt: { $gte: daysAgo(30) } } }, { $group: { _id: day, n: { $sum: 1 } } }]),
    Application.aggregate([{ $match: match }, { $group: { _id: null, avgMatch: { $avg: '$match.score' }, avgAptitude: { $avg: '$aptitudeScore' } } }]),
    Application.aggregate([{ $match: { ...match, stage: 'selected', decidedAt: { $exists: true } } }, { $group: { _id: null, avgDays: { $avg: { $divide: [{ $subtract: ['$decidedAt', '$createdAt'] }, 864e5] } } } }]),
    Interview.aggregate([{ $match: { interviewer: req.user._id } }, { $group: { _id: '$status', n: { $sum: 1 } } }]),
  ]);
  const byStage = Object.fromEntries(funnelRows.map((r) => [r._id, r.n]));
  const total = funnelRows.reduce((a, r) => a + r.n, 0);
  // funnel: how many reached each stage or later (rejected excluded from "reached")
  const order = ['applied', 'screening', 'aptitude', 'technical', 'hr', 'selected'];
  const funnel = order.map((s, i) => ({ stage: s, count: order.slice(i).reduce((a, k) => a + (byStage[k] || 0), 0) }));
  const titles = Object.fromEntries(jobs.map((j) => [String(j._id), j.title]));
  res.json({
    success: true,
    totals: { applicants: total, hired: byStage.selected || 0, rejected: byStage.rejected || 0, hireRate: total ? Math.round(((byStage.selected || 0) / total) * 100) : 0, avgMatch: Math.round(quality[0]?.avgMatch || 0), avgAptitude: quality[0]?.avgAptitude == null ? null : Math.round(quality[0].avgAptitude), avgDaysToHire: hireTime[0] ? Math.round(hireTime[0].avgDays * 10) / 10 : null },
    funnel, byStage,
    perJob: perJob.map((r) => ({ job: titles[String(r._id)] || 'Job', applicants: r.applicants, hired: r.hired, avgMatch: Math.round(r.avgMatch || 0) })),
    trend: fillDays(trend, 30),
    interviews: Object.fromEntries(interviews.map((r) => [r._id, r.n])),
  });
});

export const adminAnalytics = asyncHandler(async (_req, res) => {
  const [signups, apps, revenue, jobStatus, topJobs, payTotals] = await Promise.all([
    User.aggregate([{ $match: { createdAt: { $gte: daysAgo(30) } } }, { $group: { _id: day, n: { $sum: 1 } } }]),
    Application.aggregate([{ $match: { status: 'active', createdAt: { $gte: daysAgo(30) } } }, { $group: { _id: day, n: { $sum: 1 } } }]),
    Payment.aggregate([{ $match: { status: 'paid', paidAt: { $gte: daysAgo(30) } } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$paidAt' } }, n: { $sum: '$commission' } } }]),
    Job.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    Job.find().sort('-applicationsCount').limit(5).select('title companyName applicationsCount').lean(),
    Payment.aggregate([{ $group: { _id: '$status', n: { $sum: 1 }, amount: { $sum: '$amount' } } }]),
  ]);
  res.json({
    success: true,
    signups: fillDays(signups, 30), applications: fillDays(apps, 30),
    revenue: fillDays(revenue, 30).map((r) => ({ date: r.date, rupees: Math.round(r.n) / 100 })),
    jobStatus: Object.fromEntries(jobStatus.map((r) => [r._id, r.n])), topJobs,
    payments: Object.fromEntries(payTotals.map((r) => [r._id, { count: r.n, amount: r.amount }])),
  });
});

// ---- admin tools
export const adminJobs = asyncHandler(async (req, res) => {
  const filter = {};
  if (['draft', 'open', 'closed'].includes(req.query.status)) filter.status = req.query.status;
  const jobs = await Job.find(filter).sort('-createdAt').limit(200).populate('recruiter', 'name email').select('title companyName status applicationsCount applicationFee createdAt recruiter').lean();
  res.json({ success: true, jobs });
});

export const adminSetJobStatus = asyncHandler(async (req, res) => {
  if (!['open', 'closed'].includes(req.body.status)) throw new AppError('Status must be open or closed', 400);
  const job = await Job.findByIdAndUpdate(req.params.id, { status: req.body.status, closedAt: req.body.status === 'closed' ? new Date() : undefined }, { new: true });
  if (!job) throw new AppError('Job not found', 404);
  await Notification.create({ user: job.recruiter, type: 'system', title: `Job ${req.body.status}`, message: `An administrator set "${job.title}" to ${req.body.status}`, link: '/recruiter/jobs' });
  await ActivityLog.create({ actor: req.user._id, actorRole: 'admin', action: 'admin.job_status', entity: 'Job', entityId: job._id, meta: { status: req.body.status }, ip: req.ip });
  res.json({ success: true, job });
});

export const activityLog = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = 25;
  const filter = req.query.action ? { action: new RegExp(`^${String(req.query.action).replace(/[^a-z._]/gi, '')}`) } : {};
  const [items, total] = await Promise.all([
    ActivityLog.find(filter).sort('-createdAt').skip((page - 1) * limit).limit(limit).populate('actor', 'name role').lean(),
    ActivityLog.countDocuments(filter),
  ]);
  res.json({ success: true, items, page, pages: Math.max(1, Math.ceil(total / limit)), total });
});

export const deleteNotification = asyncHandler(async (req, res) => {
  await Notification.deleteOne({ _id: req.params.id, user: req.user._id });
  res.json({ success: true });
});

export const listAllNotifications = asyncHandler(async (req, res) => {
  const filter = { user: req.user._id, ...(req.query.unread === 'true' ? { read: false } : {}) };
  const notifications = await Notification.find(filter).sort('-createdAt').limit(200).lean();
  res.json({ success: true, notifications });
});
