import PDFDocument from 'pdfkit';
import Application from '../models/Application.js';
import Payment from '../models/Payment.js';
import Job from '../models/Job.js';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { logActivity, notify } from '../services/activity.js';
import { finalizeApplication } from './applicationController.js';
import {
  feeToPaise, splitAmount, makeReceiptNumber, verifyCheckoutSignature, verifyWebhookSignature, razorpay, demoMode, gatewayConfigured,
} from '../services/payments.js';

const rupees = (paise) => `INR ${(paise / 100).toFixed(2)}`;

// Idempotent: safe to call from checkout verification AND the webhook. Only the caller that wins the
// pending -> paid transition activates the application.
async function markPaid(payment, razorpayPaymentId, signature) {
  const { commission, recruiterEarning } = splitAmount(payment.amount, env.commissionPercent);
  const won = await Payment.findOneAndUpdate(
    { _id: payment._id, status: { $in: ['pending', 'failed'] } },
    { $set: { status: 'paid', razorpayPaymentId, razorpaySignature: signature, paidAt: new Date(), commission, recruiterEarning, receiptNumber: makeReceiptNumber() }, $unset: { failureReason: '' } },
    { new: true },
  );
  if (!won) return Payment.findById(payment._id); // already paid by the other path
  const app = await Application.findById(won.application);
  const job = await Job.findById(won.job);
  const candidate = await User.findById(won.candidate).select('name email');
  if (app && job && app.status === 'pending_payment') {
    app.status = 'active';
    app.payment = won._id;
    await app.save();
    await finalizeApplication(app, job, candidate);
  }
  await notify(candidate._id, { type: 'payment', title: 'Payment received', message: `${rupees(won.amount)} for ${job?.title}. Receipt ${won.receiptNumber}`, link: '/candidate/payments' }, { email: true });
  await notify(won.recruiter, { type: 'payment', title: 'Application fee received', message: `You earned ${rupees(won.recruiterEarning)} from ${candidate.name}'s application`, link: '/recruiter/earnings' });
  return won;
}

