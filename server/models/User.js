import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const educationSchema = new mongoose.Schema({
  institution: { type: String, required: true, trim: true },
  degree: { type: String, required: true, trim: true },
  field: { type: String, trim: true },
  startYear: Number,
  endYear: Number,
  grade: String,
}, { _id: true });

const experienceSchema = new mongoose.Schema({
  company: { type: String, required: true, trim: true },
  title: { type: String, required: true, trim: true },
  location: String,
  startDate: Date,
  endDate: Date,
  current: { type: Boolean, default: false },
  description: String,
}, { _id: true });

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 8, select: false },
  role: { type: String, enum: ['candidate', 'recruiter', 'admin'], default: 'candidate', index: true },
  isEmailVerified: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true, index: true },

  emailVerifyToken: { type: String, select: false },
  emailVerifyExpires: { type: Date, select: false },
  resetPasswordToken: { type: String, select: false },
  resetPasswordExpires: { type: Date, select: false },
  refreshTokens: { type: [{ tokenHash: String, expiresAt: Date }], select: false, default: [] },

  phone: String,
  headline: { type: String, maxlength: 140 },
  location: String,
  bio: { type: String, maxlength: 1200 },
  skills: { type: [String], default: [] },
  education: [educationSchema],
  experience: [experienceSchema],
  totalExperienceYears: { type: Number, default: 0, min: 0 },
  primaryResume: { type: mongoose.Schema.Types.ObjectId, ref: 'Resume' },
  savedJobs: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Job' }],

  // recruiter
  company: { name: String, website: String, size: String, about: String },
  lastLoginAt: Date,
}, { timestamps: true });

userSchema.index({ name: 'text', email: 'text' });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

userSchema.methods.toSafeJSON = function () {
  const o = this.toObject();
  delete o.password; delete o.refreshTokens; delete o.emailVerifyToken;
  delete o.emailVerifyExpires; delete o.resetPasswordToken; delete o.resetPasswordExpires;
  delete o.__v;
  return o;
};

export default mongoose.model('User', userSchema);
