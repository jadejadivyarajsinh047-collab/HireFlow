import mongoose from 'mongoose';

export const SECTIONS = ['quantitative', 'logical', 'verbal'];

const testSchema = new mongoose.Schema({
  job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true, index: true },
  recruiter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true },
  durationMinutes: { type: Number, required: true, min: 1, max: 180 },
  // how many random questions to pick from the bank per section
  sectionConfig: [{
    section: { type: String, enum: SECTIONS, required: true },
    count: { type: Number, required: true, min: 1 },
  }],
  marksPerQuestion: { type: Number, default: 1, min: 0.25 },
  negativeMarking: { type: Number, default: 0, min: 0 }, // marks deducted per wrong answer
  cutoffPercent: { type: Number, default: 40, min: 0, max: 100 },
  maxTabSwitches: { type: Number, default: 3, min: 0 },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

export default mongoose.model('Test', testSchema);
