import { useState } from 'react';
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
import { formatDate } from '../../utils/format';

export default function Applications() {
  const { data, loading, error, reload } = useFetch('/applications/mine');
  const [msg, setMsg] = useState('');
  const [paying, setPaying] = useState(null);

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
                      <tr key={a._id}>
                        <td><Link className="strong" to={`/candidate/jobs/${a.job?._id}`}>{a.job?.title}</Link><p className="muted small">{a.job?.companyName} · {a.job?.location}</p></td>
                        <td>{formatDate(a.createdAt)}</td>
                        <td><ScoreBadge score={a.match?.score} />{a.aptitudeScore !== undefined && a.aptitudeScore !== null && <p className="muted small">Aptitude {a.aptitudeScore}%</p>}</td>
                        <td>{a.status === 'pending_payment' ? <Badge tone="warning">Awaiting payment</Badge> : <StageBadge stage={a.stage} />}</td>
                        <td style={{ textAlign: 'right' }}>
                          {a.status === 'pending_payment' && <Button size="sm" onClick={() => setPaying(a)}>Pay ₹{a.job?.applicationFee}</Button>}
                          {a.hasTest && a.stage === 'aptitude' && <Button to={`/candidate/test/${a._id}`} size="sm">Take test</Button>}
                          {!['selected', 'rejected'].includes(a.stage) && <Button variant="ghost" size="sm" onClick={() => withdraw(a._id)}>Withdraw</Button>}
                        </td>
                      </tr>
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
