import mongoose from 'mongoose';

const resumeSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  originalName: String,
  fileName: { type: String, required: true },
  mimeType: String,
  size: Number,
  contentHash: { type: String, index: true }, // sha256 of normalized text, for duplicate detection
  rawText: { type: String, select: false },
  parsed: {
    name: String,
    email: String,
    phone: String,
    skills: [String],
    education: [{ degree: String, institution: String, year: String }],
    experienceYears: Number,
    experienceEntries: [{ title: String, company: String, period: String }],
    wordCount: Number,
  },
  parseStatus: { type: String, enum: ['parsed', 'failed'], default: 'parsed' },
  parseError: String,
}, { timestamps: true });

export default mongoose.model('Resume', resumeSchema);
