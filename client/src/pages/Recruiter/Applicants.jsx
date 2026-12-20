import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarPlus, Download, Star, Users } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import api, { errorMessage } from '../../services/api';
import PageHeader from '../../components/dashboard/PageHeader';
import Card from '../../components/dashboard/Card';
import DataState from '../../components/dashboard/DataState';
import EmptyState from '../../components/dashboard/EmptyState';
import ScoreBadge from '../../components/dashboard/ScoreBadge';
import Modal from '../../components/dashboard/Modal';
import ScheduleModal from '../../components/dashboard/ScheduleModal';
import Button from '../../components/common/Button';
import Field from '../../components/common/Field';
import FormAlert from '../../components/common/FormAlert';
import { downloadFile } from '../../utils/download';
import { STAGES, STAGE_LABEL, formatDate, stagesFor } from '../../utils/format';
import { matchLabel } from '../../utils/match';
import './Applicants.css';

const BREAKDOWN = [['required', 'Required skills', 50], ['preferred', 'Preferred skills', 15], ['experience', 'Experience', 20], ['education', 'Education', 10], ['completeness', 'Profile', 5]];

export default function Applicants() {
  const { jobId } = useParams();
  const [stage, setStage] = useState('');
  const { data, loading, error, reload, setData } = useFetch(`/recruiter/jobs/${jobId}/applicants`, stage ? { stage } : undefined);
  const [open, setOpen] = useState(null);
  const [sched, setSched] = useState(null);
  const [picked, setPicked] = useState([]);
  const [bulk, setBulk] = useState('selected');
  const [msg, setMsg] = useState('');

  const patch = (id, changes) => setData((d) => ({ ...d, applications: d.applications.map((a) => (a._id === id ? { ...a, ...changes } : a)) }));

  const changeStage = async (a, next) => {
    setMsg('');
    try { await api.patch(`/applications/${a._id}/stage`, { stage: next }); patch(a._id, { stage: next }); } catch (e) { setMsg(errorMessage(e)); reload(); }
  };

  const apps = data?.applications || [];
  const jobStages = stagesFor(data?.job);
  const toggleOne = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const allOn = apps.length > 0 && picked.length === apps.length;
  const applyBulk = async () => {
    if (!window.confirm(`Move ${picked.length} applicant(s) to "${STAGE_LABEL[bulk]}"? They will be notified.`)) return;
    setMsg('');
    try { const { data: r } = await api.post('/applications/bulk-stage', { ids: picked, stage: bulk }); setPicked([]); setMsg(`Moved ${r.changed} applicant(s) to ${STAGE_LABEL[bulk]}.`); reload(); } catch (e) { setMsg(errorMessage(e)); }
  };
  return (
    <>
      <Link to="/recruiter/jobs" className="link row" style={{ marginBottom: 16, display: 'inline-flex' }}><ArrowLeft size={15} /> My jobs</Link>
      <PageHeader title={data?.job ? `Applicants: ${data.job.title}` : 'Applicants'} subtitle="Ranked by resume match score, highest first."
        actions={<><Button variant="outline" size="sm" icon={Download} onClick={() => downloadFile(`/recruiter/jobs/${jobId}/export`, 'applicants.csv').catch((e) => setMsg(errorMessage(e)))}>Export CSV</Button><Field as="select" aria-label="Filter by stage" value={stage} onChange={(e) => setStage(e.target.value)}>
          <option value="">All stages</option>{STAGES.map((s) => <option key={s} value={s}>{STAGE_LABEL[s]}</option>)}
        </Field></>} />
      {picked.length > 0 && <div className="bulkbar"><strong>{picked.length} selected</strong><Field as="select" aria-label="Move to stage" value={bulk} onChange={(e) => setBulk(e.target.value)}>{jobStages.map((s) => <option key={s} value={s}>{STAGE_LABEL[s]}</option>)}</Field><Button size="sm" onClick={applyBulk}>Move selected</Button><Button size="sm" variant="ghost" onClick={() => setPicked([])}>Clear</Button></div>}
      <FormAlert type={/^(Interview|Moved)/.test(msg) ? 'success' : 'error'}>{msg}</FormAlert>
      <DataState loading={loading} error={error}>
        <Card padded={false}>
          {apps.length === 0 ? <EmptyState icon={Users} title="No applicants here yet" text="Applicants appear here once candidates apply." /> : (
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th><input type="checkbox" aria-label="Select all" checked={allOn} onChange={() => setPicked(allOn ? [] : apps.map((a) => a._id))} /></th><th>Candidate</th><th>Match</th><th>Aptitude</th><th>Experience</th><th>Applied</th><th>Stage</th></tr></thead>
                <tbody>
                  {apps.map((a) => (
                    <tr key={a._id}>
                      <td className="td-check"><input type="checkbox" aria-label={`Select ${a.candidate?.name}`} checked={picked.includes(a._id)} onChange={() => toggleOne(a._id)} /></td>
                      <td data-label="Candidate">
                        <button className="applicant__name" onClick={() => setOpen(a)}>{a.candidate?.name}</button>
                        <p className="muted small">{a.candidate?.headline || a.candidate?.email}</p>
                      </td>
                      <td data-label="Match"><ScoreBadge score={a.match?.score} /></td>
                      <td data-label="Aptitude">{a.aptitudeScore === undefined || a.aptitudeScore === null ? <span className="muted">—</span> : <span className={a.aptitudePassed ? 'strong' : 'muted'}>{a.aptitudeScore}%</span>}</td>
                      <td data-label="Experience">{a.resume?.parsed?.experienceYears ?? a.candidate?.totalExperienceYears ?? 0} yrs</td>
                      <td data-label="Applied">{formatDate(a.createdAt)}</td>
                      <td data-label="Stage">
                        <select className="applicant__stage" aria-label={`Stage for ${a.candidate?.name}`} value={a.stage} onChange={(e) => changeStage(a, e.target.value)}>
                          {jobStages.map((s) => <option key={s} value={s}>{STAGE_LABEL[s]}</option>)}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </DataState>
      {open && <CandidateModal app={apps.find((a) => a._id === open._id) || open} onClose={() => setOpen(null)} onChange={(c) => patch(open._id, c)} onSchedule={() => { setSched(open); setOpen(null); }} />}
      {sched && <ScheduleModal applicationId={sched._id} candidateName={sched.candidate?.name} stage={sched.stage} job={data?.job} onClose={() => setSched(null)} onDone={() => { setSched(null); setMsg('Interview scheduled. The candidate has been notified.'); reload(); }} />}
    </>
  );
}

function CandidateModal({ app, onClose, onChange, onSchedule }) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const m = app.match || {};
  const c = app.candidate || {};

  const rate = async (rating) => { try { await api.patch(`/applications/${app._id}/rating`, { rating }); onChange({ rating }); } catch (e) { setErr(errorMessage(e)); } };
  const addNote = async () => {
    if (!note.trim()) return;
    setBusy(true); setErr('');
    try { const { data } = await api.post(`/applications/${app._id}/notes`, { text: note }); onChange({ notes: data.notes }); setNote(''); } catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); }
  };
  const download = async () => {
    const { data: blob } = await api.get(`/resumes/${app.resume._id}/download`, { responseType: 'blob' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = app.resume.originalName || 'resume'; a.click(); URL.revokeObjectURL(url);
  };

  return (
    <Modal title={c.name || 'Candidate'} onClose={onClose}>
      <FormAlert>{err}</FormAlert>
      <div className="row row--between">
        <div><p className="muted small">{c.email}{c.phone ? ` · ${c.phone}` : ''}</p><p className="muted small">{c.location}</p></div>
        <div className="row">
          {!['selected', 'rejected'].includes(app.stage) && <Button size="sm" icon={CalendarPlus} onClick={onSchedule}>Schedule interview</Button>}
          {app.resume && <Button variant="outline" size="sm" icon={Download} onClick={download}>Resume</Button>}
        </div>
      </div>
      <div>
        <p className="strong row" style={{ gap: 8 }}>Match score <ScoreBadge score={m.score} /> <span className="muted small">{m.score !== undefined && matchLabel(m.score)}</span></p>
        <div className="breakdown">
          {BREAKDOWN.map(([k, label, max]) => (
            <div key={k} className="breakdown__row">
              <span>{label}</span><div className="bar"><span style={{ width: `${((m.breakdown?.[k] || 0) / max) * 100}%` }} /></div><span className="small muted">{m.breakdown?.[k] ?? 0}/{max}</span>
            </div>
          ))}
        </div>
      </div>
      {(m.matchedSkills?.length > 0 || m.missingSkills?.length > 0) && (
        <div className="chips">
          {m.matchedSkills?.map((s) => <span key={s} className="chip chip--ok">{s}</span>)}
          {m.missingSkills?.map((s) => <span key={s} className="chip chip--miss">missing: {s}</span>)}
        </div>
      )}
      {m.strengths?.length > 0 && <ul className="bullets">{m.strengths.map((s) => <li key={s}>{s}</li>)}</ul>}
      {m.weaknesses?.length > 0 && <ul className="bullets bullets--warn">{m.weaknesses.map((s) => <li key={s}>{s}</li>)}</ul>}
      {app.coverNote && <div><p className="strong">Cover note</p><p style={{ whiteSpace: 'pre-line' }}>{app.coverNote}</p></div>}
      <div>
        <p className="strong" style={{ marginBottom: 6 }}>Your rating</p>
        <div className="row" style={{ gap: 2 }}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} className="star" onClick={() => rate(n)} aria-label={`${n} star${n > 1 ? 's' : ''}`}><Star size={20} fill={n <= (app.rating || 0) ? 'currentColor' : 'none'} /></button>
          ))}
        </div>
      </div>
      <div>
        <p className="strong" style={{ marginBottom: 6 }}>Private notes</p>
        {(app.notes || []).map((n) => <p key={n._id || n.createdAt} className="note">{n.text}<span className="muted small"> · {formatDate(n.createdAt)}</span></p>)}
        <Field as="textarea" rows={2} placeholder="Add a note only recruiters can see" value={note} onChange={(e) => setNote(e.target.value)} />
        <Button size="sm" variant="outline" style={{ marginTop: 8 }} onClick={addNote} loading={busy}>Add note</Button>
      </div>
    </Modal>
  );
}
