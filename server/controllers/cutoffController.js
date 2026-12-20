import Application from '../models/Application.js';
import Job from '../models/Job.js';
import User from '../models/User.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { logActivity, notify } from '../services/activity.js';
import { ROUNDS, ROUND_LABEL, planCutoff, roundEnabled, scoreOf } from '../services/cutoff.js';

const STAGE_TITLE = { aptitude: 'Your aptitude test is ready', technical: 'You moved to the technical interview round', hr: 'You moved to the HR interview round', selected: 'Congratulations! You are selected', rejected: 'Update on your application' };

function passMessage(stage, job) {
  if (stage === 'aptitude') return `You cleared the resume screening for ${job.title} at ${job.companyName}. Your aptitude test is ready: open My applications in HireFlow to take it.`;
  if (stage === 'selected') return `You have been selected for ${job.title} at ${job.companyName}. The recruiter will contact you with the next steps.`;
  return `You cleared the previous round for ${job.title} at ${job.companyName}. The recruiter will schedule your ${stage === 'hr' ? 'HR' : 'technical'} video interview in HireFlow.`;
}
const failMessage = (round, job) => `Thank you for applying to ${job.title} at ${job.companyName}. After reviewing the ${ROUND_LABEL[round]}, we will not be moving forward with your application this time. We wish you every success.`;

// Recruiter applies a cutoff to one round. The server recomputes who passes; the client's preview is never trusted.
export const applyCutoff = asyncHandler(async (req, res) => {
  const { round, expected } = req.body;
  const cutoff = Number(req.body.cutoff);
  if (!ROUNDS.includes(round)) throw new AppError('Unknown round', 400);
  if (!Number.isFinite(cutoff) || cutoff < 0 || cutoff > 100) throw new AppError('Cutoff must be a number from 0 to 100', 400);

  const job = await Job.findById(req.params.jobId);
  if (!job) throw new AppError('Job not found', 404);
  if (String(job.recruiter) !== String(req.user._id) && req.user.role !== 'admin') throw new AppError('You can only manage your own jobs', 403);
  if (!roundEnabled(job, round)) throw new AppError('This round is not part of the job\'s hiring process', 400);

  const apps = await Application.find({ job: job._id, status: 'active' });
  const plan = planCutoff(job, round, cutoff, apps);
  if (!plan.pass.length && !plan.fail.length) throw new AppError('No candidates have a score for this round yet', 409);
  if (expected && (expected.pass !== plan.pass.length || expected.fail !== plan.fail.length)) throw new AppError('Results changed while you were reviewing. Refresh the page and check the preview again.', 409);

  const users = new Map((await User.find({ _id: { $in: [...plan.pass, ...plan.fail].map((a) => a.candidate) } }).select('name email')).map((u) => [String(u._id), u]));
  const move = async (app, stage, message) => {
    const score = scoreOf(round, app);
    app.stage = stage;
    app.stageHistory.push({ stage, by: req.user._id, note: `Cutoff ${cutoff} on ${ROUND_LABEL[round]} (score ${score})` });
    app.decidedAt = ['selected', 'rejected'].includes(stage) ? new Date() : undefined;
    await app.save();
    await notify(users.get(String(app.candidate)) || app.candidate, { type: 'stage', title: STAGE_TITLE[stage], message, link: '/candidate/applications' }, { email: ['aptitude', 'selected', 'rejected'].includes(stage) });
  };
  for (const a of plan.pass) await move(a, plan.target, passMessage(plan.target, job));
  for (const a of plan.fail) await move(a, 'rejected', failMessage(round, job));

  await Job.updateOne({ _id: job._id }, { $set: { [`cutoffs.${round}`]: cutoff } });
  logActivity(req, 'job.cutoff', 'Job', job._id, { round, cutoff, passed: plan.pass.length, rejected: plan.fail.length, target: plan.target });
  res.json({ success: true, moved: plan.pass.length, rejected: plan.fail.length, pending: plan.pending.length, target: plan.target });
});
