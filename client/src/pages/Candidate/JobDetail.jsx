import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MapPin, Clock, IndianRupee, Users, CalendarClock } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import api, { errorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import DataState from '../../components/dashboard/DataState';
import Card from '../../components/dashboard/Card';
import Modal from '../../components/dashboard/Modal';
import StageBadge from '../../components/dashboard/StageBadge';
import Badge from '../../components/dashboard/Badge';
import Button from '../../components/common/Button';
import Field from '../../components/common/Field';
import PayModal from '../../components/payment/PayModal';
import FormAlert from '../../components/common/FormAlert';
import { cap, formatDate, formatExperience, formatSalary } from '../../utils/format';

export default function JobDetail() {
  const { id } = useParams();
  const { data, loading, error, reload } = useFetch(`/jobs/${id}`);
  const [applying, setApplying] = useState(false);
  const [paying, setPaying] = useState(null);
  const job = data?.job;
  const mine = data?.myApplication;

  return (
    <>
      <Link to="/candidate/jobs" className="link row" style={{ marginBottom: 16, display: 'inline-flex' }}><ArrowLeft size={15} /> Back to jobs</Link>
      <DataState loading={loading} error={error}>
        {job && (
          <div className="cols-2">
            <div className="stack">
              <Card>
                <div className="row row--between" style={{ alignItems: 'flex-start' }}>
                  <div>
                    <h1 style={{ fontSize: 22 }}>{job.title}</h1>
                    <p className="muted" style={{ marginTop: 4 }}>{job.companyName}</p>
                  </div>
                  {job.status !== 'open' && <Badge tone="danger">Closed</Badge>}
                </div>
                <ul className="detail-meta">
                  <li><MapPin size={15} />{job.location} · {cap(job.workMode)}</li>
                  <li><Clock size={15} />{formatExperience(job.minExperience, job.maxExperience)}</li>
                  <li><IndianRupee size={15} />{formatSalary(job.salaryMin, job.salaryMax)}</li>
                  <li><Users size={15} />{job.openings} opening{job.openings > 1 ? 's' : ''}</li>
                  {job.deadline && <li><CalendarClock size={15} />Apply by {formatDate(job.deadline)}</li>}
                </ul>
              </Card>
              <Card title="About the role"><p style={{ whiteSpace: 'pre-line' }}>{job.description}</p></Card>
              {job.responsibilities?.length > 0 && (
                <Card title="Responsibilities"><ul className="bullets">{job.responsibilities.map((r) => <li key={r}>{r}</li>)}</ul></Card>
              )}
            </div>
            <div className="stack">
              <Card title="Apply">
                {mine && mine.status !== 'withdrawn' ? (
                  <div className="stack">
                    {mine.status === 'pending_payment'
                      ? <><FormAlert type="error">Your application is saved but not submitted yet. Pay the ₹{job.applicationFee} application fee to send it to the recruiter.</FormAlert>
                        <Button onClick={() => setPaying(mine)}>Pay ₹{job.applicationFee}</Button></>
                      : <><div className="row row--between"><span>Status</span><StageBadge stage={mine.stage} /></div>
                        <p className="muted small">Applied on {formatDate(mine.createdAt)}. Track progress under <Link className="link" to="/candidate/applications">My applications</Link>.</p></>}
                  </div>
                ) : job.status === 'open' ? (
                  <div className="stack">
                    {job.applicationFee > 0 && <p className="muted">This employer charges a one-time application fee of <strong>₹{job.applicationFee}</strong>.</p>}
                    <Button onClick={() => setApplying(true)}>Apply now</Button>
                  </div>
                ) : <p className="muted">This job is no longer accepting applications.</p>}
              </Card>
              <Card title="Skills">
                <p className="small muted" style={{ marginBottom: 8 }}>Required</p>
                <div className="chips">{job.requiredSkills.map((s) => <span key={s} className="chip">{s}</span>)}</div>
                {job.preferredSkills.length > 0 && <>
                  <p className="small muted" style={{ margin: '14px 0 8px' }}>Nice to have</p>
                  <div className="chips">{job.preferredSkills.map((s) => <span key={s} className="chip">{s}</span>)}</div>
                </>}
              </Card>
            </div>
          </div>
        )}
      </DataState>
      {applying && <ApplyModal job={job} onClose={() => setApplying(false)} onDone={(app, needsPayment) => { setApplying(false); if (needsPayment) setPaying(app); reload(); }} />}
      {paying && <PayModal application={paying} job={job} onClose={() => setPaying(null)} onPaid={() => { setPaying(null); reload(); }} />}
    </>
  );
}

function ApplyModal({ job, onClose, onDone }) {
  const { user } = useAuth();
  const { data, loading } = useFetch('/resumes');
  const [resumeId, setResumeId] = useState('');
  const [coverNote, setCoverNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const resumes = data?.resumes || [];
  const selected = resumeId || user.primaryResume || resumes[0]?._id || '';

  const submit = async () => {
    setBusy(true); setErr('');
    try { const { data: r } = await api.post(`/jobs/${job._id}/apply`, { resumeId: selected, coverNote: coverNote || undefined }); onDone(r.application, r.requiresPayment); }
    catch (e) { setErr(errorMessage(e)); setBusy(false); }
  };

  return (
    <Modal title={`Apply to ${job.title}`} onClose={onClose}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={submit} loading={busy} disabled={!selected}>Submit application</Button></>}>
      <FormAlert>{err}</FormAlert>
      {loading ? <p className="muted">Loading your resumes…</p> : resumes.length === 0 ? (
        <p>You need a resume to apply. <Link className="link" to="/candidate/resumes">Upload one</Link> first.</p>
      ) : (
        <Field label="Resume" as="select" value={selected} onChange={(e) => setResumeId(e.target.value)}>
          {resumes.map((r) => <option key={r._id} value={r._id}>{r.originalName}</option>)}
        </Field>
      )}
      <Field label="Cover note (optional)" as="textarea" rows={4} maxLength={2000} value={coverNote} onChange={(e) => setCoverNote(e.target.value)} />
    </Modal>
  );
}
