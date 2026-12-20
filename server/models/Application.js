import mongoose from 'mongoose';
import { STAGES } from './Round.js';

const noteSchema = new mongoose.Schema({
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  text: { type: String, required: true, maxlength: 2000 },
}, { timestamps: { createdAt: true, updatedAt: false } });

const applicationSchema = new mongoose.Schema({
  job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true, index: true },
  candidate: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  resume: { type: mongoose.Schema.Types.ObjectId, ref: 'Resume', required: true },
  coverNote: { type: String, maxlength: 2000 },

  // pending_payment applications are hidden from recruiters until paid
  status: { type: String, enum: ['pending_payment', 'active', 'withdrawn'], default: 'active', index: true },
  stage: { type: String, enum: STAGES, default: 'applied', index: true },
  stageHistory: [{ stage: String, at: { type: Date, default: Date.now }, by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, note: String }],

  match: {
    score: Number,
    breakdown: mongoose.Schema.Types.Mixed,
    matchedSkills: [String],
    missingSkills: [String],
    strengths: [String],
    weaknesses: [String],
    computedAt: Date,
  },
  technicalMarks: { type: Number, min: 0, max: 100 }, // from interview feedback, out of 100
  hrMarks: { type: Number, min: 0, max: 100 },
  aptitudeScore: Number,
  aptitudePassed: Boolean,
  rating: { type: Number, min: 1, max: 5 },
  notes: [noteSchema],
  payment: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
  decidedAt: Date,
}, { timestamps: true });

applicationSchema.index({ job: 1, candidate: 1 }, { unique: true });
applicationSchema.index({ job: 1, stage: 1 });

export default mongoose.model('Application', applicationSchema);
