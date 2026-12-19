import { normalizeSkill } from './skills.js';
import { DEGREE_LEVEL } from './resumeParser.js';

// Weights come from the product spec and are mirrored on the landing page.
export const WEIGHTS = { required: 50, preferred: 15, experience: 20, education: 10, completeness: 5 };

const uniq = (arr) => [...new Set((arr || []).map(normalizeSkill).filter(Boolean))];
const pct = (n, d) => (d === 0 ? 1 : n / d);

export function profileCompleteness(user = {}) {
  const checks = [
    !!user.headline, !!user.phone, !!user.location, !!(user.bio && user.bio.length > 30),
    (user.skills || []).length >= 3, (user.education || []).length > 0,
    (user.experience || []).length > 0 || Number(user.totalExperienceYears) > 0, !!user.primaryResume,
  ];
  return checks.filter(Boolean).length / checks.length;
}

/**
 * job: { requiredSkills, preferredSkills, minExperience, maxExperience }
 * candidate: { skills[], experienceYears, education:[{degree}], completeness (0..1) }
 */
export function scoreMatch(job, candidate) {
  const have = new Set(uniq(candidate.skills));
  const req = uniq(job.requiredSkills);
  const pref = uniq(job.preferredSkills);

  const reqHit = req.filter((s) => have.has(s));
  const prefHit = pref.filter((s) => have.has(s));
  const reqRatio = pct(reqHit.length, req.length);
  const prefRatio = pct(prefHit.length, pref.length);

  const min = Number(job.minExperience) || 0;
  const years = Number(candidate.experienceYears) || 0;
  const expRatio = min === 0 ? 1 : Math.min(1, years / min);

  const level = Math.max(0, ...(candidate.education || []).map((e) => DEGREE_LEVEL[e.degree] || 1));
  const eduRatio = level >= 2 ? 1 : level === 1 ? 0.6 : 0;
  const comp = Math.max(0, Math.min(1, candidate.completeness ?? 0));

  const breakdown = {
    required: Math.round(reqRatio * WEIGHTS.required * 10) / 10,
    preferred: Math.round(prefRatio * WEIGHTS.preferred * 10) / 10,
    experience: Math.round(expRatio * WEIGHTS.experience * 10) / 10,
    education: Math.round(eduRatio * WEIGHTS.education * 10) / 10,
    completeness: Math.round(comp * WEIGHTS.completeness * 10) / 10,
  };
  const score = Math.round(Object.values(breakdown).reduce((a, b) => a + b, 0));

  const strengths = []; const weaknesses = [];
  if (req.length && reqRatio === 1) strengths.push('Has every required skill');
  else if (reqHit.length) strengths.push(`Matches ${reqHit.length} of ${req.length} required skills`);
  if (prefHit.length) strengths.push(`Brings ${prefHit.length} preferred skill${prefHit.length > 1 ? 's' : ''}`);
  if (min > 0 && years >= min) strengths.push(`${years} years of experience meets the ${min}+ year requirement`);
  if (reqRatio < 1 && req.length) weaknesses.push(`Missing required: ${req.filter((s) => !have.has(s)).join(', ')}`);
  if (min > 0 && years < min) weaknesses.push(`${years} years of experience, ${min}+ wanted`);
  if (eduRatio === 0) weaknesses.push('No education found on the resume');
  if (comp < 0.5) weaknesses.push('Profile is less than half complete');

  return {
    score, breakdown,
    matchedSkills: [...reqHit, ...prefHit],
    missingSkills: req.filter((s) => !have.has(s)),
    strengths, weaknesses, computedAt: new Date(),
  };
}

export const matchLabel = (score) => (score >= 80 ? 'Strong match' : score >= 60 ? 'Good match' : score >= 40 ? 'Partial match' : 'Low match');
