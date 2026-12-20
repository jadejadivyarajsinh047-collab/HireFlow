import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import api, { errorMessage, fieldErrors } from '../../services/api';
import PageHeader from '../../components/dashboard/PageHeader';
import Card from '../../components/dashboard/Card';
import DataState from '../../components/dashboard/DataState';
import Badge from '../../components/dashboard/Badge';
import Button from '../../components/common/Button';
import Field from '../../components/common/Field';
import FormAlert from '../../components/common/FormAlert';
import { formatDate } from '../../utils/format';

const SECTIONS = [['quantitative', 'Quantitative'], ['logical', 'Logical reasoning'], ['verbal', 'Verbal ability']];

export default function JobTest() {
  const { jobId } = useParams();
  const { data, loading, error, reload } = useFetch(`/recruiter/jobs/${jobId}/test`);
  const [f, setF] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ type: 'success', text: '' });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!data) return;
    const t = data.test;
    const counts = Object.fromEntries((t?.sectionConfig || []).map((s) => [s.section, s.count]));
    setF({
      title: t?.title || `${data.job.title} aptitude test`, durationMinutes: t?.durationMinutes ?? 30,
      marksPerQuestion: t?.marksPerQuestion ?? 1, negativeMarking: t?.negativeMarking ?? 0, cutoffPercent: t?.cutoffPercent ?? 40,
      maxTabSwitches: t?.maxTabSwitches ?? 3, isActive: t?.isActive ?? true,
      counts: { quantitative: counts.quantitative ?? 5, logical: counts.logical ?? 5, verbal: counts.verbal ?? 5 },
      use: { quantitative: !t || counts.quantitative > 0, logical: !t || counts.logical > 0, verbal: !t || counts.verbal > 0 },
    });
  }, [data]);

  if (!f) return <DataState loading={loading} error={error} />;
  const locked = data.attempts.length > 0;
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const save = async (ev) => {
    ev.preventDefault();
    setBusy(true); setErrors({}); setMsg({ type: 'success', text: '' });
    const sectionConfig = SECTIONS.filter(([k]) => f.use[k]).map(([k]) => ({ section: k, count: Number(f.counts[k]) }));
    try {
      const { data: res } = await api.put(`/recruiter/jobs/${jobId}/test`, {
        title: f.title, durationMinutes: Number(f.durationMinutes), sectionConfig, marksPerQuestion: Number(f.marksPerQuestion),
        negativeMarking: Number(f.negativeMarking), cutoffPercent: Number(f.cutoffPercent), maxTabSwitches: Number(f.maxTabSwitches), isActive: f.isActive,
      });
      setMsg({ type: 'success', text: res.limited ? 'Saved. Only the cutoff, tab-switch limit and active flag can change after candidates have started.' : 'Test saved. Candidates see it when you move them to the Aptitude stage.' });
      reload();
    } catch (e) { setErrors(fieldErrors(e)); setMsg({ type: 'error', text: errorMessage(e) }); } finally { setBusy(false); }
  };

  return (
    <>
      <Link to="/recruiter/jobs" className="link row" style={{ marginBottom: 16, display: 'inline-flex' }}><ArrowLeft size={15} /> My jobs</Link>
      <PageHeader title={`Aptitude test: ${data.job.title}`} subtitle="Questions are drawn at random from your question bank."
        actions={<Button to="/recruiter/questions" variant="outline">Question bank</Button>} />
      <FormAlert type={msg.type}>{msg.text}</FormAlert>
      <form onSubmit={save} className="stack">
        <Card title="Test settings" action={<Button type="submit" loading={busy}>Save test</Button>}>
          {locked && <p className="muted" style={{ marginBottom: 12 }}>Candidates have already started this test, so questions, time and marking are locked.</p>}
          <div className="form-grid">
            <Field className="span-2" label="Title" value={f.title} onChange={set('title')} error={errors.title} disabled={locked} />
            <Field label="Duration (minutes)" type="number" min="1" max="180" value={f.durationMinutes} onChange={set('durationMinutes')} error={errors.durationMinutes} disabled={locked} />
            <Field label="Marks per question" type="number" min="0.25" step="0.25" value={f.marksPerQuestion} onChange={set('marksPerQuestion')} disabled={locked} />
            <Field label="Negative marks per wrong answer" type="number" min="0" step="0.25" value={f.negativeMarking} onChange={set('negativeMarking')} disabled={locked} />
            <Field label="Pass cutoff (%)" type="number" min="0" max="100" value={f.cutoffPercent} onChange={set('cutoffPercent')} />
            <Field label="Allowed tab switches" type="number" min="0" max="20" value={f.maxTabSwitches} onChange={set('maxTabSwitches')} hint="Going over this submits the test automatically." />
            <label className="row" style={{ alignSelf: 'center', gap: 8 }}><input type="checkbox" checked={f.isActive} onChange={set('isActive')} /> Test is active</label>
          </div>
        </Card>
        <Card title="Sections">
          <FormAlert>{errors.sectionConfig}</FormAlert>
          <div className="stack">
            {SECTIONS.map(([k, label]) => (
              <div key={k} className="row row--between">
                <label className="row" style={{ gap: 8 }}><input type="checkbox" checked={f.use[k]} disabled={locked} onChange={(e) => setF((x) => ({ ...x, use: { ...x.use, [k]: e.target.checked } }))} /> <span className="strong">{label}</span> <span className="muted small">{data.bank[k] || 0} in bank</span></label>
                <div className="row"><span className="muted">Questions:</span>
                  <input className="field__control" style={{ width: 80 }} type="number" min="1" aria-label={`${label} question count`} disabled={locked || !f.use[k]} value={f.counts[k]} onChange={(e) => setF((x) => ({ ...x, counts: { ...x.counts, [k]: e.target.value } }))} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </form>

      {data.test && (
        <Card title={`Results (${data.attempts.length})`} padded={false} className="results-card">
          {data.attempts.length === 0 ? <p className="muted" style={{ padding: 18 }}>No one has taken this test yet.</p> : (
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>Candidate</th><th>Score</th><th>Result</th><th>Tab switches</th><th>Submitted</th></tr></thead>
                <tbody>
                  {data.attempts.map((a) => (
                    <tr key={a._id}>
                      <td data-label="Candidate"><p className="strong">{a.candidate?.name}</p><p className="muted small">{a.candidate?.email}</p></td>
                      <td data-label="Score">{a.status === 'in_progress' ? <span className="muted">In progress</span> : `${a.result?.percent}% (${a.result?.score}/${a.result?.maxScore})`}</td>
                      <td data-label="Result">{a.status === 'in_progress' ? '—' : <Badge tone={a.result?.passed ? 'success' : 'danger'}>{a.result?.passed ? 'Passed' : 'Below cutoff'}</Badge>}{a.status === 'auto_submitted' && <> <Badge tone="warning">Auto-submitted</Badge></>}</td>
                      <td data-label="Tab switches">{a.tabSwitches}</td>
                      <td data-label="Submitted">{a.submittedAt ? formatDate(a.submittedAt) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </>
  );
}
