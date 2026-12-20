import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { feeToPaise, splitAmount, verifyCheckoutSignature, verifyWebhookSignature, makeReceiptNumber } from '../services/payments.js';
import { overlaps } from '../controllers/interviewController.js';
import { fillDays } from '../controllers/analyticsController.js';

test('fee converts to paise without float drift', () => {
  assert.equal(feeToPaise(499), 49900);
  assert.equal(feeToPaise(19.99), 1999);
});

test('commission split adds back to the total', () => {
  const { commission, recruiterEarning } = splitAmount(49900, 10);
  assert.equal(commission, 4990);
  assert.equal(commission + recruiterEarning, 49900);
  const odd = splitAmount(333, 10);
  assert.equal(odd.commission + odd.recruiterEarning, 333);
});

test('checkout signature: valid passes, tampered fails', () => {
  const sig = crypto.createHmac('sha256', 'secret').update('order_1|pay_1').digest('hex');
  assert.equal(verifyCheckoutSignature('order_1', 'pay_1', sig, 'secret'), true);
  assert.equal(verifyCheckoutSignature('order_1', 'pay_2', sig, 'secret'), false);
  assert.equal(verifyCheckoutSignature('order_1', 'pay_1', sig, 'other'), false);
  assert.equal(verifyCheckoutSignature('order_1', 'pay_1', 'short', 'secret'), false);
  assert.equal(verifyCheckoutSignature('order_1', 'pay_1', undefined, 'secret'), false);
});

test('webhook signature uses the raw body', () => {
  const body = Buffer.from('{"event":"payment.captured"}');
  const sig = crypto.createHmac('sha256', 'wh').update(body).digest('hex');
  assert.equal(verifyWebhookSignature(body, sig, 'wh'), true);
  assert.equal(verifyWebhookSignature(Buffer.from('{"event":"x"}'), sig, 'wh'), false);
  assert.equal(verifyWebhookSignature(body, sig, ''), false);
});

test('receipt numbers look right and differ', () => {
  const a = makeReceiptNumber(new Date('2026-12-19T00:00:00Z'));
  assert.match(a, /^HF-20261219-[0-9A-F]{6}$/);
  assert.notEqual(a, makeReceiptNumber(new Date('2026-12-19T00:00:00Z')));
});

test('interview overlap: partial overlap conflicts, back-to-back does not', () => {
  const t = '2030-01-01T10:00:00Z';
  assert.equal(overlaps(t, 60, '2030-01-01T10:30:00Z', 60), true);
  assert.equal(overlaps(t, 60, '2030-01-01T11:00:00Z', 30), false);
  assert.equal(overlaps(t, 60, '2030-01-01T09:00:00Z', 60), false);
  assert.equal(overlaps(t, 60, '2030-01-01T09:30:00Z', 60), true);
});

test('fillDays returns n continuous days with zeros', () => {
  const today = new Date().toISOString().slice(0, 10);
  const out = fillDays([{ _id: today, n: 3 }], 7);
  assert.equal(out.length, 7);
  assert.equal(out[6].n, 3);
  assert.equal(out[0].n, 0);
});

import { toCsv } from '../services/csv.js';
import { buildIcs } from '../services/ics.js';

test('csv quotes commas/quotes and neutralises formula injection', () => {
  const out = toCsv(['a', 'b'], [['x,y', 'say "hi"'], ['=cmd()', '+1'], [null, 5]]);
  assert.equal(out, 'a,b\r\n"x,y","say ""hi"""\r\n\'=cmd(),\'+1\r\n,5');
});

test('ics invite has correct start/end and escapes text', () => {
  const ics = buildIcs({ id: 'abc', title: 'Tech; round, 1', description: 'line1\nline2', start: '2030-01-01T10:00:00Z', minutes: 45, location: 'Room 1' });
  assert.match(ics, /DTSTART:20300101T100000Z/);
  assert.match(ics, /DTEND:20300101T104500Z/);
  assert.match(ics, /SUMMARY:Tech\\; round\\, 1/);
  assert.match(ics, /DESCRIPTION:line1\\nline2/);
  assert.ok(ics.startsWith('BEGIN:VCALENDAR') && ics.endsWith('END:VCALENDAR'));
});
