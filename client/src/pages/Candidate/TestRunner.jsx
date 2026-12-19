import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Clock, XCircle } from 'lucide-react';
import api, { errorMessage } from '../../services/api';
import Logo from '../../components/common/Logo';
import Button from '../../components/common/Button';
import FormAlert from '../../components/common/FormAlert';
import Modal from '../../components/dashboard/Modal';
import DataState from '../../components/dashboard/DataState';
import './TestRunner.css';

const SECTION_LABEL = { quantitative: 'Quantitative', logical: 'Logical reasoning', verbal: 'Verbal ability' };
const fmt = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

export default function TestRunner() {
  const { applicationId } = useParams();
  const [info, setInfo] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [paper, setPaper] = useState(null); // present while the test is running
  const [result, setResult] = useState(null);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    api.get(`/applications/${applicationId}/test`)
      .then(({ data }) => { setInfo(data); if (data.attempt && data.attempt.status !== 'in_progress') setResult(data.attempt.result); })
      .catch((e) => setError(errorMessage(e)))
      .finally(() => setLoading(false));
  }, [applicationId]);

  const start = async () => {
    setStarting(true); setError('');
    try {
      const { data } = await api.post(`/applications/${applicationId}/test/start`);
      if (data.finished) setResult(data.result); else setPaper(data);
    } catch (e) { setError(errorMessage(e)); } finally { setStarting(false); }
  };

  const finish = useCallback((res) => { setPaper(null); setResult(res); }, []);

  return (
    <div className="tr">
      <header className="tr__top"><Logo to="/candidate" /><span className="muted">Aptitude test</span></header>
      <main className="tr__main">
        <DataState loading={loading} error={!info && error}>
          {info && result && <Result info={info} result={result} />}
          {info && !result && !paper && <Intro info={info} onStart={start} starting={starting} error={error} resumed={info.attempt?.status === 'in_progress'} />}
          {paper && !result && <Runner paper={paper} onFinish={finish} />}
        </DataState>
      </main>
    </div>
  );
}

function Intro({ info, onStart, starting, error, resumed }) {
  const t = info.test;
  const canOpen = info.canStart || resumed;
  return (
    <div className="tr__card">
      <h1>{t.title}</h1>
      <p className="muted">{info.job?.title} at {info.job?.companyName}</p>
      <ul className="tr__rules">
        <li><strong>{t.totalQuestions} questions</strong> in {t.sections.map((s) => SECTION_LABEL[s.section]).join(', ')}</li>
        <li><strong>{t.durationMinutes} minutes</strong>. The timer runs on our server and keeps running if you close the page.</li>
        <li>Each correct answer earns {t.marksPerQuestion} mark{t.marksPerQuestion === 1 ? '' : 's'}{t.negativeMarking > 0 ? `; each wrong answer loses ${t.negativeMarking}` : ''}. Skipped questions score nothing.</li>
        <li>Pass mark: {t.cutoffPercent}%.</li>
        <li>You can only attempt this test <strong>once</strong>.</li>
        <li>Stay on this tab. Leaving it more than {t.maxTabSwitches} time{t.maxTabSwitches === 1 ? '' : 's'} submits your test automatically.</li>
      </ul>
      <FormAlert>{error}</FormAlert>
      {canOpen ? <Button size="lg" onClick={onStart} loading={starting}>{resumed ? 'Resume test' : 'Start test'}</Button>
        : <FormAlert>{info.stage === 'aptitude' ? 'This test is not available.' : 'This test opens when the recruiter moves your application to the Aptitude stage.'}</FormAlert>}
      <p><Link className="link" to="/candidate/applications">Back to my applications</Link></p>
    </div>
  );
}

