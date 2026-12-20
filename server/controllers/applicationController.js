import Application from '../models/Application.js';
import Job from '../models/Job.js';
import Resume from '../models/Resume.js';
import User from '../models/User.js';
import Test from '../models/Test.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { scoreMatch, profileCompleteness } from '../services/resume/matcher.js';
import { logActivity, notify } from '../services/activity.js';
import { stageAllowed } from '../services/pipeline.js';
import Interview from '../models/Interview.js';

const STAGE_LABEL = { applied: 'Applied', screening: 'Screening', aptitude: 'Aptitude test', technical: 'Technical round', hr: 'HR round', selected: 'Selected', rejected: 'Not selected' };

// Skills = profile skills + resume skills; experience = the larger of profile and resume estimate.
export function candidateSnapshot(user, resume) {
  const p = resume?.parsed || {};
  return {
    skills: [...(user.skills || []), ...(p.skills || [])],
    experienceYears: Math.max(Number(user.totalExperienceYears) || 0, Number(p.experienceYears) || 0),
    education: [...(user.education || []).map((e) => ({ degree: e.degree })), ...(p.education || [])],
    completeness: profileCompleteness(user),
  };
}

export const applyToJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.jobId);
  if (!job || job.status !== 'open') throw new AppError('This job is not accepting applications', 400);
  if (job.deadline && job.deadline < new Date()) throw new AppError('The application deadline has passed', 400);

  const resumeId = req.body.resumeId || req.user.primaryResume;
  if (!resumeId) throw new AppError('Upload a resume before applying', 400);
  const resume = await Resume.findOne({ _id: resumeId, user: req.user._id });
  if (!resume) throw new AppError('Resume not found', 404);

  const existing = await Application.findOne({ job: job._id, candidate: req.user._id });
  if (existing && existing.status !== 'withdrawn' && existing.status !== 'pending_payment') throw new AppError('You have already applied to this job', 409);

  const match = scoreMatch(job, candidateSnapshot(req.user, resume));
  const needsPayment = job.applicationFee > 0;
  const fields = {
    resume: resume._id, coverNote: req.body.coverNote, match,
    status: needsPayment ? 'pending_payment' : 'active', stage: 'applied',
    stageHistory: [{ stage: 'applied', by: req.user._id }],
  };
  let app;
  if (existing) { Object.assign(existing, fields); app = await existing.save(); } else app = await Application.create({ job: job._id, candidate: req.user._id, ...fields });

  if (!needsPayment) await finalizeApplication(app, job, req.user);
  logActivity(req, 'application.create', 'Application', app._id, { job: job._id });
  res.status(201).json({ success: true, application: app, requiresPayment: needsPayment, amountInPaise: needsPayment ? job.applicationFee * 100 : 0 });
});

// Called once an application is active (free job now, paid job after payment verification in the payments phase).
export async function finalizeApplication(app, job, candidate) {
  await Job.updateOne({ _id: job._id }, { $inc: { applicationsCount: 1 } });
  await notify(job.recruiter, { type: 'application', title: 'New application', message: `${candidate.name} applied for ${job.title}`, link: `/recruiter/jobs/${job._id}/applicants` });
  await notify(candidate._id, { type: 'application', title: 'Application submitted', message: `Your application for ${job.title} at ${job.companyName} was received`, link: '/candidate/applications' });
}

export const myApplications = asyncHandler(async (req, res) => {
  const applications = await Application.find({ candidate: req.user._id, status: { $ne: 'withdrawn' } })
    .select('-notes -rating -technicalMarks -hrMarks')
    .sort('-createdAt').populate('job', 'title companyName location workMode status applicationFee pipeline').lean();
  const upcoming = await Interview.find({ candidate: req.user._id, status: 'scheduled' }).sort('scheduledAt').select('application round mode scheduledAt durationMinutes meetingLink location').lean();
  const nextByApp = new Map();
  upcoming.forEach((i) => { if (!nextByApp.has(String(i.application))) nextByApp.set(String(i.application), i); });
  const tests = await Test.find({ job: { $in: applications.map((a) => a.job?._id) }, isActive: true }).select('job').lean();
  const withTest = new Set(tests.map((t) => String(t.job)));
  res.json({ success: true, applications: applications.map((a) => ({ ...a, hasTest: withTest.has(String(a.job?._id)), nextInterview: nextByApp.get(String(a._id)) || null })) });
});

