import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { io as connect } from 'socket.io-client';
import { callAccess } from '../services/callAccess.js';
import { attachCallServer } from '../services/callServer.js';
import { normalizePipeline, allowedStages, stageAllowed } from '../services/pipeline.js';

const T0 = new Date('2030-01-01T10:00:00Z');
const iv = { candidate: 'c1', interviewer: 'r1', status: 'scheduled', scheduledAt: T0, durationMinutes: 45 };
const at = (min) => new Date(T0.getTime() + min * 60000);

test('call window: opens 15 min before, closes 60 min after the end', () => {
  assert.equal(callAccess(iv, 'c1', at(-16)).ok, false);
  assert.equal(callAccess(iv, 'c1', at(-14)).ok, true);
  assert.equal(callAccess(iv, 'r1', at(30)).role, 'interviewer');
  assert.equal(callAccess(iv, 'c1', at(45 + 59)).ok, true);
  assert.equal(callAccess(iv, 'c1', at(45 + 61)).ok, false);
});

test('call access: strangers, cancelled and completed interviews are refused', () => {
  assert.equal(callAccess(iv, 'someone-else', at(0)).error, 'Interview not found');
  assert.equal(callAccess({ ...iv, status: 'cancelled' }, 'c1', at(0)).ok, false);
  assert.equal(callAccess({ ...iv, status: 'completed' }, 'c1', at(0)).ok, false);
  assert.equal(callAccess(null, 'c1', at(0)).ok, false);
});

test('pipeline: normalised, ordered, older jobs get every round', () => {
  assert.deepEqual(normalizePipeline(['hr', 'aptitude', 'bogus', 'hr']), ['aptitude', 'hr']);
  assert.deepEqual(normalizePipeline(undefined), ['screening', 'aptitude', 'technical', 'hr']);
  assert.deepEqual(allowedStages({ pipeline: ['technical'] }), ['applied', 'technical', 'selected', 'rejected']);
  assert.equal(stageAllowed({ pipeline: [] }, 'hr'), false);
  assert.equal(stageAllowed({ pipeline: [] }, 'rejected'), true);
});

test('signalling: auth, 1-to-1 rooms, relay, chat, peer-left', async () => {
  const users = { tc: { _id: 'c1', name: 'Cand' }, tr: { _id: 'r1', name: 'Rec' }, tx: { _id: 'x9', name: 'Intruder' }, tr2: { _id: 'r1', name: 'Rec' } };
  const server = http.createServer();
  const io = attachCallServer(server, {
    origin: '*', authenticate: async (t) => users[t] || null,
    loadInterview: async (id) => (id === 'iv1' ? { ...iv, scheduledAt: new Date(), title: 'Dev' } : null),
  });
  await new Promise((r) => server.listen(0, r));
  const url = `http://127.0.0.1:${server.address().port}`;
  const open = (token) => new Promise((res, rej) => { const s = connect(url, { auth: { token }, transports: ['websocket'], reconnection: false }); s.on('connect', () => res(s)); s.on('connect_error', rej); });
  const join = (s, id = 'iv1') => new Promise((r) => s.emit('join', { interviewId: id }, r));
  const once = (s, ev) => new Promise((r) => s.once(ev, r));

  await assert.rejects(open('bad-token'));
  const rec = await open('tr'); const cand = await open('tc'); const intruder = await open('tx');
  assert.equal((await join(intruder)).ok, false);                 // not part of the interview
  assert.equal((await join(rec, 'nope')).ok, false);              // unknown interview
  assert.equal((await join(rec)).ok, true);
  const joined = once(rec, 'peer-joined');
  assert.equal((await join(cand)).ok, true);
  assert.equal((await joined).name, 'Cand');

  const got = once(cand, 'signal');
  rec.emit('signal', { type: 'offer', sdp: 'x' });
  assert.deepEqual(await got, { type: 'offer', sdp: 'x' });
  const chat = once(rec, 'chat');
  cand.emit('chat', '  hello  ');
  assert.equal((await chat).text, 'hello');

  const left = once(rec, 'peer-left');
  cand.disconnect();
  await left;

  const rec2 = await open('tr2');                                  // same person, second tab replaces the first
  const kicked = once(rec, 'disconnect');
  assert.equal((await join(rec2)).ok, true);
  await kicked;
  [rec, rec2, intruder].forEach((s) => s.disconnect());
  await io.close();
});
