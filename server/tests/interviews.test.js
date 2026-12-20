import test from 'node:test';
import assert from 'node:assert/strict';
import { scheduleSchema, rescheduleSchema } from '../validators/interviews.js';

const base = { round: 'technical', scheduledAt: new Date(Date.now() + 864e5).toISOString() };
const parse = (o) => scheduleSchema.safeParse({ ...base, ...o });

test('online interview needs an https meeting link', () => {
  assert.equal(parse({}).success, false);
  assert.equal(parse({ meetingLink: '   ' }).success, false);
  assert.equal(parse({ meetingLink: 'https://meet.google.com/abc-defg-hij' }).success, true);
});

test('unsafe or malformed links are rejected', () => {
  for (const link of ['javascript:alert(1)', 'http://zoom.us/j/1', 'not a link']) assert.equal(parse({ meetingLink: link }).success, false, link);
});

test('on-site interview needs a location, not a link', () => {
  assert.equal(parse({ mode: 'onsite' }).success, false);
  assert.equal(parse({ mode: 'onsite', location: 'Pune office' }).success, true);
});

test('phone mode is no longer accepted', () => {
  assert.equal(parse({ mode: 'phone', meetingLink: 'https://zoom.us/j/1' }).success, false);
});

test('reschedule may omit the link', () => {
  assert.equal(rescheduleSchema.safeParse({ scheduledAt: base.scheduledAt }).success, true);
  assert.equal(rescheduleSchema.safeParse({ scheduledAt: base.scheduledAt, meetingLink: 'ftp://x' }).success, false);
});
