import mongoose from 'mongoose';

const interviewSchema = new mongoose.Schema({
  application: { type: mongoose.Schema.Types.ObjectId, ref: 'Application', required: true, index: true },
  job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
  candidate: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  interviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  round: { type: String, enum: ['technical', 'hr'], required: true },
  scheduledAt: { type: Date, required: true, index: true },
  durationMinutes: { type: Number, default: 45 },
  // 'video' = online meeting through an external link; 'phone' is kept only so older records still load
  mode: { type: String, enum: ['video', 'phone', 'onsite'], default: 'video' },
  meetingLink: String,
  location: String,
  status: { type: String, enum: ['scheduled', 'completed', 'cancelled'], default: 'scheduled' },
  feedback: {
    marks: { type: Number, min: 0, max: 100 },
    rating: { type: Number, min: 1, max: 5 },
    recommendation: { type: String, enum: ['strong_yes', 'yes', 'no', 'strong_no'] },
    comments: { type: String, maxlength: 3000 },
    submittedAt: Date,
  },
}, { timestamps: true });

export default mongoose.model('Interview', interviewSchema);
