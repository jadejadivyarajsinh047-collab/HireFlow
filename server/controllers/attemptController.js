import Test from '../models/Test.js';
import Question from '../models/Question.js';
import TestAttempt from '../models/TestAttempt.js';
import Application from '../models/Application.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { pickQuestions, scoreAttempt } from '../services/scoring.js';
import { notify, logActivity } from '../services/activity.js';

const GRACE_MS = 5000; // network slack when saving the last answers

async function candidateApplication(req) {
  const app = await Application.findOne({ _id: req.params.id, candidate: req.user._id }).populate('job', 'title companyName recruiter');
  if (!app || app.status !== 'active') throw new AppError('Application not found', 404);
  return app;
}

const publicTest = (t, total) => ({
  _id: t._id, title: t.title, durationMinutes: t.durationMinutes, totalQuestions: total,
  sections: t.sectionConfig, marksPerQuestion: t.marksPerQuestion, negativeMarking: t.negativeMarking,
  cutoffPercent: t.cutoffPercent, maxTabSwitches: t.maxTabSwitches,
});

// Test description and the candidate's attempt status (never any answers).
export const testInfo = asyncHandler(async (req, res) => {
  const app = await candidateApplication(req);
  const test = await Test.findOne({ job: app.job._id, isActive: true });
  if (!test) throw new AppError('There is no aptitude test for this job', 404);
  let attempt = await TestAttempt.findOne({ test: test._id, application: app._id });
  if (attempt?.status === 'in_progress' && attempt.expiresAt.getTime() + GRACE_MS < Date.now()) attempt = await finalize(attempt, test, 'auto_submitted');
  res.json({
    success: true, job: app.job, stage: app.stage, canStart: app.stage === 'aptitude' && !attempt,
    test: publicTest(test, test.sectionConfig.reduce((n, s) => n + s.count, 0)),
    attempt: attempt && { _id: attempt._id, status: attempt.status, expiresAt: attempt.expiresAt, result: attempt.status === 'in_progress' ? undefined : attempt.result },
  });
});

// Builds what the candidate may see: questions without correctIndex.
async function paper(attempt, test) {
  const docs = await Question.find({ _id: { $in: attempt.questions } }).select('section text options').lean();
  const byId = new Map(docs.map((d) => [String(d._id), d]));
  return {
    attempt: { _id: attempt._id, status: attempt.status, startedAt: attempt.startedAt, expiresAt: attempt.expiresAt, tabSwitches: attempt.tabSwitches },
    test: publicTest(test, attempt.questions.length),
    questions: attempt.questions.map((id) => byId.get(String(id))).filter(Boolean),
    answers: Object.fromEntries(attempt.answers.filter((a) => a.selected !== null && a.selected !== undefined).map((a) => [String(a.question), a.selected])),
    serverTime: new Date(),
  };
}

export const startTest = asyncHandler(async (req, res) => {
  const app = await candidateApplication(req);
  if (app.stage !== 'aptitude') throw new AppError('Your aptitude test opens when the recruiter moves you to the Aptitude stage', 409);
  const test = await Test.findOne({ job: app.job._id, isActive: true });
  if (!test) throw new AppError('There is no aptitude test for this job', 404);

  let attempt = await TestAttempt.findOne({ test: test._id, application: app._id });
  if (!attempt) {
    const bank = await Question.find({ owner: test.recruiter }).select('section').lean();
    let ids;
    try { ids = pickQuestions(bank, test.sectionConfig); } catch (e) { throw new AppError('This test is not ready yet. Please contact the recruiter.', 409); }
    try {
      attempt = await TestAttempt.create({
        test: test._id, application: app._id, candidate: req.user._id, questions: ids,
        expiresAt: new Date(Date.now() + test.durationMinutes * 60000),
      });
      logActivity(req, 'test.start', 'TestAttempt', attempt._id);
    } catch (e) {
      if (e.code !== 11000) throw e; // double-click race: another request already created it
      attempt = await TestAttempt.findOne({ test: test._id, application: app._id });
    }
  }
  if (attempt.status !== 'in_progress') return res.json({ success: true, finished: true, result: attempt.result, status: attempt.status });
  if (attempt.expiresAt.getTime() + GRACE_MS < Date.now()) {
    const done = await finalize(attempt, test, 'auto_submitted');
    return res.json({ success: true, finished: true, result: done.result, status: done.status });
  }
  res.json({ success: true, finished: false, ...(await paper(attempt, test)) });
});

