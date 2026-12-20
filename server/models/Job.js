import mongoose from 'mongoose';

const jobSchema = new mongoose.Schema({
  recruiter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  companyName: { type: String, required: true, trim: true },
  description: { type: String, required: true, maxlength: 8000 },
  responsibilities: [String],
  requiredSkills: { type: [String], default: [] },
  preferredSkills: { type: [String], default: [] },
  location: { type: String, required: true, trim: true },
  workMode: { type: String, enum: ['onsite', 'remote', 'hybrid'], default: 'onsite' },
  employmentType: { type: String, enum: ['full-time', 'part-time', 'contract', 'internship'], default: 'full-time' },
  minExperience: { type: Number, default: 0, min: 0 },
  maxExperience: { type: Number, default: 0, min: 0 },
  salaryMin: { type: Number, min: 0 },
  salaryMax: { type: Number, min: 0 },
  openings: { type: Number, default: 1, min: 1 },
  // fee in INR rupees; 0 = free application
  applicationFee: { type: Number, default: 0, min: 0, max: 100000 },
  // rounds the recruiter switched on for this job (applied/selected/rejected always exist)
  pipeline: { type: [{ type: String, enum: ['screening', 'aptitude', 'technical', 'hr'] }], default: () => ['screening', 'aptitude', 'technical', 'hr'] },
  // last cutoff (out of 100) the recruiter applied for each round; used as the default in the Hiring process page
  cutoffs: { resume: Number, aptitude: Number, technical: Number, hr: Number },
  status: { type: String, enum: ['draft', 'open', 'closed'], default: 'open', index: true },
  deadline: Date,
  rounds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Round' }],
  applicationsCount: { type: Number, default: 0 },
  closedAt: Date,
}, { timestamps: true });

jobSchema.index({ title: 'text', description: 'text', companyName: 'text', requiredSkills: 'text' });
jobSchema.index({ status: 1, createdAt: -1 });
jobSchema.index({ location: 1, minExperience: 1 });

export default mongoose.model('Job', jobSchema);
