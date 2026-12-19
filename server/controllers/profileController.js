import User from '../models/User.js';
import { asyncHandler } from '../utils/AppError.js';
import { profileCompleteness } from '../services/resume/matcher.js';

export const getProfile = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user.toSafeJSON(), completeness: Math.round(profileCompleteness(req.user) * 100) });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const data = { ...req.body };
  if (req.user.role !== 'recruiter') delete data.company;
  if (data.skills) data.skills = [...new Set(data.skills.map((s) => s.trim()).filter(Boolean))];
  const user = await User.findByIdAndUpdate(req.user._id, { $set: data }, { new: true, runValidators: true });
  res.json({ success: true, user: user.toSafeJSON(), completeness: Math.round(profileCompleteness(user) * 100) });
});
