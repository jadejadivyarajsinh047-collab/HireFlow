import { useState } from 'react';
import api, { errorMessage, fieldErrors } from '../../services/api';
import Modal from './Modal';
import Button from '../common/Button';
import Field from '../common/Field';
import FormAlert from '../common/FormAlert';
import { toLocalInput } from '../../utils/format';

// Schedule (no `interview`) or reschedule (with `interview`) a technical/HR interview.
export default function ScheduleModal({ applicationId, interview, candidateName, onClose, onDone }) {
  const editing = !!interview;
  const [f, setF] = useState({
    round: interview?.round || 'technical', mode: interview?.mode || 'video',
    scheduledAt: interview ? toLocalInput(interview.scheduledAt) : '', durationMinutes: interview?.durationMinutes || 45,
    meetingLink: interview?.meetingLink || '', location: interview?.location || '',
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [errs, setErrs] = useState({});
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));

  const submit = async () => {
    setBusy(true); setErr(''); setErrs({});
    const body = { ...f, scheduledAt: f.scheduledAt ? new Date(f.scheduledAt).toISOString() : '', durationMinutes: Number(f.durationMinutes) };
    try {
      if (editing) await api.patch(`/interviews/${interview._id}`, { scheduledAt: body.scheduledAt, durationMinutes: body.durationMinutes, meetingLink: body.meetingLink || undefined, location: body.location || undefined });
      else await api.post(`/applications/${applicationId}/interviews`, body);
      onDone();
    } catch (e) { setErr(errorMessage(e)); setErrs(fieldErrors(e)); setBusy(false); }
  };

  return (
    <Modal title={editing ? 'Reschedule interview' : `Schedule interview${candidateName ? ` with ${candidateName}` : ''}`} onClose={onClose}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={submit} loading={busy}>{editing ? 'Save new time' : 'Schedule'}</Button></>}>
      <FormAlert>{err}</FormAlert>
      <div className="form-grid">
        {!editing && <Field label="Round" as="select" value={f.round} onChange={set('round')}><option value="technical">Technical</option><option value="hr">HR</option></Field>}
        {!editing && <Field label="Mode" as="select" value={f.mode} onChange={set('mode')}><option value="video">Video call</option><option value="phone">Phone</option><option value="onsite">On-site</option></Field>}
        <Field label="Date and time" type="datetime-local" min={toLocalInput(new Date())} value={f.scheduledAt} onChange={set('scheduledAt')} error={errs.scheduledAt} />
        <Field label="Duration (minutes)" type="number" min={15} max={240} step={15} value={f.durationMinutes} onChange={set('durationMinutes')} error={errs.durationMinutes} />
        {(f.mode === 'video') && <Field className="span-2" label="External meeting link (optional)" hint="Video interviews run inside HireFlow. Add a link only if you also want to use Meet or Zoom." placeholder="https://meet.google.com/..." value={f.meetingLink} onChange={set('meetingLink')} error={errs.meetingLink} />}
        {(f.mode === 'onsite') && <Field className="span-2" label="Location" value={f.location} onChange={set('location')} error={errs.location} />}
      </div>
    </Modal>
  );
}
