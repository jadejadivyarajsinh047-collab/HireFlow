// Who may join the in-app video call for an interview, and when. Pure so it can be unit-tested.
export const CALL_OPENS_BEFORE_MIN = 15;
export const CALL_CLOSES_AFTER_MIN = 60; // after the scheduled end

export function callAccess(iv, userId, now = new Date()) {
  const uid = String(userId);
  if (!iv || (uid !== String(iv.candidate) && uid !== String(iv.interviewer))) return { ok: false, error: 'Interview not found' };
  if (iv.status === 'cancelled') return { ok: false, error: 'This interview was cancelled' };
  if (iv.status === 'completed') return { ok: false, error: 'This interview is already completed' };
  const start = new Date(iv.scheduledAt).getTime();
  const opens = start - CALL_OPENS_BEFORE_MIN * 60000;
  const closes = start + (iv.durationMinutes + CALL_CLOSES_AFTER_MIN) * 60000;
  if (now.getTime() < opens) return { ok: false, error: `The call opens ${CALL_OPENS_BEFORE_MIN} minutes before the start time`, opensAt: new Date(opens) };
  if (now.getTime() > closes) return { ok: false, error: 'This interview time has passed' };
  return { ok: true, role: uid === String(iv.interviewer) ? 'interviewer' : 'candidate' };
}
