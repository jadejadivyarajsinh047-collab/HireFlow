import mongoose from 'mongoose';

// Pipeline stage keys used across Application.stage
export const STAGES = ['applied', 'screening', 'aptitude', 'technical', 'hr', 'selected', 'rejected'];

const roundSchema = new mongoose.Schema({
  job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true, index: true },
  name: { type: String, required: true, trim: true },
  type: { type: String, enum: ['screening', 'aptitude', 'technical', 'hr'], required: true },
  order: { type: Number, required: true },
  test: { type: mongoose.Schema.Types.ObjectId, ref: 'Test' },
  description: String,
}, { timestamps: true });

roundSchema.index({ job: 1, order: 1 }, { unique: true });

export default mongoose.model('Round', roundSchema);
