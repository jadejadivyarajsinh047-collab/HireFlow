// The rounds a recruiter can switch on for a job. 'applied', 'selected' and 'rejected' always exist.
export const OPTIONAL_STAGES = ['screening', 'aptitude', 'technical', 'hr'];

// Canonical order, no duplicates, unknown values dropped. Missing pipeline = every round (older jobs).
export function normalizePipeline(p) {
  if (!Array.isArray(p)) return [...OPTIONAL_STAGES];
  return OPTIONAL_STAGES.filter((s) => p.includes(s));
}

export const allowedStages = (job) => ['applied', ...normalizePipeline(job?.pipeline), 'selected', 'rejected'];
export const stageAllowed = (job, stage) => allowedStages(job).includes(stage);
