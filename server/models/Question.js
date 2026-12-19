import mongoose from 'mongoose';
import { SECTIONS } from './Test.js';

const questionSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  section: { type: String, enum: SECTIONS, required: true, index: true },
  text: { type: String, required: true, maxlength: 1500 },
  options: {
    type: [String],
    validate: [(v) => v.length >= 2 && v.length <= 6, 'Provide 2 to 6 options'],
  },
  correctIndex: { type: Number, required: true, min: 0 },
  explanation: String,
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
}, { timestamps: true });

questionSchema.pre('validate', function (next) {
  if (this.options && this.correctIndex >= this.options.length) {
    this.invalidate('correctIndex', 'correctIndex must point to an existing option');
  }
  next();
});

export default mongoose.model('Question', questionSchema);
