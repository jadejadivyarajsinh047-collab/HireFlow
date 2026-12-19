import Test from '../models/Test.js';
import Question from '../models/Question.js';
import TestAttempt from '../models/TestAttempt.js';
import Job from '../models/Job.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { logActivity } from '../services/activity.js';

// ---------------- question bank (owned by the recruiter)
export const listQuestions = asyncHandler(async (req, res) => {
  const filter = { owner: req.user._id };
  if (['quantitative', 'logical', 'verbal'].includes(req.query.section)) filter.section = req.query.section;
  const [questions, counts] = await Promise.all([
    Question.find(filter).sort('-createdAt').limit(300).lean(),
    Question.aggregate([{ $match: { owner: req.user._id } }, { $group: { _id: '$section', n: { $sum: 1 } } }]),
  ]);
  res.json({ success: true, questions, counts: Object.fromEntries(counts.map((c) => [c._id, c.n])) });
});

export const createQuestion = asyncHandler(async (req, res) => {
  const q = await Question.create({ ...req.body, owner: req.user._id });
  res.status(201).json({ success: true, question: q });
});

async function ownedQuestion(req) {
  const q = await Question.findOne({ _id: req.params.id, owner: req.user._id });
  if (!q) throw new AppError('Question not found', 404);
  return q;
}
const inUse = (id) => TestAttempt.exists({ questions: id });

export const updateQuestion = asyncHandler(async (req, res) => {
  const q = await ownedQuestion(req);
  if (await inUse(q._id)) throw new AppError('This question was already used in a candidate test and can no longer be edited', 409);
  Object.assign(q, req.body);
  await q.save();
  res.json({ success: true, question: q });
});

export const deleteQuestion = asyncHandler(async (req, res) => {
  const q = await ownedQuestion(req);
  if (await inUse(q._id)) throw new AppError('This question was already used in a candidate test and cannot be deleted', 409);
  await q.deleteOne();
  res.json({ success: true });
});

// ---------------- test for a job (one per job)
async function ownedJob(req) {
  const job = await Job.findById(req.params.jobId);
  if (!job) throw new AppError('Job not found', 404);
  if (String(job.recruiter) !== String(req.user._id) && req.user.role !== 'admin') throw new AppError('You can only manage tests for your own jobs', 403);
  return job;
}

export const getJobTest = asyncHandler(async (req, res) => {
  const job = await ownedJob(req);
  const test = await Test.findOne({ job: job._id }).lean();
  let attempts = [];
  if (test) {
    attempts = await TestAttempt.find({ test: test._id }).sort('-result.percent')
      .populate('candidate', 'name email').select('candidate status result tabSwitches submittedAt startedAt').lean();
  }
  const counts = await Question.aggregate([{ $match: { owner: job.recruiter } }, { $group: { _id: '$section', n: { $sum: 1 } } }]);
  res.json({ success: true, job: { _id: job._id, title: job.title }, test, attempts, bank: Object.fromEntries(counts.map((c) => [c._id, c.n])) });
});

export const saveJobTest = asyncHandler(async (req, res) => {
  const job = await ownedJob(req);
  const data = req.body;

  // every configured section must have enough questions in the bank
  for (const { section, count } of data.sectionConfig) {
    const have = await Question.countDocuments({ owner: job.recruiter, section });
    if (have < count) throw new AppError(`The ${section} section needs ${count} questions, but your question bank has ${have}. Add more questions first.`, 422);
  }

  let test = await Test.findOne({ job: job._id });
  if (test) {
    if (await TestAttempt.exists({ test: test._id })) {
      // candidates have started: only flags that cannot change anyone's paper or score
      test.isActive = data.isActive;
      test.cutoffPercent = data.cutoffPercent;
      test.maxTabSwitches = data.maxTabSwitches;
      await test.save();
      return res.json({ success: true, test, limited: true });
    }
    Object.assign(test, data);
    await test.save();
  } else {
    test = await Test.create({ ...data, job: job._id, recruiter: job.recruiter });
  }
  logActivity(req, 'test.save', 'Test', test._id);
  res.json({ success: true, test });
});
