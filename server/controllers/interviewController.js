import Application from '../models/Application.js';
import Interview from '../models/Interview.js';
import User from '../models/User.js';
import { STAGES } from '../models/Round.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { logActivity, notify } from '../services/activity.js';
import { stageAllowed } from '../services/pipeline.js';

const end = (start, mins) => new Date(new Date(start).getTime() + mins * 60000);

// Two slots overlap when each starts before the other ends. Back-to-back (end == start) is allowed.
export const overlaps = (aStart, aMins, bStart, bMins) =>
  new Date(aStart) < end(bStart, bMins) && new Date(bStart) < end(aStart, aMins);

async function assertNoConflict({ interviewer, candidate, scheduledAt, durationMinutes, ignoreId }) {
  const from = new Date(new Date(scheduledAt).getTime() - 240 * 60000);
  const nearby = await Interview.find({
    status: 'scheduled', scheduledAt: { $gte: from, $lt: end(scheduledAt, durationMinutes) },
    $or: [{ interviewer }, { candidate }], ...(ignoreId ? { _id: { $ne: ignoreId } } : {}),
  }).lean();
  for (const i of nearby) {
    if (!overlaps(scheduledAt, durationMinutes, i.scheduledAt, i.durationMinutes)) continue;
    throw new AppError(String(i.interviewer) === String(interviewer) ? 'You already have an interview at that time' : 'This candidate already has an interview at that time', 409);
  }
}

const when = (d) => new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }) + ' IST';

async function ownedApplication(req, id) {
  const app = await Application.findById(id).populate('job');
  if (!app || app.status !== 'active') throw new AppError('Application not found', 404);
  if (String(app.job.recruiter) !== String(req.user._id) && req.user.role !== 'admin') throw new AppError('You can only manage your own applicants', 403);
  return app;
}

async function ownedInterview(req) {
  const iv = await Interview.findById(req.params.id).populate('job', 'title companyName recruiter');
  if (!iv) throw new AppError('Interview not found', 404);
  if (String(iv.interviewer) !== String(req.user._id) && req.user.role !== 'admin') throw new AppError('Interview not found', 404);
  return iv;
}

export const scheduleInterview = asyncHandler(async (req, res) => {
  const app = await ownedApplication(req, req.params.id);
  if (['selected', 'rejected'].includes(app.stage)) throw new AppError('A decision was already made for this candidate', 409);
  const { round, scheduledAt, durationMinutes, mode, meetingLink, location } = req.body;
  if (!stageAllowed(app.job, round)) throw new AppError(`This job's hiring process does not include a ${round === 'hr' ? 'HR' : 'technical'} round`, 400);
  await assertNoConflict({ interviewer: req.user._id, candidate: app.candidate, scheduledAt, durationMinutes });

  const online = mode === 'video';
  const iv = await Interview.create({
    application: app._id, job: app.job._id, candidate: app.candidate, interviewer: req.user._id,
    round, scheduledAt, durationMinutes, mode, meetingLink: online ? meetingLink : undefined, location: online ? undefined : location,
  });
  if (STAGES.indexOf(app.stage) < STAGES.indexOf(round)) {
    app.stage = round; app.stageHistory.push({ stage: round, by: req.user._id }); await app.save();
  }
  const cand = await User.findById(app.candidate).select('name email');
  await notify(cand, { type: 'interview', title: 'Interview scheduled', message: `${round === 'hr' ? 'HR' : 'Technical'} round for ${app.job.title} on ${when(scheduledAt)}`, link: '/candidate/interviews' }, { email: true });
  logActivity(req, 'interview.schedule', 'Interview', iv._id, { round });
  res.status(201).json({ success: true, interview: iv });
});

const POP = [['candidate', 'name email phone'], ['job', 'title companyName'], ['interviewer', 'name email']];
const populate = (q) => POP.reduce((acc, [p, s]) => acc.populate(p, s), q);

export const recruiterInterviews = asyncHandler(async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { interviewer: req.user._id };
  const interviews = await populate(Interview.find(filter).sort('scheduledAt').limit(300)).lean();
  res.json({ success: true, interviews });
});

export const candidateInterviews = asyncHandler(async (req, res) => {
  const interviews = await populate(Interview.find({ candidate: req.user._id }).sort('scheduledAt')).select('-feedback').lean();
  res.json({ success: true, interviews });
});

export const rescheduleInterview = asyncHandler(async (req, res) => {
  const iv = await ownedInterview(req);
  if (iv.status !== 'scheduled') throw new AppError('Only scheduled interviews can be moved', 409);
  const { scheduledAt, durationMinutes = iv.durationMinutes, meetingLink, location } = req.body;
  await assertNoConflict({ interviewer: iv.interviewer, candidate: iv.candidate, scheduledAt, durationMinutes, ignoreId: iv._id });
  // online interviews need a link (older ones may have none yet), on-site ones need a location
  if (iv.mode === 'video' && !(meetingLink || iv.meetingLink)) throw new AppError('Add the meeting link', 400);
  if (iv.mode === 'onsite' && !(location || iv.location)) throw new AppError('Add the location', 400);
  Object.assign(iv, { scheduledAt, durationMinutes, ...(meetingLink ? { meetingLink } : {}), ...(location ? { location } : {}) });
  await iv.save();
  const cand = await User.findById(iv.candidate).select('name email');
  await notify(cand, { type: 'interview', title: 'Interview rescheduled', message: `${iv.job.title}: new time ${when(scheduledAt)}`, link: '/candidate/interviews' }, { email: true });
  res.json({ success: true, interview: iv });
});

export const cancelInterview = asyncHandler(async (req, res) => {
  const iv = await ownedInterview(req);
  if (iv.status !== 'scheduled') throw new AppError('Only scheduled interviews can be cancelled', 409);
  iv.status = 'cancelled'; await iv.save();
  const cand = await User.findById(iv.candidate).select('name email');
  await notify(cand, { type: 'interview', title: 'Interview cancelled', message: `${iv.job.title} on ${when(iv.scheduledAt)} was cancelled`, link: '/candidate/interviews' }, { email: true });
  res.json({ success: true, interview: iv });
});

export const submitFeedback = asyncHandler(async (req, res) => {
  const iv = await ownedInterview(req);
  if (iv.status === 'cancelled') throw new AppError('This interview was cancelled', 409);
  if (new Date(iv.scheduledAt) > new Date()) throw new AppError('You can add feedback once the interview has started', 409);
  iv.feedback = { ...req.body, submittedAt: new Date() };
  iv.status = 'completed';
  await iv.save();
  // the marks feed the technical / HR cutoff
  await Application.updateOne({ _id: iv.application }, { $set: { [iv.round === 'hr' ? 'hrMarks' : 'technicalMarks']: req.body.marks } });
  logActivity(req, 'interview.feedback', 'Interview', iv._id);
  res.json({ success: true, interview: iv });
});
