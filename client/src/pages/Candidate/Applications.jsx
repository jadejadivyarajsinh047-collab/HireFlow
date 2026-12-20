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
import Button from '../../components/common/Button';
import FormAlert from '../../components/common/FormAlert';
import PipelineSteps from '../../components/dashboard/PipelineSteps';
import JoinMeeting from '../../components/dashboard/JoinMeeting';
import { STAGE_LABEL, formatDateTime, formatDate, interviewWhere } from '../../utils/format';

export default function Applications() {
  const { data, loading, error, reload } = useFetch('/applications/mine');
  const [msg, setMsg] = useState('');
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
                        <td data-label="Job"><Link className="strong" to={`/candidate/jobs/${a.job?._id}`}>{a.job?.title}</Link><p className="muted small">{a.job?.companyName} · {a.job?.location}</p>
                          {a.status === 'active' && <PipelineSteps job={a.job} stage={a.stage} history={a.stageHistory} />}
                          <NextStep a={a} /></td>
                        <td data-label="Applied">{formatDate(a.createdAt)}</td>
                        <td data-label="Match"><ScoreBadge score={a.match?.score} /></td>
                        <td data-label="Stage"><StageBadge stage={a.stage} /></td>
                        <td style={{ textAlign: 'right' }}>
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
    if (!iv) return <div className="next-step"><span>{STAGE_LABEL[a.stage]} round: the recruiter will schedule your interview soon.</span></div>;
    return (
      <div className="next-step"><span><strong>{STAGE_LABEL[a.stage]} interview:</strong> {formatDateTime(iv.scheduledAt)} ({iv.durationMinutes} min)</span>
        {iv.mode === 'video' ? <JoinMeeting interview={iv} /> : <span className="muted small">{interviewWhere(iv)}</span>}</div>
    );
  }
  return null;
}