async function ownedAttempt(req) {
  const attempt = await TestAttempt.findOne({ _id: req.params.id, candidate: req.user._id });
  if (!attempt) throw new AppError('Test attempt not found', 404);
  const test = await Test.findById(attempt.test);
  return { attempt, test };
}

// Claims the attempt exactly once, then scores it on the server.
async function finalize(attempt, test, status) {
  const claimed = await TestAttempt.findOneAndUpdate(
    { _id: attempt._id, status: 'in_progress' },
    { status, submittedAt: new Date() },
    { new: true },
  );
  if (!claimed) return TestAttempt.findById(attempt._id); // someone else already finalized it

  const questions = await Question.find({ _id: { $in: claimed.questions } }).select('section correctIndex').lean();
  const result = scoreAttempt({
    questions, answers: claimed.answers, marksPerQuestion: test.marksPerQuestion,
    negativeMarking: test.negativeMarking, cutoffPercent: test.cutoffPercent,
  });
  claimed.result = result;
  await claimed.save();

  const app = await Application.findByIdAndUpdate(claimed.application, { aptitudeScore: result.percent, aptitudePassed: result.passed }, { new: true }).populate('job', 'title recruiter');
  if (app) {
    await notify(app.job.recruiter, { type: 'test', title: 'Aptitude test completed', message: `${app.job.title}: scored ${result.percent}% (${result.passed ? 'passed' : 'below cutoff'})`, link: `/recruiter/jobs/${app.job._id}/test` });
    await notify(claimed.candidate, { type: 'test', title: 'Aptitude test submitted', message: `${app.job.title}: you scored ${result.percent}%`, link: '/candidate/applications' });
  }
  return claimed;
}

export const saveAnswer = asyncHandler(async (req, res) => {
  const { attempt, test } = await ownedAttempt(req);
  if (attempt.status !== 'in_progress') throw new AppError('This test has already been submitted', 409);
  if (attempt.expiresAt.getTime() + GRACE_MS < Date.now()) {
    const done = await finalize(attempt, test, 'auto_submitted');
    return res.status(409).json({ success: false, message: 'Time is up. Your test was submitted automatically.', finished: true, result: done.result });
  }
  const { question, selected } = req.body;
  if (!attempt.questions.some((id) => String(id) === question)) throw new AppError('That question is not part of this test', 400);
  if (selected !== null) {
    const q = await Question.findById(question).select('options');
    if (!q || selected >= q.options.length) throw new AppError('Invalid option', 400);
  }
  attempt.answers = attempt.answers.filter((a) => String(a.question) !== question);
  if (selected !== null) attempt.answers.push({ question, selected, savedAt: new Date() });
  await attempt.save();
  res.json({ success: true });
});

export const submitTest = asyncHandler(async (req, res) => {
  const { attempt, test } = await ownedAttempt(req);
  const done = await finalize(attempt, test, 'submitted');
  res.json({ success: true, status: done.status, result: done.result });
});

// Called by the client when the candidate leaves the tab or window.
export const tabSwitch = asyncHandler(async (req, res) => {
  const { attempt, test } = await ownedAttempt(req);
  if (attempt.status !== 'in_progress') return res.json({ success: true, finished: true });
  const updated = await TestAttempt.findOneAndUpdate({ _id: attempt._id, status: 'in_progress' }, { $inc: { tabSwitches: 1 } }, { new: true });
  if (!updated) return res.json({ success: true, finished: true });
  if (updated.tabSwitches > test.maxTabSwitches) {
    const done = await finalize(updated, test, 'auto_submitted');
    return res.json({ success: true, finished: true, autoSubmitted: true, result: done.result });
  }
  res.json({ success: true, finished: false, tabSwitches: updated.tabSwitches, max: test.maxTabSwitches });
});
