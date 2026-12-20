// Mirrors server/services/cutoff.js so the preview updates while the recruiter types.
// The server recomputes everything when the cutoff is applied.
export const ROUND_LABEL = { resume: 'Resume score', aptitude: 'Aptitude test', technical: 'Technical interview', hr: 'HR interview' };
const JUDGED = { resume: ['applied', 'screening'], aptitude: ['aptitude'], technical: ['technical'], hr: ['hr'] };
export const scoreOf = (round, a) => ({ resume: a.match?.score, aptitude: a.aptitudeScore, technical: a.technicalMarks, hr: a.hrMarks })[round];
export const ALL_ROUNDS = ['screening', 'aptitude', 'technical', 'hr'];
export const pipelineOf = (job) => (Array.isArray(job?.pipeline) ? ALL_ROUNDS.filter((s) => job.pipeline.includes(s)) : ALL_ROUNDS);

export function targetAfter(job, round) {
  const used = pipelineOf(job);
  const from = ALL_ROUNDS.indexOf(round === 'resume' ? 'screening' : round);
  return ALL_ROUNDS.slice(from + 1).find((s) => used.includes(s)) || 'selected';
}

export function planCutoff(job, round, cutoff, apps) {
  const pass = []; const fail = []; const pending = [];
  apps.forEach((a) => {
    if (!JUDGED[round].includes(a.stage)) return;
    const s = scoreOf(round, a);
    if (s === undefined || s === null) pending.push(a); else (s >= cutoff ? pass : fail).push(a);
  });
  return { target: targetAfter(job, round), pass, fail, pending };
}