export const withdraw = asyncHandler(async (req, res) => {
  const app = await Application.findOne({ _id: req.params.id, candidate: req.user._id });
  if (!app) throw new AppError('Application not found', 404);
  if (['selected', 'rejected'].includes(app.stage)) throw new AppError('A decision has already been made on this application', 409);
  if (app.status === 'withdrawn') throw new AppError('Already withdrawn', 409);
  if (app.status === 'active') await Job.updateOne({ _id: app.job, applicationsCount: { $gt: 0 } }, { $inc: { applicationsCount: -1 } });
  app.status = 'withdrawn';
  await app.save();
  res.json({ success: true });
});

async function jobForRecruiter(req, jobId) {
  const job = await Job.findById(jobId);
  if (!job) throw new AppError('Job not found', 404);
  if (String(job.recruiter) !== String(req.user._id) && req.user.role !== 'admin') throw new AppError('You can only view applicants for your own jobs', 403);
  return job;
}

export const jobApplicants = asyncHandler(async (req, res) => {
  const job = await jobForRecruiter(req, req.params.jobId);
  const filter = { job: job._id, status: 'active' };
  if (req.query.stage) filter.stage = String(req.query.stage);
  const applications = await Application.find(filter).sort('-match.score')
    .populate('candidate', 'name email phone headline location skills totalExperienceYears')
    .populate('resume', 'originalName parsed.skills parsed.experienceYears').lean();
  res.json({ success: true, job, applications });
});

async function ownedApplication(req) {
  const app = await Application.findById(req.params.id).populate('job');
  if (!app || app.status !== 'active') throw new AppError('Application not found', 404);
  if (String(app.job.recruiter) !== String(req.user._id) && req.user.role !== 'admin') throw new AppError('You can only manage applicants for your own jobs', 403);
  return app;
}

export const updateStage = asyncHandler(async (req, res) => {
  const app = await ownedApplication(req);
  const { stage } = req.body;
  if (stage === app.stage) return res.json({ success: true, application: app });
  if (!stageAllowed(app.job, stage)) throw new AppError(`This job's hiring process does not include the ${STAGE_LABEL[stage]} round`, 400);
  app.stage = stage;
  app.stageHistory.push({ stage, by: req.user._id });
  if (['selected', 'rejected'].includes(stage)) app.decidedAt = new Date(); else app.decidedAt = undefined;
  await app.save();
  const candidate = await User.findById(app.candidate).select('email name');
  await notify(candidate, { type: 'stage', title: `Application update: ${STAGE_LABEL[stage]}`, message: stage === 'aptitude' ? `Your aptitude test for ${app.job.title} is ready. Open My applications to take it.` : ['technical', 'hr'].includes(stage) ? `${app.job.title}: the recruiter will schedule your ${STAGE_LABEL[stage]} video interview.` : `${app.job.title} at ${app.job.companyName}`, link: '/candidate/applications' }, { email: ['selected', 'rejected', 'aptitude'].includes(stage) });
  logActivity(req, 'application.stage', 'Application', app._id, { stage });
  res.json({ success: true, application: app });
});

export const addNote = asyncHandler(async (req, res) => {
  const app = await ownedApplication(req);
  app.notes.push({ author: req.user._id, text: req.body.text });
  await app.save();
  res.json({ success: true, notes: app.notes });
});

export const rateApplication = asyncHandler(async (req, res) => {
  const app = await ownedApplication(req);
  app.rating = req.body.rating;
  await app.save();
  res.json({ success: true, rating: app.rating });
});
