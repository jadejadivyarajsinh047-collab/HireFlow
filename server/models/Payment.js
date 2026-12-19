import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema({
  candidate: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true, index: true },
  recruiter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  application: { type: mongoose.Schema.Types.ObjectId, ref: 'Application', required: true },

  amount: { type: Number, required: true },           // paise, computed server-side
  currency: { type: String, default: 'INR' },
  commission: { type: Number, default: 0 },           // paise
  recruiterEarning: { type: Number, default: 0 },     // paise
  receiptNumber: { type: String, unique: true, sparse: true },

  razorpayOrderId: { type: String, required: true, unique: true },
  razorpayPaymentId: { type: String, index: true, sparse: true },
  razorpaySignature: String,

  status: { type: String, enum: ['pending', 'paid', 'failed', 'refunded'], default: 'pending', index: true },
  failureReason: String,
  paidAt: Date,
  refund: {
    razorpayRefundId: String,
    amount: Number,
    reason: String,
    refundedAt: Date,
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
}, { timestamps: true });

// at most one paid payment per application (duplicate-payment guard)
paymentSchema.index({ application: 1, status: 1 }, { unique: true, partialFilterExpression: { status: 'paid' } });

export default mongoose.model('Payment', paymentSchema);
