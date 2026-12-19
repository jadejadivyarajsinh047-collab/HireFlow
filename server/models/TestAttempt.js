import mongoose from 'mongoose';

const attemptSchema = new mongoose.Schema({
  test: { type: mongoose.Schema.Types.ObjectId, ref: 'Test', required: true },
  application: { type: mongoose.Schema.Types.ObjectId, ref: 'Application', required: true },
  candidate: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  // Snapshot of selected questions (order fixed at start so resume gives the same paper)
  questions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Question' }],
  answers: [{ question: { type: mongoose.Schema.Types.ObjectId, ref: 'Question' }, selected: Number, savedAt: Date }],
  startedAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true }, // server-controlled deadline
  submittedAt: Date,
  status: { type: String, enum: ['in_progress', 'submitted', 'auto_submitted'], default: 'in_progress' },
  tabSwitches: { type: Number, default: 0 },
  result: {
    score: Number,
    maxScore: Number,
    percent: Number,
    correct: Number,
    wrong: Number,
    unanswered: Number,
    passed: Boolean,
    sections: mongoose.Schema.Types.Mixed,
  },
}, { timestamps: true });

// one-attempt restriction enforced at DB level
attemptSchema.index({ test: 1, application: 1 }, { unique: true });

export default mongoose.model('TestAttempt', attemptSchema);
