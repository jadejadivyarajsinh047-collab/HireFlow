import { normalizePipeline } from './pipeline.js';

// A "round" here is the step a cutoff is applied to.
export const ROUNDS = ['resume', 'aptitude', 'technical', 'hr'];
export const ROUND_LABEL = { resume: 'resume score', aptitude: 'aptitude test', technical: 'technical interview', hr: 'HR interview' };

// Which application stages are judged by each cutoff.
const JUDGED_STAGES = { resume: ['applied', 'screening'], aptitude: ['aptitude'], technical: ['technical'], hr: ['hr'] };

export const scoreOf = (round, a) => ({ resume: a.match?.score, aptitude: a.aptitudeScore, technical: a.technicalMarks, hr: a.hrMarks })[round];

export const roundEnabled = (job, round) => round === 'resume' || normalizePipeline(job.pipeline).includes(round);

// Where candidates go when they pass: the next round this job actually uses, or "selected" after the last one.
export function targetAfter(job, round) {
  const order = ['screening', 'aptitude', 'technical', 'hr'];
  const used = normalizePipeline(job.pipeline);
  const from = order.indexOf(round === 'resume' ? 'screening' : round);
  return order.slice(from + 1).find((s) => used.includes(s)) || 'selected';
}

// score >= cutoff passes. A candidate without a score yet is "pending" and is never moved.
export function planCutoff(job, round, cutoff, applications) {
  const pass = []; const fail = []; const pending = [];
  for (const a of applications) {
    if (!JUDGED_STAGES[round].includes(a.stage)) continue;
    const s = scoreOf(round, a);
    if (s === undefined || s === null) pending.push(a);
    else (s >= cutoff ? pass : fail).push(a);
  }
  return { target: targetAfter(job, round), pass, fail, pending };
}
