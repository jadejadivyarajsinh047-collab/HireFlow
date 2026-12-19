import fs from 'fs';
import path from 'path';
import Resume from '../models/Resume.js';
import Application from '../models/Application.js';
import User from '../models/User.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { UPLOAD_DIR, verifyMagicBytes } from '../middleware/upload.js';
import { extractText, parseResumeText, hashText } from '../services/resume/resumeParser.js';
import { logActivity } from '../services/activity.js';

const rm = (f) => fs.promises.unlink(f).catch(() => {});

export const uploadResume = asyncHandler(async (req, res) => {
  const file = req.file;
  if (!file) throw new AppError('Choose a PDF or DOCX file to upload', 400);
  if (!verifyMagicBytes(file.path, file.mimetype)) { await rm(file.path); throw new AppError('File content does not match its type', 400); }

  let text = '';
  try { text = await extractText(file.path, file.mimetype); } catch { /* handled below */ }
  if (text.trim().length < 50) {
    await rm(file.path);
    throw new AppError('We could not read any text from this file. Scanned images are not supported; upload a text-based PDF or DOCX.', 422);
  }

  const contentHash = hashText(text);
  const dup = await Resume.findOne({ user: req.user._id, contentHash });
  if (dup) { await rm(file.path); throw new AppError('You have already uploaded this resume', 409); }

  const parsed = parseResumeText(text);
  const resume = await Resume.create({
    user: req.user._id, originalName: file.originalname.slice(0, 150), fileName: file.filename,
    mimeType: file.mimetype, size: file.size, contentHash, rawText: text.slice(0, 60000), parsed,
  });

  // First resume becomes primary and seeds an empty profile (never overwrites what the user typed).
  const user = await User.findById(req.user._id);
  if (!user.primaryResume) user.primaryResume = resume._id;
  if (!user.skills.length) user.skills = parsed.skills;
  if (!user.totalExperienceYears && parsed.experienceYears) user.totalExperienceYears = parsed.experienceYears;
  if (!user.phone && parsed.phone) user.phone = parsed.phone;
  await user.save({ validateBeforeSave: false });

  logActivity(req, 'resume.upload', 'Resume', resume._id);
  const out = resume.toObject(); delete out.rawText;
  res.status(201).json({ success: true, resume: out, user: user.toSafeJSON() });
});

export const listResumes = asyncHandler(async (req, res) => {
  const resumes = await Resume.find({ user: req.user._id }).sort('-createdAt');
  res.json({ success: true, resumes, primary: req.user.primaryResume });
});

export const setPrimary = asyncHandler(async (req, res) => {
  const resume = await Resume.findOne({ _id: req.params.id, user: req.user._id });
  if (!resume) throw new AppError('Resume not found', 404);
  await User.updateOne({ _id: req.user._id }, { primaryResume: resume._id });
  res.json({ success: true });
});

export const deleteResume = asyncHandler(async (req, res) => {
  const resume = await Resume.findOne({ _id: req.params.id, user: req.user._id });
  if (!resume) throw new AppError('Resume not found', 404);
  if (await Application.exists({ resume: resume._id })) throw new AppError('This resume is attached to an application and cannot be deleted', 409);
  await rm(path.join(UPLOAD_DIR, path.basename(resume.fileName)));
  await resume.deleteOne();
  if (String(req.user.primaryResume) === String(resume._id)) {
    const next = await Resume.findOne({ user: req.user._id }).sort('-createdAt');
    await User.updateOne({ _id: req.user._id }, { primaryResume: next?._id || undefined });
  }
  res.json({ success: true });
});

// Owner, or a recruiter who has an active application using this resume on one of their jobs.
export const downloadResume = asyncHandler(async (req, res) => {
  const resume = await Resume.findById(req.params.id);
  if (!resume) throw new AppError('Resume not found', 404);
  const own = String(resume.user) === String(req.user._id);
  let allowed = own || req.user.role === 'admin';
  if (!allowed && req.user.role === 'recruiter') {
    const apps = await Application.find({ resume: resume._id, status: 'active' }).populate('job', 'recruiter');
    allowed = apps.some((a) => String(a.job?.recruiter) === String(req.user._id));
  }
  if (!allowed) throw new AppError('You do not have access to this resume', 403);
  const file = path.join(UPLOAD_DIR, path.basename(resume.fileName));
  if (!fs.existsSync(file)) throw new AppError('File is no longer available', 404);
  res.download(file, resume.originalName || 'resume');
});
