import Job from '../models/Job.js';
import Application from '../models/Application.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { logActivity } from '../services/activity.js';

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Public listing: only open, not-expired jobs.
export const listJobs = asyncHandler(async (req, res) => {
  const { q, location, workMode, employmentType, maxExperience, page, limit } = req.validatedQuery;
  const filter = { status: 'open', $or: [{ deadline: null }, { deadline: { $exists: false } }, { deadline: { $gte: new Date() } }] };
  const and = [];
  if (q) {
    const re = new RegExp(esc(q), 'i');
    and.push({ $or: [{ title: re }, { companyName: re }, { requiredSkills: re }, { preferredSkills: re }] });
  }
  if (location) filter.location = new RegExp(esc(location), 'i');
  if (workMode) filter.workMode = workMode;
  if (employmentType) filter.employmentType = employmentType;
  if (maxExperience !== undefined) filter.minExperience = { $lte: maxExperience };
  if (and.length) filter.$and = and;

  const [jobs, total] = await Promise.all([
    Job.find(filter).select('-description -responsibilities').sort('-createdAt').skip((page - 1) * limit).limit(limit).lean(),
    Job.countDocuments(filter),
  ]);
  res.json({ success: true, jobs, total, page, pages: Math.ceil(total / limit) });
});

export const getJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id).lean();
  const isOwner = req.user && String(job?.recruiter) === String(req.user._id);
  if (!job || (job.status === 'draft' && !isOwner && req.user?.role !== 'admin')) throw new AppError('Job not found', 404);
  let myApplication = null;
  if (req.user?.role === 'candidate') {
    myApplication = await Application.findOne({ job: job._id, candidate: req.user._id }).select('status stage createdAt match.score').lean();
  }
  res.json({ success: true, job, myApplication });
});

// ---- recruiter
export const myJobs = asyncHandler(async (req, res) => {
  const jobs = await Job.find({ recruiter: req.user._id }).sort('-createdAt').lean();
  const counts = await Application.aggregate([
    { $match: { job: { $in: jobs.map((j) => j._id) }, status: 'active' } },
    { $group: { _id: '$job', total: { $sum: 1 }, shortlisted: { $sum: { $cond: [{ $in: ['$stage', ['screening', 'aptitude', 'technical', 'hr', 'selected']] }, 1, 0] } } } },
  ]);
  const map = Object.fromEntries(counts.map((c) => [String(c._id), c]));
  res.json({ success: true, jobs: jobs.map((j) => ({ ...j, applicants: map[String(j._id)]?.total || 0, shortlisted: map[String(j._id)]?.shortlisted || 0 })) });
});

export const createJob = asyncHandler(async (req, res) => {
  const job = await Job.create({ ...req.body, recruiter: req.user._id, closedAt: req.body.status === 'closed' ? new Date() : undefined });
  logActivity(req, 'job.create', 'Job', job._id);
  res.status(201).json({ success: true, job });
});

async function ownedJob(req) {
  const job = await Job.findById(req.params.id);
  if (!job) throw new AppError('Job not found', 404);
  if (String(job.recruiter) !== String(req.user._id) && req.user.role !== 'admin') throw new AppError('You can only manage your own jobs', 403);
  return job;
}

export const updateJob = asyncHandler(async (req, res) => {
  const job = await ownedJob(req);
  Object.assign(job, req.body);
  job.closedAt = job.status === 'closed' ? (job.closedAt || new Date()) : undefined;
  await job.save();
  logActivity(req, 'job.update', 'Job', job._id);
  res.json({ success: true, job });
});

export const setJobStatus = asyncHandler(async (req, res) => {
  const job = await ownedJob(req);
  const { status } = req.body;
  if (!['open', 'closed'].includes(status)) throw new AppError('Status must be open or closed', 422);
  job.status = status;
  job.closedAt = status === 'closed' ? new Date() : undefined;
  await job.save();
  res.json({ success: true, job });
});

export const deleteJob = asyncHandler(async (req, res) => {
  const job = await ownedJob(req);
  if (await Application.exists({ job: job._id })) throw new AppError('This job has applications. Close it instead of deleting.', 409);
  await job.deleteOne();
  logActivity(req, 'job.delete', 'Job', job._id);
  res.json({ success: true });
});
