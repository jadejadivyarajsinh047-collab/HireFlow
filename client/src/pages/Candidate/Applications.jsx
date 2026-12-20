import { Fragment, useState } from 'react';
import { Link } from 'react-router-dom';
import { Send } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import api, { errorMessage } from '../../services/api';
import PageHeader from '../../components/dashboard/PageHeader';
import Card from '../../components/dashboard/Card';
import DataState from '../../components/dashboard/DataState';
import EmptyState from '../../components/dashboard/EmptyState';
import StageBadge from '../../components/dashboard/StageBadge';
import ScoreBadge from '../../components/dashboard/ScoreBadge';
import Badge from '../../components/dashboard/Badge';
import Button from '../../components/common/Button';
import FormAlert from '../../components/common/FormAlert';
import PayModal from '../../components/payment/PayModal';
import PipelineSteps from '../../components/dashboard/PipelineSteps';
import { STAGE_LABEL, canJoinCall, formatDateTime, formatDate } from '../../utils/format';

export default function Applications() {
  const { data, loading, error, reload } = useFetch('/applications/mine');
  const [msg, setMsg] = useState('');
  const [paying, setPaying] = useState(null);
  const [openId, setOpenId] = useState(null);

  const withdraw = async (id) => {
    if (!window.confirm('Withdraw this application? This cannot be undone.')) return;
    try { await api.patch(`/applications/${id}/withdraw`); reload(); } catch (e) { setMsg(errorMessage(e)); }
  };

  return (
    <>
      <PageHeader title="My applications" subtitle="Track every application and its current stage." />
      <FormAlert>{msg}</FormAlert>
      <DataState loading={loading} error={error}>
        {data && (
          <Card padded={false}>
            {data.applications.length === 0 ? (
              <EmptyState icon={Send} title="You haven't applied anywhere yet" action={<Button to="/candidate/jobs" size="sm">Browse jobs</Button>} />
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead><tr><th>Job</th><th>Applied</th><th>Match</th><th>Stage</th><th /></tr></thead>
                  <tbody>
                    {data.applications.map((a) => (
                      <Fragment key={a._id}><tr>
                        <td><Link className="strong" to={`/candidate/jobs/${a.job?._id}`}>{a.job?.title}</Link><p className="muted small">{a.job?.companyName} · {a.job?.location}</p>
                          {a.status === 'active' && <PipelineSteps job={a.job} stage={a.stage} history={a.stageHistory} />}
                          <NextStep a={a} /></td>
                        <td>{formatDate(a.createdAt)}</td>
                        <td><ScoreBadge score={a.match?.score} />{a.aptitudeScore !== undefined && a.aptitudeScore !== null && <p className="muted small">Aptitude {a.aptitudeScore}%</p>}</td>
                        <td>{a.status === 'pending_payment' ? <Badge tone="warning">Awaiting payment</Badge> : <StageBadge stage={a.stage} />}</td>
                        <td style={{ textAlign: 'right' }}>
                          {a.status === 'pending_payment' && <Button size="sm" onClick={() => setPaying(a)}>Pay ₹{a.job?.applicationFee}</Button>}
                          <Button variant="ghost" size="sm" onClick={() => setOpenId(openId === a._id ? null : a._id)}>{openId === a._id ? 'Hide timeline' : 'Timeline'}</Button>
                          {!['selected', 'rejected'].includes(a.stage) && <Button variant="ghost" size="sm" onClick={() => withdraw(a._id)}>Withdraw</Button>}
                        </td>
                      </tr>
                      {openId === a._id && <tr><td colSpan={5}><ol className="timeline">{(a.stageHistory || []).map((h, i) => <li key={i}><strong>{STAGE_LABEL[h.stage] || h.stage}</strong><span className="muted small"> · {formatDateTime(h.at)}</span></li>)}</ol></td></tr>}
                      </Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        )}
      </DataState>
      {paying && <PayModal application={paying} job={paying.job} onClose={() => setPaying(null)} onPaid={() => { setPaying(null); reload(); }} />}
    </>
  );
}

// What the candidate should do next, decided by the stage the recruiter set.
function NextStep({ a }) {
  if (a.status !== 'active') return null;
  if (a.stage === 'aptitude') {
    return a.hasTest
      ? <div className="next-step"><span><strong>Aptitude test is ready.</strong> One attempt, timed.</span><Button to={`/candidate/test/${a._id}`} size="sm">Take test</Button></div>
      : <div className="next-step"><span>The recruiter has not set up the aptitude test yet. You'll be notified.</span></div>;
  }
  if (['technical', 'hr'].includes(a.stage)) {
    const iv = a.nextInterview;
    if (!iv) return <div className="next-step"><span>{STAGE_LABEL[a.stage]} round: the recruiter will schedule your video interview soon.</span></div>;
    return (
      <div className="next-step"><span><strong>{STAGE_LABEL[a.stage]} interview:</strong> {formatDateTime(iv.scheduledAt)} ({iv.durationMinutes} min)</span>
        {iv.mode === 'video' ? (canJoinCall({ ...iv, status: 'scheduled' }) ? <Button to={`/call/${iv._id}`} size="sm">Join video call</Button> : <span className="muted small">Call opens 15 min before</span>) : <span className="muted small">{iv.mode === 'phone' ? 'Phone call' : iv.location}</span>}</div>
    );
  }
  return null;
}
