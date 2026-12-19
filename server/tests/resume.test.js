import test from 'node:test';
import assert from 'node:assert/strict';
import { parseResumeText, extractPhone, estimateExperienceYears } from '../services/resume/resumeParser.js';
import { extractSkills, normalizeSkill } from '../services/resume/skills.js';
import { scoreMatch, WEIGHTS } from '../services/resume/matcher.js';

const SAMPLE = `Rahul Sharma
rahul.sharma@example.com | +91 98765 43210
Full Stack Developer with 3 years of experience

Skills: JavaScript, React.js, Node.js, Express, MongoDB, Docker, Git, REST APIs, C++, C#

Experience
Software Engineer, Acme Pvt Ltd   Jan 2021 - Mar 2024
Intern, Beta Labs   Jun 2020 - Dec 2020

Education
B.Tech in Computer Science, ABC Institute of Technology, 2020`;

test('phone with country code and spaces', () => {
  assert.equal(extractPhone('call +91 98765 43210 now'), '+91 98765 43210');
  assert.equal(extractPhone('9876543210'), '9876543210');
  assert.equal(extractPhone('Jan 2021 - Mar 2024'), undefined);
});
test('skills are canonicalised', () => {
  const s = extractSkills(SAMPLE);
  for (const k of ['javascript', 'react', 'node.js', 'express', 'mongodb', 'docker', 'git', 'rest', 'c++', 'c#']) assert.ok(s.includes(k), k);
  assert.ok(!s.includes('java'), 'java must not match inside javascript');
  assert.equal(normalizeSkill('NodeJS'), 'node.js');
});
test('full parse', () => {
  const p = parseResumeText(SAMPLE, new Date('2026-01-01'));
  assert.equal(p.name, 'Rahul Sharma');
  assert.equal(p.email, 'rahul.sharma@example.com');
  assert.equal(p.education[0].degree, 'B.Tech');
  assert.equal(p.experienceYears, 3);
});
test('date ranges merge without double counting', () => {
  const y = estimateExperienceYears('A 2018 - 2020\nB 2019 - 2021', new Date('2026-01-01'));
  assert.ok(y > 3.5 && y < 4.5, String(y));
});
test('match scoring uses the spec weights', () => {
  assert.equal(Object.values(WEIGHTS).reduce((a, b) => a + b), 100);
  const job = { requiredSkills: ['JavaScript', 'React', 'Node'], preferredSkills: ['Docker', 'AWS'], minExperience: 2 };
  const full = scoreMatch(job, { skills: ['javascript', 'react', 'node.js', 'docker', 'aws'], experienceYears: 3, education: [{ degree: 'B.Tech' }], completeness: 1 });
  assert.equal(full.score, 100);
  const part = scoreMatch(job, { skills: ['javascript'], experienceYears: 1, education: [], completeness: 0 });
  assert.equal(part.score, Math.round(50 / 3 + 10));
  assert.deepEqual(part.missingSkills, ['react', 'node.js']);
  const none = scoreMatch({ requiredSkills: [], preferredSkills: [], minExperience: 0 }, { skills: [] });
  assert.ok(none.score >= 0 && none.score <= 100);
});
