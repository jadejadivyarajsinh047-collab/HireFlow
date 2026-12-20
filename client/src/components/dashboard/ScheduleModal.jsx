import { useState } from 'react';
import api, { errorMessage, fieldErrors } from '../../services/api';
import Modal from './Modal';
import Button from '../common/Button';
import Field from '../common/Field';
import FormAlert from '../common/FormAlert';
import { toLocalInput, pipelineOf } from '../../utils/format';

const isHttpsLink = (u) => { try { return new URL(u).protocol === 'https:'; } catch { return false; } };

// Schedule (no `interview`) or reschedule (with `interview`) a technical/HR interview.
// Which interview round to preselect: the one the candidate is currently in (so HR-stage candidates
// get an HR interview, and their feedback marks land in the HR cutoff, not the technical one).
const defaultRound = (stage, rounds) => (rounds.includes(stage) ? stage : rounds.includes('technical') ? 'technical' : rounds[0] || 'technical');

export default function ScheduleModal({ applicationId, interview, candidateName, stage, job, onClose, onDone }) {
  const editing = !!interview;
  const pipe = job ? pipelineOf(job) : ['technical', 'hr'];
  const rounds = ['technical', 'hr'].filter((r) => pipe.includes(r));
  const [f, setF] = useState({
    round: interview?.round || defaultRound(stage, rounds), mode: interview?.mode || 'video',
    scheduledAt: interview ? toLocalInput(interview.scheduledAt) : '', durationMinutes: interview?.durationMinutes || 45,
    meetingLink: interview?.meetingLink || '', location: interview?.location || '',
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [errs, setErrs] = useState({});
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));

  const online = f.mode === 'video';
  const onsite = f.mode === 'onsite';

  const submit = async () => {
    setErr(''); setErrs({});
    const link = f.meetingLink.trim();
    const problems = {};
    if (!f.scheduledAt) problems.scheduledAt = 'Pick a date and time';
    if (online && !isHttpsLink(link)) problems.meetingLink = 'Enter a valid meeting link starting with https://';
    if (onsite && !f.location.trim()) problems.location = 'Add the location';
    if (Object.keys(problems).length) return setErrs(problems);

    setBusy(true);
    const body = { scheduledAt: new Date(f.scheduledAt).toISOString(), durationMinutes: Number(f.durationMinutes), ...(online ? { meetingLink: link } : {}), ...(onsite ? { location: f.location.trim() } : {}) };
    try {
      if (editing) await api.patch(`/interviews/${interview._id}`, body);
      else await api.post(`/applications/${applicationId}/interviews`, { ...body, round: f.round, mode: f.mode });
      onDone();
    } catch (e) { setErr(errorMessage(e)); setErrs(fieldErrors(e)); setBusy(false); }
  };

  return (
    <Modal title={editing ? 'Reschedule interview' : `Schedule interview${candidateName ? ` with ${candidateName}` : ''}`} onClose={onClose}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={submit} loading={busy}>{editing ? 'Save new time' : 'Schedule'}</Button></>}>
      <FormAlert>{err}</FormAlert>
      <div className="form-grid">
        {!editing && <Field label="Round" as="select" value={f.round} onChange={set('round')}>{rounds.includes('technical') && <option value="technical">Technical</option>}{rounds.includes('hr') && <option value="hr">HR</option>}</Field>}
        {!editing && <Field label="Mode" as="select" value={f.mode} onChange={set('mode')}><option value="video">Online meeting</option><option value="onsite">On-site</option></Field>}
        <Field label="Date and time" type="datetime-local" min={toLocalInput(new Date())} value={f.scheduledAt} onChange={set('scheduledAt')} error={errs.scheduledAt} />
        <Field label="Duration (minutes)" type="number" min={15} max={240} step={15} value={f.durationMinutes} onChange={set('durationMinutes')} error={errs.durationMinutes} />
        {online && <Field className="span-2" label="Meeting link" type="url" hint="Create the meeting in Zoom, Google Meet or Teams and paste the link here." placeholder="https://meet.google.com/..." value={f.meetingLink} onChange={set('meetingLink')} error={errs.meetingLink} />}
        {onsite && <Field className="span-2" label="Location" value={f.location} onChange={set('location')} error={errs.location} />}
      </div>
    </Modal>
  );
}
