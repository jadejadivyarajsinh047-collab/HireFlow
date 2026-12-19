import test from 'node:test';
import assert from 'node:assert/strict';
import { pickQuestions, scoreAttempt, shuffle } from '../services/scoring.js';

const qs = [
  { _id: 'a', section: 'quantitative', correctIndex: 1 },
  { _id: 'b', section: 'quantitative', correctIndex: 0 },
  { _id: 'c', section: 'logical', correctIndex: 2 },
  { _id: 'd', section: 'verbal', correctIndex: 3 },
];

test('scores correct, wrong and skipped answers', () => {
  const r = scoreAttempt({ questions: qs, answers: [{ question: 'a', selected: 1 }, { question: 'b', selected: 2 }, { question: 'c', selected: null }], marksPerQuestion: 2, negativeMarking: 0.5, cutoffPercent: 40 });
  assert.equal(r.correct, 1); assert.equal(r.wrong, 1); assert.equal(r.unanswered, 2);
  assert.equal(r.score, 1.5); assert.equal(r.maxScore, 8); assert.equal(r.percent, 18.75); assert.equal(r.passed, false);
  assert.deepEqual(r.sections.quantitative, { correct: 1, wrong: 1, unanswered: 0, score: 1.5, max: 4 });
});
test('score never goes below zero and pass uses cutoff', () => {
  const bad = scoreAttempt({ questions: qs, answers: qs.map((q) => ({ question: q._id, selected: 9 })), negativeMarking: 1 });
  assert.equal(bad.score, 0); assert.equal(bad.percent, 0);
  const good = scoreAttempt({ questions: qs, answers: qs.map((q) => ({ question: q._id, selected: q.correctIndex })), cutoffPercent: 100 });
  assert.equal(good.percent, 100); assert.equal(good.passed, true);
});
test('empty paper does not divide by zero', () => {
  assert.equal(scoreAttempt({ questions: [], answers: [] }).percent, 0);
});
test('pickQuestions respects per-section counts and fails on shortage', () => {
  const ids = pickQuestions(qs, [{ section: 'quantitative', count: 2 }, { section: 'verbal', count: 1 }]);
  assert.equal(ids.length, 3); assert.deepEqual(new Set(ids.slice(0, 2)), new Set(['a', 'b'])); assert.equal(ids[2], 'd');
  assert.throws(() => pickQuestions(qs, [{ section: 'logical', count: 2 }]), /only 1 exist/);
});
test('shuffle keeps all items', () => {
  assert.deepEqual([...shuffle([1, 2, 3, 4, 5])].sort(), [1, 2, 3, 4, 5]);
});