function Runner({ paper, onFinish }) {
  const { attempt, test, questions } = paper;
  const offset = useRef(new Date(paper.serverTime).getTime() - Date.now()).current; // server clock minus local clock
  const deadline = new Date(attempt.expiresAt).getTime();
  const [answers, setAnswers] = useState(paper.answers || {});
  const [idx, setIdx] = useState(0);
  const [left, setLeft] = useState(deadline - (Date.now() + offset));
  const [warn, setWarn] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const done = useRef(false);

  const submit = useCallback(async () => {
    if (done.current) return;
    done.current = true; setBusy(true);
    try {
      const { data } = await api.post(`/attempts/${attempt._id}/submit`);
      onFinish(data.result);
    } catch (e) { done.current = false; setBusy(false); setWarn(errorMessage(e)); }
  }, [attempt._id, onFinish]);

  // countdown; submits when it hits zero
  useEffect(() => {
    const t = setInterval(() => {
      const remaining = deadline - (Date.now() + offset);
      setLeft(remaining);
      if (remaining <= 0) { clearInterval(t); submit(); }
    }, 500);
    return () => clearInterval(t);
  }, [deadline, offset, submit]);

  // tab-switch detection
  useEffect(() => {
    const onHide = async () => {
      if (document.visibilityState !== 'hidden' || done.current) return;
      try {
        const { data } = await api.post(`/attempts/${attempt._id}/tab-switch`);
        if (data.finished) { done.current = true; onFinish(data.result); return; }
        setWarn(`You left the test tab (${data.tabSwitches} of ${data.max} allowed). Leaving again may submit your test automatically.`);
      } catch { /* ignore */ }
    };
    document.addEventListener('visibilitychange', onHide);
    const beforeUnload = (e) => { if (!done.current) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', beforeUnload);
    return () => { document.removeEventListener('visibilitychange', onHide); window.removeEventListener('beforeunload', beforeUnload); };
  }, [attempt._id, onFinish]);

  const choose = async (qid, selected) => {
    const prev = answers[qid];
    const next = prev === selected ? undefined : selected; // click again to clear
    setAnswers((a) => { const c = { ...a }; if (next === undefined) delete c[qid]; else c[qid] = next; return c; });
    try { await api.post(`/attempts/${attempt._id}/answer`, { question: qid, selected: next === undefined ? null : next }); }
    catch (e) {
      if (e.response?.data?.finished) { done.current = true; onFinish(e.response.data.result); return; }
      setAnswers((a) => { const c = { ...a }; if (prev === undefined) delete c[qid]; else c[qid] = prev; return c; });
      setWarn(errorMessage(e, 'Could not save that answer. Check your connection.'));
    }
  };

  const q = questions[idx];
  const answered = Object.keys(answers).length;
  const low = left < 60000;

  return (
    <div className="tr__run">
      <div className="tr__bar">
        <strong>{test.title}</strong>
        <span className={`tr__timer ${low ? 'is-low' : ''}`}><Clock size={16} aria-hidden /> {fmt(left)}</span>
      </div>
      {warn && <div className="tr__warn" role="alert"><AlertTriangle size={16} aria-hidden /> {warn}</div>}
      <div className="tr__layout">
        <section className="tr__q">
          <p className="tr__section">{SECTION_LABEL[q.section]} · Question {idx + 1} of {questions.length}</p>
          <h2>{q.text}</h2>
          <div className="tr__opts" role="radiogroup" aria-label="Answer options">
            {q.options.map((o, i) => (
              <button key={i} role="radio" aria-checked={answers[q._id] === i} className={`tr__opt ${answers[q._id] === i ? 'is-picked' : ''}`} onClick={() => choose(q._id, i)}>
                <span className="tr__letter">{String.fromCharCode(65 + i)}</span>{o}
              </button>
            ))}
          </div>
          <p className="muted small">Select an option again to clear your answer.</p>
          <div className="row row--between" style={{ marginTop: 18 }}>
            <Button variant="outline" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>Previous</Button>
            {idx < questions.length - 1
              ? <Button onClick={() => setIdx(idx + 1)}>Next</Button>
              : <Button variant="accent" onClick={() => setConfirm(true)}>Review and submit</Button>}
          </div>
        </section>
        <aside className="tr__nav">
          <p className="strong">{answered} of {questions.length} answered</p>
          <div className="tr__grid">
            {questions.map((x, i) => (
              <button key={x._id} onClick={() => setIdx(i)} aria-label={`Question ${i + 1}${answers[x._id] !== undefined ? ', answered' : ''}`}
                className={`tr__dot ${i === idx ? 'is-current' : ''} ${answers[x._id] !== undefined ? 'is-done' : ''}`}>{i + 1}</button>
            ))}
          </div>
          <Button variant="accent" onClick={() => setConfirm(true)} style={{ width: '100%' }}>Submit test</Button>
        </aside>
      </div>
      {confirm && (
        <Modal title="Submit your test?" onClose={() => !busy && setConfirm(false)}
          footer={<><Button variant="ghost" onClick={() => setConfirm(false)} disabled={busy}>Keep working</Button><Button variant="accent" loading={busy} onClick={submit}>Submit now</Button></>}>
          <p>You answered <strong>{answered}</strong> of <strong>{questions.length}</strong> questions.{questions.length - answered > 0 && ` ${questions.length - answered} will score nothing.`}</p>
          <p className="muted">You cannot retake this test after submitting.</p>
        </Modal>
      )}
    </div>
  );
}

function Result({ info, result }) {
  const ok = result.passed;
  return (
    <div className="tr__card">
      <div className={`tr__badge ${ok ? 'is-pass' : 'is-fail'}`}>{ok ? <CheckCircle2 size={28} /> : <XCircle size={28} />}</div>
      <h1>{result.percent}%</h1>
      <p className="muted">{ok ? 'You cleared the cutoff.' : `Below the ${info.test.cutoffPercent}% cutoff.`} The recruiter will review your result and update your application.</p>
      <div className="tr__stats">
        <div><strong>{result.correct}</strong><span>Correct</span></div>
        <div><strong>{result.wrong}</strong><span>Wrong</span></div>
        <div><strong>{result.unanswered}</strong><span>Skipped</span></div>
        <div><strong>{result.score}/{result.maxScore}</strong><span>Marks</span></div>
      </div>
      <table className="data-table">
        <thead><tr><th>Section</th><th>Correct</th><th>Marks</th></tr></thead>
        <tbody>{Object.entries(result.sections || {}).map(([k, s]) => <tr key={k}><td>{SECTION_LABEL[k] || k}</td><td>{s.correct} / {s.correct + s.wrong + s.unanswered}</td><td>{s.score} / {s.max}</td></tr>)}</tbody>
      </table>
      <Button to="/candidate/applications">Back to my applications</Button>
    </div>
  );
}
