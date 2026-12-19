import crypto from 'crypto';
import Razorpay from 'razorpay';
import { env } from '../config/env.js';

// ---- pure helpers (unit-tested) -------------------------------------------------------------
export const feeToPaise = (rupees) => Math.round(Number(rupees) * 100);

export function splitAmount(amountPaise, commissionPercent) {
  const commission = Math.round((amountPaise * commissionPercent) / 100);
  return { commission, recruiterEarning: amountPaise - commission };
}

const safeEqualHex = (a, b) => {
  const x = Buffer.from(String(a || ''), 'utf8');
  const y = Buffer.from(String(b || ''), 'utf8');
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

// Checkout signature: HMAC_SHA256(order_id + "|" + payment_id, key_secret)
export function verifyCheckoutSignature(orderId, paymentId, signature, secret) {
  if (!orderId || !paymentId || !signature || !secret) return false;
  const expected = crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
  return safeEqualHex(expected, signature);
}

// Webhook signature: HMAC_SHA256(raw_body, webhook_secret)
export function verifyWebhookSignature(rawBody, signature, secret) {
  if (!rawBody || !signature || !secret) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  return safeEqualHex(expected, signature);
}

export const makeReceiptNumber = (date = new Date()) =>
  `HF-${date.toISOString().slice(0, 10).replace(/-/g, '')}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

// ---- gateway --------------------------------------------------------------------------------
const keysLookReal = (id, secret) => /^rzp_(test|live)_/.test(id || '') && !!secret && !/^x+$/i.test(secret);
export const gatewayConfigured = keysLookReal(env.razorpay.keyId, env.razorpay.keySecret);
// Demo mode: no real keys AND not production. Lets you test the whole flow without a Razorpay account.
export const demoMode = !gatewayConfigured && env.nodeEnv !== 'production';

let client = null;
export function razorpay() {
  if (!gatewayConfigured) return null;
  client = client || new Razorpay({ key_id: env.razorpay.keyId, key_secret: env.razorpay.keySecret });
  return client;
}
