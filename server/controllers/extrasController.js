import User from '../models/User.js';
import Job from '../models/Job.js';
import Application from '../models/Application.js';
import Interview from '../models/Interview.js';
import Notification from '../models/Notification.js';
import { STAGES } from '../models/Round.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { logActivity, notify } from '../services/activity.js';
import { toCsv } from '../services/csv.js';
import { buildIcs } from '../services/ics.js';
import { stageAllowed } from '../services/pipeline.js';
import { callAccess } from '../services/callAccess.js';

const STAGE_LABEL = { applied: 'Applied', screening: 'Screening', aptitude: 'Aptitude test', technical: 'Technical round', hr: 'HR round', selected: 'Selected', rejected: 'Not selected' };
const sendCsv = (res, name, csv) => {
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${name}"`);
  res.send('\ufeff' + csv); // BOM so Excel reads UTF-8
};

// ---- candidate: saved jobs
export const listSaved = asyncHandler(async (req, res) => {
  const me = await User.findById(req.user._id).select('savedJobs').lean();
  const ids = (me.savedJobs || []).map(String);
  const jobs = await Job.find({ _id: { $in: ids }, status: 'open' }).sort('-createdAt').lean();
  res.json({ success: true, jobs, ids });
});

export const saveJob = asyncHandler(async (req, res) => {
  if (!(await Job.exists({ _id: req.params.jobId }))) throw new AppError('Job not found', 404);
  await User.updateOne({ _id: req.user._id }, { $addToSet: { savedJobs: req.params.jobId } });
  res.json({ success: true, saved: true });
});

export const unsaveJob = asyncHandler(async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $pull: { savedJobs: req.params.jobId } });
  res.json({ success: true, saved: false });
});

// ---- calendar invite (candidate or the interviewer)
export const interviewCalendar = asyncHandler(async (req, res) => {
  const iv = await Interview.findById(req.params.id).populate('job', 'title companyName');
  const uid = String(req.user._id);
  if (!iv || (uid !== String(iv.candidate) && uid !== String(iv.interviewer) && req.user.role !== 'admin')) throw new AppError('Interview not found', 404);
  const ics = buildIcs({
    id: String(iv._id), title: `${iv.round === 'hr' ? 'HR' : 'Technical'} interview: ${iv.job.title}`,
    description: `${iv.job.companyName}. ${iv.mode} interview.${iv.meetingLink ? ` Join: ${iv.meetingLink}` : ''}`,
    start: iv.scheduledAt, minutes: iv.durationMinutes, location: iv.mode === 'onsite' ? iv.location : iv.meetingLink, url: iv.meetingLink,
  });
  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="interview.ics"');
  res.send(ics);
});

// ---- recruiter
async function ownedJob(req, id) {
  const job = await Job.findById(id);
  if (!job) throw new AppError('Job not found', 404);
  if (String(job.recruiter) !== String(req.user._id) && req.user.role !== 'admin') throw new AppError('You can only manage your own jobs', 403);
  return job;
}

export const exportApplicants = asyncHandler(async (req, res) => {
  const job = await ownedJob(req, req.params.jobId);
  const apps = await Application.find({ job: job._id, status: 'active' }).sort('-match.score').populate('candidate', 'name email phone location totalExperienceYears').lean();
  const rows = apps.map((a) => [a.candidate?.name, a.candidate?.email, a.candidate?.phone, a.candidate?.location, a.candidate?.totalExperienceYears, STAGE_LABEL[a.stage], a.match?.score, a.aptitudeScore, a.rating, (a.match?.matchedSkills || []).join('; '), (a.match?.missingSkills || []).join('; '), a.createdAt]);
  sendCsv(res, `applicants-${job._id}.csv`, toCsv(['Name', 'Email', 'Phone', 'Location', 'Experience (yrs)', 'Stage', 'Match score', 'Aptitude %', 'Rating', 'Matched skills', 'Missing skills', 'Applied at'], rows));
});

