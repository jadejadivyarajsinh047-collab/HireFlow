import { useState } from 'react';
import { HelpCircle, Plus, Pencil, Trash2, Check } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import api, { errorMessage, fieldErrors } from '../../services/api';
import PageHeader from '../../components/dashboard/PageHeader';
import Card from '../../components/dashboard/Card';
import DataState from '../../components/dashboard/DataState';
import EmptyState from '../../components/dashboard/EmptyState';
import Badge from '../../components/dashboard/Badge';
import Modal from '../../components/dashboard/Modal';
import Button from '../../components/common/Button';
import Field from '../../components/common/Field';
import FormAlert from '../../components/common/FormAlert';

const SECTIONS = [['quantitative', 'Quantitative'], ['logical', 'Logical reasoning'], ['verbal', 'Verbal ability']];
const BLANK = { section: 'quantitative', text: '', options: ['', '', '', ''], correctIndex: 0, explanation: '', difficulty: 'medium' };

export default function QuestionBank() {
  const [section, setSection] = useState('');
  const { data, loading, error, reload } = useFetch('/recruiter/questions', section ? { section } : undefined);
  const [editing, setEditing] = useState(null);
  const [msg, setMsg] = useState('');

  const remove = async (q) => {
    if (!window.confirm('Delete this question?')) return;
    try { await api.delete(`/recruiter/questions/${q._id}`); reload(); } catch (e) { setMsg(errorMessage(e)); }
  };

  return (
    <>
      <PageHeader title="Question bank" subtitle="Tests draw random questions from this bank, so every candidate gets a different paper."
        actions={<Button icon={Plus} onClick={() => setEditing({ ...BLANK })}>Add question</Button>} />
      <FormAlert>{msg}</FormAlert>
      <div className="row" style={{ marginBottom: 16, gap: 8 }}>
        {[['', 'All'], ...SECTIONS].map(([k, label]) => (
          <Button key={k} size="sm" variant={section === k ? 'primary' : 'outline'} onClick={() => setSection(k)}>
            {label}{data && k && ` (${data.counts[k] || 0})`}
          </Button>
        ))}
      </div>
      <DataState loading={loading} error={error}>
        {data && (
          <Card padded={false}>
            {data.questions.length === 0 ? <EmptyState icon={HelpCircle} title="No questions yet" text="Add at least as many questions per section as you want on a test." /> : (
              <ul className="list">
                {data.questions.map((q) => (
                  <li key={q._id} className="list__item" style={{ alignItems: 'flex-start' }}>
                    <div style={{ minWidth: 0 }}>
                      <p className="strong">{q.text}</p>
                      <ol type="A" style={{ margin: '6px 0 0', paddingLeft: 20 }} className="muted">
                        {q.options.map((o, i) => <li key={i} style={i === q.correctIndex ? { color: 'var(--secondary-700)', fontWeight: 600 } : undefined}>{o}</li>)}
                      </ol>
                      <div className="row" style={{ marginTop: 8, gap: 6 }}><Badge tone="info">{q.section}</Badge><Badge>{q.difficulty}</Badge></div>
                    </div>
                    <div className="row" style={{ gap: 4, flex: 'none' }}>
                      <Button variant="ghost" size="sm" icon={Pencil} aria-label="Edit question" onClick={() => setEditing({ ...q, explanation: q.explanation || '' })} />
                      <Button variant="ghost" size="sm" icon={Trash2} aria-label="Delete question" onClick={() => remove(q)} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )}
      </DataState>
      {editing && <QuestionModal initial={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
    </>
  );
}

function QuestionModal({ initial, onClose, onSaved }) {
  const [q, setQ] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [errors, setErrors] = useState({});
  const setOpt = (i, v) => setQ((x) => ({ ...x, options: x.options.map((o, j) => (j === i ? v : o)) }));
  const addOpt = () => q.options.length < 6 && setQ((x) => ({ ...x, options: [...x.options, ''] }));
  const delOpt = (i) => q.options.length > 2 && setQ((x) => ({ ...x, options: x.options.filter((_, j) => j !== i), correctIndex: x.correctIndex === i ? 0 : x.correctIndex > i ? x.correctIndex - 1 : x.correctIndex }));

  const save = async () => {
    setBusy(true); setErr(''); setErrors({});
    const body = { section: q.section, text: q.text, options: q.options, correctIndex: q.correctIndex, difficulty: q.difficulty, explanation: q.explanation || undefined };
    try { if (q._id) await api.put(`/recruiter/questions/${q._id}`, body); else await api.post('/recruiter/questions', body); onSaved(); }
    catch (e) { setErrors(fieldErrors(e)); setErr(errorMessage(e)); setBusy(false); }
  };

  return (
    <Modal title={q._id ? 'Edit question' : 'Add question'} onClose={onClose}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={save} loading={busy}>Save</Button></>}>
      <FormAlert>{err}</FormAlert>
      <div className="form-grid">
        <Field label="Section" as="select" value={q.section} onChange={(e) => setQ({ ...q, section: e.target.value })}>{SECTIONS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Field>
        <Field label="Difficulty" as="select" value={q.difficulty} onChange={(e) => setQ({ ...q, difficulty: e.target.value })}><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></Field>
        <Field className="span-2" label="Question" as="textarea" rows={3} value={q.text} onChange={(e) => setQ({ ...q, text: e.target.value })} error={errors.text} />
      </div>
      <div>
        <p className="strong" style={{ marginBottom: 8 }}>Options <span className="muted small">(tick the correct one)</span></p>
        <div className="stack" style={{ gap: 8 }}>
          {q.options.map((o, i) => (
            <div key={i} className="row" style={{ flexWrap: 'nowrap' }}>
              <button type="button" className={`correct-tick ${q.correctIndex === i ? 'is-on' : ''}`} onClick={() => setQ({ ...q, correctIndex: i })} aria-label={`Mark option ${i + 1} correct`} aria-pressed={q.correctIndex === i}><Check size={14} /></button>
              <input className="field__control" style={{ flex: 1 }} aria-label={`Option ${i + 1}`} value={o} onChange={(e) => setOpt(i, e.target.value)} />
              {q.options.length > 2 && <Button variant="ghost" size="sm" icon={Trash2} aria-label="Remove option" onClick={() => delOpt(i)} />}
            </div>
          ))}
        </div>
        {(errors['options'] || errors.correctIndex) && <p className="field__error">{errors.options || errors.correctIndex}</p>}
        {q.options.length < 6 && <Button variant="ghost" size="sm" icon={Plus} onClick={addOpt} style={{ marginTop: 8 }}>Add option</Button>}
      </div>
      <Field label="Explanation (optional, for your reference)" as="textarea" rows={2} value={q.explanation} onChange={(e) => setQ({ ...q, explanation: e.target.value })} />
    </Modal>
  );
}
