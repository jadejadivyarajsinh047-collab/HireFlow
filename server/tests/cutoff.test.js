import test from 'node:test';
import assert from 'node:assert/strict';
import { planCutoff, targetAfter, roundEnabled, scoreOf } from '../services/cutoff.js';

const app = (id, stage, extra = {}) => ({ id, stage, match: { score: 70 }, ...extra });
const full = { pipeline: ['screening', 'aptitude', 'technical', 'hr'] };

test('target stage follows the rounds the job uses', () => {
  assert.equal(targetAfter(full, 'resume'), 'aptitude');
  assert.equal(targetAfter({ pipeline: ['technical', 'hr'] }, 'resume'), 'technical');
  assert.equal(targetAfter({ pipeline: ['aptitude', 'hr'] }, 'aptitude'), 'hr');
  assert.equal(targetAfter(full, 'hr'), 'selected');
  assert.equal(targetAfter({ pipeline: ['aptitude'] }, 'aptitude'), 'selected');
  assert.equal(targetAfter({ pipeline: [] }, 'resume'), 'selected');
  assert.equal(targetAfter({}, 'resume'), 'aptitude'); // older jobs without a pipeline
});

test('aptitude cutoff: >= passes, below fails, no score = pending, other stages ignored', () => {
  const apps = [
    app(1, 'aptitude', { aptitudeScore: 80 }), app(2, 'aptitude', { aptitudeScore: 60 }), app(3, 'aptitude', { aptitudeScore: 59.9 }),
    app(4, 'aptitude'), app(5, 'technical', { aptitudeScore: 90 }), app(6, 'rejected', { aptitudeScore: 10 }),
  ];
  const p = planCutoff(full, 'aptitude', 60, apps);
  assert.deepEqual(p.pass.map((a) => a.id), [1, 2]);
  assert.deepEqual(p.fail.map((a) => a.id), [3]);
  assert.deepEqual(p.pending.map((a) => a.id), [4]);
  assert.equal(p.target, 'technical');
});

test('resume cutoff judges applied and screening candidates by match score', () => {
  const apps = [app(1, 'applied', { match: { score: 85 } }), app(2, 'screening', { match: { score: 40 } }), app(3, 'applied', { match: {} }), app(4, 'aptitude')];
  const p = planCutoff(full, 'resume', 60, apps);
  assert.deepEqual([p.pass.map((a) => a.id), p.fail.map((a) => a.id), p.pending.map((a) => a.id)], [[1], [2], [3]]);
});

test('hr cutoff selects, marks come from the right field', () => {
  const apps = [app(1, 'hr', { hrMarks: 75, technicalMarks: 10 }), app(2, 'hr', { hrMarks: 30 })];
  const p = planCutoff(full, 'hr', 50, apps);
  assert.equal(p.target, 'selected');
  assert.deepEqual([p.pass.length, p.fail.length], [1, 1]);
  assert.equal(scoreOf('technical', apps[0]), 10);
});

test('cutoff of 0 passes everyone with a score; rounds switched off are refused', () => {
  assert.equal(planCutoff(full, 'aptitude', 0, [app(1, 'aptitude', { aptitudeScore: 0 })]).pass.length, 1);
  assert.equal(roundEnabled({ pipeline: ['hr'] }, 'aptitude'), false);
  assert.equal(roundEnabled({ pipeline: [] }, 'resume'), true);
});
