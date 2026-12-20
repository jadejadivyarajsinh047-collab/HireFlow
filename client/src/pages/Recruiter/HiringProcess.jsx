import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarClock, CheckCircle2, Clock, XCircle } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import api, { errorMessage } from '../../services/api';
import PageHeader from '../../components/dashboard/PageHeader';
import Card from '../../components/dashboard/Card';
import DataState from '../../components/dashboard/DataState';
import Badge from '../../components/dashboard/Badge';
import ScoreBadge from '../../components/dashboard/ScoreBadge';
import Button from '../../components/common/Button';
import Field from '../../components/common/Field';
import FormAlert from '../../components/common/FormAlert';
import { STAGES, STAGE_LABEL } from '../../utils/format';
import { ROUND_LABEL, pipelineOf, planCutoff, scoreOf } from '../../utils/cutoff';

const UNIT = { resume: '%', aptitude: '%', technical: ' / 100', hr: ' / 100' };
const WAIT = { resume: 'No score yet', aptitude: 'Test not submitted', technical: 'Marks not entered', hr: 'Marks not entered' };

export default function HiringProcess() {
  const { jobId } = useParams();
  const { data, loading, error, reload } = useFetch(`/recruiter/jobs/${jobId}/applicants`);
  const [round, setRound] = useState('resume');
  const [typed, setTyped] = useState({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ type: 'error', text: '' });

  const job = data?.job;
  const apps = data?.applications || [];
  const rounds = job ? ['resume', ...pipelineOf(job).filter((r) => r !== 'screening')] : ['resume'];
  const active = rounds.includes(round) ? round : 'resume';
  const cutoffText = typed[active] ?? (job?.cutoffs?.[active] ?? '');
  const cutoff = cutoffText === '' ? null : Number(cutoffText);
  const valid = cutoff !== null && Number.isFinite(cutoff) && cutoff >= 0 && cutoff <= 100;

  const counts = useMemo(() => Object.fromEntries(STAGES.map((s) => [s, apps.filter((a) => a.stage === s).length])), [apps]);
  const plan = useMemo(() => (job ? planCutoff(job, active, valid ? cutoff : -1, apps) : null), [job, active, apps, cutoff, valid]);
  const list = useMemo(() => {
    if (!plan) return [];
    const all = [...plan.pass, ...plan.fail, ...plan.pending];
    return all.sort((a, b) => (scoreOf(active, b) ?? -1) - (scoreOf(active, a) ?? -1));
  }, [plan, active]);

  const apply = async () => {
    const targetText = plan.target === 'selected' ? 'SELECTED' : STAGE_LABEL[plan.target];
    const ok = window.confirm(`Apply cutoff ${cutoff} to ${ROUND_LABEL[active]}?\n\n${plan.pass.length} candidate(s) will be moved to ${targetText}.\n${plan.fail.length} candidate(s) will be marked Not selected.\n${plan.pending.length} without a score will not be changed.\n\nCandidates are notified in the app and by email. This cannot be undone in one click.`);
    if (!ok) return;
    setBusy(true); setMsg({ type: 'error', text: '' });
    try {
      const { data: r } = await api.post(`/recruiter/jobs/${jobId}/cutoff`, { round: active, cutoff, expected: { pass: plan.pass.length, fail: plan.fail.length } });
      setMsg({ type: 'success', text: `Done: ${r.moved} moved to ${r.target === 'selected' ? 'Selected' : STAGE_LABEL[r.target]}, ${r.rejected} marked Not selected${r.pending ? `, ${r.pending} still waiting` : ''}.` });
      reload();
    } catch (e) { setMsg({ type: 'error', text: errorMessage(e) }); reload(); } finally { setBusy(false); }
  };

  const status = (a) => {
    if (!plan) return null;
    if (plan.pass.includes(a)) return <Badge tone="success">Eligible</Badge>;
    if (plan.fail.includes(a)) return <Badge tone="danger">Below cutoff</Badge>;
    return <Badge tone="neutral">{WAIT[active]}</Badge>;
  };

  return (
    <>
      <Link to="/recruiter/jobs" className="link row" style={{ marginBottom: 16, display: 'inline-flex' }}><ArrowLeft size={15} /> My jobs</Link>
      <PageHeader title={job ? `Hiring process: ${job.title}` : 'Hiring process'} subtitle="Set a cutoff for each round, preview who qualifies, then move everyone at once."
        actions={<><Button to={`/recruiter/jobs/${jobId}/applicants`} variant="outline" size="sm">All applicants</Button><Button to={`/recruiter/jobs/${jobId}/test`} variant="outline" size="sm">Aptitude test setup</Button><Button to="/recruiter/interviews" variant="outline" size="sm" icon={CalendarClock}>Interviews</Button></>} />
      <FormAlert type={msg.type}>{msg.text}</FormAlert>
      <DataState loading={loading} error={error}>
        {job && (
          <div className="stack">
            <ol className="pipe-counts" aria-label="Candidates per stage">
              {['applied', ...pipelineOf(job), 'selected', 'rejected'].map((s) => <li key={s}><strong>{counts[s]}</strong><span>{STAGE_LABEL[s]}</span></li>)}
            </ol>

            <div className="row" role="tablist" aria-label="Rounds">
              {rounds.map((r) => <Button key={r} role="tab" aria-selected={active === r} size="sm" variant={active === r ? 'primary' : 'outline'} onClick={() => setRound(r)}>{ROUND_LABEL[r]}</Button>)}
            </div>

            <Card title={`${ROUND_LABEL[active]} cutoff`}>
              <div className="cutoff">
                <Field label={`Minimum ${active === 'technical' || active === 'hr' ? 'marks (out of 100)' : 'score (%)'}`} type="number" min="0" max="100" step="1" value={cutoffText} onChange={(e) => setTyped({ ...typed, [active]: e.target.value })} hint="Candidates at or above this score go forward. Below it, they are not selected." />
                {valid && plan && (
                  <div className="cutoff__summary" aria-live="polite">
                    <span className="cutoff__n cutoff__n--ok"><CheckCircle2 size={16} /> {plan.pass.length} eligible → {plan.target === 'selected' ? 'Selected' : STAGE_LABEL[plan.target]}</span>
                    <span className="cutoff__n cutoff__n--no"><XCircle size={16} /> {plan.fail.length} below cutoff → Not selected</span>
                    <span className="cutoff__n"><Clock size={16} /> {plan.pending.length} waiting for a score</span>
                  </div>
                )}
                <Button onClick={apply} loading={busy} disabled={!valid || !plan || plan.pass.length + plan.fail.length === 0}>Apply cutoff</Button>
              </div>
              {active === 'aptitude' && plan?.pending.length > 0 && <p className="muted small" style={{ marginTop: 10 }}>{plan.pending.length} candidate(s) have not submitted the test. Wait for them before applying, or apply now: they stay in Aptitude.</p>}
              {(active === 'technical' || active === 'hr') && plan?.pending.length > 0 && <p className="muted small" style={{ marginTop: 10 }}>Marks come from interview feedback. Enter them under <Link className="link" to="/recruiter/interviews">Interviews</Link>.</p>}
            </Card>

            <Card title={`Candidates in this round (${list.length})`} padded={false}>
              {list.length === 0 ? <p className="muted" style={{ padding: 18 }}>No candidates are in this round right now.</p> : (
                <div className="table-wrap"><table className="data-table">
                  <thead><tr><th>Candidate</th><th>{active === 'resume' ? 'Match score' : 'Score'}</th><th>Result with this cutoff</th></tr></thead>
                  <tbody>{list.map((a) => {
                    const s = scoreOf(active, a);
                    return (
                      <tr key={a._id}>
                        <td data-label="Candidate"><span className="strong">{a.candidate?.name}</span><p className="muted small">{a.candidate?.email}</p></td>
                        <td data-label="Score">{s === undefined || s === null ? <span className="muted">—</span> : active === 'resume' ? <ScoreBadge score={s} /> : <span className="strong">{s}{UNIT[active]}</span>}</td>
                        <td data-label="Result">{valid ? status(a) : <span className="muted small">Enter a cutoff to preview</span>}</td>
                      </tr>
                    );
                  })}</tbody>
                </table></div>
              )}
            </Card>
          </div>
        )}
      </DataState>
    </>
  );
}
