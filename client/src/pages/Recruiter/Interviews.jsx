import { useState } from 'react';
import { CalendarClock } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import api, { errorMessage, fieldErrors } from '../../services/api';
import PageHeader from '../../components/dashboard/PageHeader';
import Card from '../../components/dashboard/Card';
import DataState from '../../components/dashboard/DataState';
import EmptyState from '../../components/dashboard/EmptyState';
import Badge from '../../components/dashboard/Badge';
import Modal from '../../components/dashboard/Modal';
import ScheduleModal from '../../components/dashboard/ScheduleModal';
import JoinMeeting from '../../components/dashboard/JoinMeeting';
import Button from '../../components/common/Button';
import Field from '../../components/common/Field';
import FormAlert from '../../components/common/FormAlert';
import { formatDateTime, interviewWhere } from '../../utils/format';

const TONE = { scheduled: 'info', completed: 'success', cancelled: 'danger' };
const REC = { strong_yes: 'Strong yes', yes: 'Yes', no: 'No', strong_no: 'Strong no' };

export default function RecruiterInterviews() {
  const { data, loading, error, reload } = useFetch('/recruiter/interviews');
  const [tab, setTab] = useState('upcoming');
  const [move, setMove] = useState(null);
  const [fb, setFb] = useState(null);
  const [msg, setMsg] = useState('');
  const list = data?.interviews || [];
  const upcoming = list.filter((i) => i.status === 'scheduled');
  const done = list.filter((i) => i.status !== 'scheduled').reverse();
  const shown = tab === 'upcoming' ? upcoming : done;

  const cancel = async (i) => {
    if (!window.confirm('Cancel this interview? The candidate will be notified.')) return;
    try { await api.patch(`/interviews/${i._id}/cancel`); reload(); } catch (e) { setMsg(errorMessage(e)); }
  };

  return (
    <>
      <PageHeader title="Interviews" subtitle="Schedule rounds from the Applicants page, then manage them here."
        actions={<><Button size="sm" variant={tab === 'upcoming' ? 'primary' : 'outline'} onClick={() => setTab('upcoming')}>Upcoming ({upcoming.length})</Button>
          <Button size="sm" variant={tab === 'done' ? 'primary' : 'outline'} onClick={() => setTab('done')}>Completed and cancelled</Button></>} />
      <FormAlert>{msg}</FormAlert>
      <DataState loading={loading} error={error}>
        <Card padded={false}>
          {shown.length === 0 ? <EmptyState icon={CalendarClock} title="Nothing here" text="Open a job's applicants and use Schedule interview." /> : (
            <div className="table-wrap"><table className="data-table">
              <thead><tr><th>Candidate</th><th>Round</th><th>When</th><th>Status</th><th /></tr></thead>
              <tbody>{shown.map((i) => (
                <tr key={i._id}>
                  <td data-label="Candidate"><span className="strong">{i.candidate?.name}</span><p className="muted small">{i.job?.title}</p></td>
                  <td data-label="Round">{i.round === 'hr' ? 'HR' : 'Technical'}<p className="muted small">{interviewWhere(i)}</p></td>
                  <td data-label="When">{formatDateTime(i.scheduledAt)}<p className="muted small">{i.durationMinutes} min</p></td>
                  <td data-label="Status"><Badge tone={TONE[i.status]}>{i.status}</Badge>{i.feedback?.marks !== undefined && <p className="muted small">Marks {i.feedback.marks}/100{i.feedback.recommendation ? ` · ${REC[i.feedback.recommendation]}` : ''}</p>}</td>
                  <td style={{ textAlign: 'right' }}>
                    {i.status === 'scheduled' && <>
                      {i.mode === 'video' && <JoinMeeting interview={i} />}
                      <Button size="sm" variant="outline" onClick={() => setMove(i)}>Reschedule</Button>
                      <Button size="sm" variant="ghost" onClick={() => cancel(i)}>Cancel</Button>
                      {new Date(i.scheduledAt) <= new Date() && <Button size="sm" onClick={() => setFb(i)}>Add feedback</Button>}</>}
                    {i.status === 'completed' && <Button size="sm" variant="ghost" onClick={() => setFb(i)}>View feedback</Button>}
                  </td>
                </tr>))}</tbody>
            </table></div>
          )}
        </Card>
      </DataState>
      {move && <ScheduleModal interview={move} onClose={() => setMove(null)} onDone={() => { setMove(null); reload(); }} />}
      {fb && <FeedbackModal interview={fb} onClose={() => setFb(null)} onDone={() => { setFb(null); reload(); }} />}
    </>
  );
}

function FeedbackModal({ interview, onClose, onDone }) {
  const done = interview.status === 'completed';
  const [f, setF] = useState({ marks: interview.feedback?.marks ?? '', recommendation: interview.feedback?.recommendation || '', comments: interview.feedback?.comments || '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const submit = async () => {
    if (f.marks === '' || Number(f.marks) < 0 || Number(f.marks) > 100) return setErr('Enter marks from 0 to 100');
    setBusy(true); setErr('');
    try { await api.post(`/interviews/${interview._id}/feedback`, { marks: Number(f.marks), recommendation: f.recommendation || undefined, comments: f.comments || undefined }); onDone(); } catch (e) { setErr(errorMessage(e) + (Object.values(fieldErrors(e))[0] ? `: ${Object.values(fieldErrors(e))[0]}` : '')); setBusy(false); }
  };
  return (
    <Modal title={`Feedback: ${interview.candidate?.name}`} onClose={onClose} footer={<><Button variant="ghost" onClick={onClose}>Close</Button><Button onClick={submit} loading={busy}>{done ? 'Update feedback' : 'Save feedback'}</Button></>}>
      <FormAlert>{err}</FormAlert>
      <Field label="Marks (out of 100)" type="number" min="0" max="100" step="1" value={f.marks} onChange={(e) => setF({ ...f, marks: e.target.value })} hint={`These marks are used for the ${interview.round === 'hr' ? 'HR' : 'technical'} cutoff.`} />
      <Field label="Recommendation (optional)" as="select" value={f.recommendation} onChange={(e) => setF({ ...f, recommendation: e.target.value })}>
        <option value="">No recommendation</option>{Object.entries(REC).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Field>
      <Field label="Comments (private)" as="textarea" rows={4} maxLength={3000} value={f.comments} onChange={(e) => setF({ ...f, comments: e.target.value })} />
    </Modal>
  );
}