export const createOrder = asyncHandler(async (req, res) => {
  const app = await Application.findOne({ _id: req.params.id, candidate: req.user._id }).populate('job');
  if (!app) throw new AppError('Application not found', 404);
  if (app.status !== 'pending_payment') throw new AppError('This application does not need a payment', 409);
  const job = app.job;
  if (!job || job.status !== 'open') throw new AppError('This job is no longer accepting applications', 400);
  if (!(job.applicationFee > 0)) throw new AppError('This job has no application fee', 400);
  if (!gatewayConfigured && !demoMode) throw new AppError('Payments are not available right now', 503);

  const amount = feeToPaise(job.applicationFee); // server-side only, never trusted from the client
  let payment = await Payment.findOne({ application: app._id, status: 'pending', amount });
  if (!payment) {
    let orderId;
    if (gatewayConfigured) {
      const order = await razorpay().orders.create({ amount, currency: 'INR', receipt: `app_${app._id}`.slice(0, 40), notes: { application: String(app._id), job: String(job._id) } });
      orderId = order.id;
    } else orderId = `order_demo_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    payment = await Payment.create({ candidate: req.user._id, job: job._id, recruiter: job.recruiter, application: app._id, amount, razorpayOrderId: orderId });
  }
  res.json({
    success: true, demo: !gatewayConfigured, orderId: payment.razorpayOrderId, amount, currency: 'INR',
    keyId: gatewayConfigured ? env.razorpay.keyId : undefined, jobTitle: job.title, companyName: job.companyName,
    prefill: { name: req.user.name, email: req.user.email, contact: req.user.phone },
  });
});

export const verifyPayment = asyncHandler(async (req, res) => {
  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature, demo } = req.body;
  const payment = await Payment.findOne({ razorpayOrderId: orderId, candidate: req.user._id });
  if (!payment) throw new AppError('Payment not found', 404);
  if (payment.status === 'paid') return res.json({ success: true, payment });

  if (gatewayConfigured) {
    if (!verifyCheckoutSignature(orderId, paymentId, signature, env.razorpay.keySecret)) {
      payment.status = 'failed'; payment.failureReason = 'Signature verification failed'; await payment.save();
      logActivity(req, 'payment.signature_failed', 'Payment', payment._id);
      throw new AppError('Payment could not be verified', 400);
    }
  } else if (!(demoMode && demo === true && orderId.startsWith('order_demo_'))) {
    throw new AppError('Payment could not be verified', 400);
  }
  const done = await markPaid(payment, paymentId || `pay_demo_${Date.now()}`, signature);
  logActivity(req, 'payment.paid', 'Payment', done._id, { amount: done.amount });
  res.json({ success: true, payment: done });
});

// Candidate closed the checkout or the bank declined.
export const reportFailure = asyncHandler(async (req, res) => {
  const payment = await Payment.findOne({ razorpayOrderId: req.body.razorpay_order_id, candidate: req.user._id });
  if (!payment) throw new AppError('Payment not found', 404);
  if (payment.status === 'pending') { payment.status = 'failed'; payment.failureReason = String(req.body.reason || 'Payment cancelled').slice(0, 200); await payment.save(); }
  res.json({ success: true });
});

// Mounted with express.raw() BEFORE express.json(); body is a Buffer.
export const webhook = async (req, res) => {
  const sig = req.headers['x-razorpay-signature'];
  if (!verifyWebhookSignature(req.body, sig, env.razorpay.webhookSecret)) return res.status(400).json({ success: false, message: 'Invalid signature' });
  try {
    const event = JSON.parse(req.body.toString('utf8'));
    const entity = event.payload?.payment?.entity;
    if (entity?.order_id) {
      const payment = await Payment.findOne({ razorpayOrderId: entity.order_id });
      if (payment && ['payment.captured', 'order.paid'].includes(event.event)) await markPaid(payment, entity.id, sig);
      else if (payment && event.event === 'payment.failed' && payment.status === 'pending') {
        payment.status = 'failed'; payment.failureReason = entity.error_description || 'Payment failed'; await payment.save();
      }
    }
    res.json({ success: true });
  } catch (e) { console.error('Webhook error:', e.message); res.status(200).json({ success: true }); }
};

const populateAll = (q) => q.populate('job', 'title companyName').populate('candidate', 'name email').populate('recruiter', 'name email company');

export const myPayments = asyncHandler(async (req, res) => {
  const payments = await populateAll(Payment.find({ candidate: req.user._id, status: { $ne: 'pending' } }).sort('-createdAt')).lean();
  res.json({ success: true, payments });
});

export const recruiterEarnings = asyncHandler(async (req, res) => {
  const filter = { recruiter: req.user._id, status: { $in: ['paid', 'refunded'] } };
  const payments = await populateAll(Payment.find(filter).sort('-createdAt').limit(200)).lean();
  const paid = payments.filter((p) => p.status === 'paid');
  res.json({
    success: true, payments,
    totals: {
      gross: paid.reduce((a, p) => a + p.amount, 0), commission: paid.reduce((a, p) => a + p.commission, 0),
      net: paid.reduce((a, p) => a + p.recruiterEarning, 0), count: paid.length, commissionPercent: env.commissionPercent,
    },
  });
});

export const adminPayments = asyncHandler(async (req, res) => {
  const filter = {};
  if (['pending', 'paid', 'failed', 'refunded'].includes(req.query.status)) filter.status = req.query.status;
  const [payments, totals] = await Promise.all([
    populateAll(Payment.find(filter).sort('-createdAt').limit(200)).lean(),
    Payment.aggregate([{ $match: { status: 'paid' } }, { $group: { _id: null, gross: { $sum: '$amount' }, commission: { $sum: '$commission' }, count: { $sum: 1 } } }]),
  ]);
  res.json({ success: true, payments, totals: totals[0] || { gross: 0, commission: 0, count: 0 }, demoMode: !gatewayConfigured });
});

export const refundPayment = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id);
  if (!payment) throw new AppError('Payment not found', 404);
  if (payment.status !== 'paid') throw new AppError('Only paid payments can be refunded', 409);
  let refundId = `rfnd_demo_${Date.now()}`;
  if (gatewayConfigured) {
    try { const r = await razorpay().payments.refund(payment.razorpayPaymentId, { amount: payment.amount, notes: { reason: req.body.reason } }); refundId = r.id; }
    catch (e) { throw new AppError(`Razorpay refused the refund: ${e?.error?.description || e.message}`, 502); }
  }
  payment.status = 'refunded';
  payment.refund = { razorpayRefundId: refundId, amount: payment.amount, reason: req.body.reason, refundedAt: new Date(), by: req.user._id };
  await payment.save();
  const app = await Application.findById(payment.application);
  if (app && app.status === 'active' && !['selected', 'rejected'].includes(app.stage)) {
    app.status = 'withdrawn'; await app.save();
    await Job.updateOne({ _id: app.job, applicationsCount: { $gt: 0 } }, { $inc: { applicationsCount: -1 } });
  }
  await notify(payment.candidate, { type: 'payment', title: 'Refund issued', message: `${rupees(payment.amount)} refunded. Reason: ${req.body.reason}`, link: '/candidate/payments' }, { email: true });
  logActivity(req, 'payment.refund', 'Payment', payment._id, { reason: req.body.reason });
  res.json({ success: true, payment });
});

export const receipt = asyncHandler(async (req, res) => {
  const p = await populateAll(Payment.findById(req.params.id));
  if (!p || p.status === 'pending') throw new AppError('Receipt not found', 404);
  const uid = String(req.user._id);
  const allowed = req.user.role === 'admin' || uid === String(p.candidate._id) || uid === String(p.recruiter._id);
  if (!allowed) throw new AppError('Receipt not found', 404);
  if (!p.receiptNumber) throw new AppError('No receipt for an unpaid payment', 409);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${p.receiptNumber}.pdf"`);
  const doc = new PDFDocument({ margin: 56 });
  doc.pipe(res);
  doc.fontSize(22).fillColor('#142B3B').text('HireFlow', { continued: false });
  doc.fontSize(10).fillColor('#7C898D').text('Application fee receipt').moveDown(1.5);
  doc.fontSize(11).fillColor('#202A30');
  const line = (k, v) => { doc.font('Helvetica-Bold').text(`${k}: `, { continued: true }).font('Helvetica').text(String(v)); };
  line('Receipt no.', p.receiptNumber);
  line('Date', new Date(p.paidAt).toLocaleString('en-IN'));
  line('Status', p.status === 'refunded' ? 'REFUNDED' : 'PAID');
  doc.moveDown();
  line('Paid by', `${p.candidate.name} (${p.candidate.email})`);
  line('Job', `${p.job.title} at ${p.job.companyName}`);
  line('Razorpay order', p.razorpayOrderId);
  line('Payment ID', p.razorpayPaymentId || '-');
  doc.moveDown();
  doc.font('Helvetica-Bold').fontSize(14).text(`Amount: ${rupees(p.amount)}`);
  if (p.status === 'refunded') doc.font('Helvetica').fontSize(11).fillColor('#C0392B').text(`Refunded on ${new Date(p.refund.refundedAt).toLocaleDateString('en-IN')}: ${p.refund.reason}`);
  if (!gatewayConfigured) doc.moveDown().font('Helvetica-Oblique').fontSize(9).fillColor('#7C898D').text('Demo payment. No real money was charged.');
  doc.end();
});