export const bulkStage = asyncHandler(async (req, res) => {
  const { ids, stage } = req.body;
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > 200) throw new AppError('Select between 1 and 200 applicants', 400);
  if (!STAGES.includes(stage)) throw new AppError('Invalid stage', 400);
  const apps = await Application.find({ _id: { $in: ids }, status: 'active' }).populate('job');
  const mine = apps.filter((a) => String(a.job.recruiter) === String(req.user._id) || req.user.role === 'admin');
  if (mine.length !== ids.length) throw new AppError('Some applicants were not found or are not yours', 403);
  const bad = mine.find((a) => !stageAllowed(a.job, stage));
  if (bad) throw new AppError(`"${bad.job.title}" does not include the ${STAGE_LABEL[stage]} round in its hiring process`, 400);
  let changed = 0;
  for (const a of mine) {
    if (a.stage === stage) continue;
    a.stage = stage; a.stageHistory.push({ stage, by: req.user._id });
    a.decidedAt = ['selected', 'rejected'].includes(stage) ? new Date() : undefined;
    await a.save(); changed += 1;
    const cand = await User.findById(a.candidate).select('email name');
    await notify(cand, { type: 'stage', title: `Application update: ${STAGE_LABEL[stage]}`, message: `${a.job.title} at ${a.job.companyName}`, link: '/candidate/applications' }, { email: ['selected', 'rejected', 'aptitude'].includes(stage) });
  }
  logActivity(req, 'application.bulk_stage', 'Application', undefined, { stage, changed });
  res.json({ success: true, changed });
});

export const cloneJob = asyncHandler(async (req, res) => {
  const src = (await ownedJob(req, req.params.id)).toObject();
  const copy = await Job.create({
    ...['companyName', 'description', 'responsibilities', 'requiredSkills', 'preferredSkills', 'location', 'workMode', 'employmentType', 'minExperience', 'maxExperience', 'salaryMin', 'salaryMax', 'openings', 'applicationFee', 'pipeline'].reduce((o, k) => ({ ...o, [k]: src[k] }), {}),
    title: `${src.title} (copy)`.slice(0, 120), recruiter: src.recruiter, status: 'draft',
  });
  logActivity(req, 'job.clone', 'Job', copy._id);
  res.status(201).json({ success: true, job: copy });
});

// ---- video call page header + access check (also keeps the login token fresh during long calls)
export const callInfo = asyncHandler(async (req, res) => {
  const iv = await Interview.findById(req.params.id).populate('job', 'title companyName').populate('candidate', 'name').populate('interviewer', 'name').lean();
  if (!iv || !iv.candidate || !iv.interviewer || !iv.job) throw new AppError('Interview not found', 404);
  // callAccess compares plain ids, but candidate/interviewer are populated into objects above
  const access = callAccess({ ...iv, candidate: iv.candidate._id, interviewer: iv.interviewer._id }, req.user._id);
  if (access.error === 'Interview not found') throw new AppError('Interview not found', 404);
  const isInterviewer = String(iv.interviewer._id) === String(req.user._id);
  res.json({
    success: true, access: { ok: access.ok, error: access.error, opensAt: access.opensAt }, role: isInterviewer ? 'interviewer' : 'candidate',
    title: iv.job.title, company: iv.job.companyName, round: iv.round, scheduledAt: iv.scheduledAt, durationMinutes: iv.durationMinutes,
    other: { name: isInterviewer ? iv.candidate.name : iv.interviewer.name },
  });
});

// ---- admin
export const announce = asyncHandler(async (req, res) => {
  const { title, message, audience } = req.body;
  if (!title?.trim() || title.length > 120) throw new AppError('Title is required (max 120 characters)', 400);
  if (message && message.length > 500) throw new AppError('Message is too long (max 500 characters)', 400);
  const roles = { all: ['candidate', 'recruiter'], candidates: ['candidate'], recruiters: ['recruiter'] }[audience];
  if (!roles) throw new AppError('Choose who should receive it', 400);
  const users = await User.find({ role: { $in: roles }, isActive: true }).select('_id').lean();
  if (users.length) await Notification.insertMany(users.map((u) => ({ user: u._id, type: 'system', title: title.trim(), message: message?.trim() })));
  logActivity(req, 'admin.announcement', 'User', undefined, { audience, recipients: users.length });
  res.status(201).json({ success: true, recipients: users.length });
});

export const exportUsers = asyncHandler(async (_req, res) => {
  const users = await User.find().sort('-createdAt').select('name email role isActive isEmailVerified createdAt lastLoginAt').lean();
  sendCsv(res, 'users.csv', toCsv(['Name', 'Email', 'Role', 'Active', 'Email verified', 'Joined', 'Last login'], users.map((u) => [u.name, u.email, u.role, u.isActive ? 'yes' : 'no', u.isEmailVerified ? 'yes' : 'no', u.createdAt, u.lastLoginAt])));
});