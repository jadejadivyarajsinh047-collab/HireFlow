export const STAGES = ['applied', 'screening', 'aptitude', 'technical', 'hr', 'selected', 'rejected'];
export const STAGE_LABEL = { applied: 'Applied', screening: 'Screening', aptitude: 'Aptitude', technical: 'Technical', hr: 'HR round', selected: 'Selected', rejected: 'Not selected' };
export const STAGE_TONE = { applied: 'neutral', screening: 'info', aptitude: 'info', technical: 'info', hr: 'warning', selected: 'success', rejected: 'danger' };

export const formatDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');

export function timeAgo(d) {
  const s = Math.max(0, (Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 604800) return `${Math.floor(s / 86400)}d ago`;
  return formatDate(d);
}

const lpa = (n) => `${(n / 100000).toFixed(n % 100000 === 0 ? 0 : 1)}`;
export function formatSalary(min, max) {
  if (!min && !max) return 'Not disclosed';
  if (min && max) return `₹${lpa(min)}–${lpa(max)} LPA`;
  return `₹${lpa(min || max)} LPA`;
}
export const formatExperience = (min, max) => (max && max > min ? `${min}–${max} yrs` : min ? `${min}+ yrs` : 'Fresher friendly');
export const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');
export const initials = (name = '') => name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
export const scoreTone = (n) => (n >= 80 ? 'success' : n >= 60 ? 'info' : n >= 40 ? 'warning' : 'danger');

export const formatRupees = (paise) => `₹${((paise || 0) / 100).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
export const formatDateTime = (d) => (d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—');
// value for <input type="datetime-local"> in local time
export const toLocalInput = (d) => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 16); };

// ---- hiring process (order is fixed: applied, screening, aptitude, technical, hr, selected / not selected)
export const OPTIONAL_STAGES = ['screening', 'aptitude', 'technical', 'hr'];
export const pipelineOf = (job) => (Array.isArray(job?.pipeline) ? OPTIONAL_STAGES.filter((s) => job.pipeline.includes(s)) : [...OPTIONAL_STAGES]);
export const stagesFor = (job) => ['applied', ...pipelineOf(job), 'selected', 'rejected'];

// In-app video call window: 15 min before the start until 60 min after the scheduled end (same rule as the server).
export function canJoinCall(iv, now = Date.now()) {
  if (!iv || iv.status !== 'scheduled' || iv.mode !== 'video') return false;
  const start = new Date(iv.scheduledAt).getTime();
  return now >= start - 15 * 60000 && now <= start + (iv.durationMinutes + 60) * 60000;
}
