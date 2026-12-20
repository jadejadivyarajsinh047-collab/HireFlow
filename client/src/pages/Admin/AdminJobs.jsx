import { useState } from 'react';
import { Briefcase } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import api, { errorMessage } from '../../services/api';
import PageHeader from '../../components/dashboard/PageHeader';
import Card from '../../components/dashboard/Card';
import DataState from '../../components/dashboard/DataState';
import EmptyState from '../../components/dashboard/EmptyState';
import Badge from '../../components/dashboard/Badge';
import Button from '../../components/common/Button';
import Field from '../../components/common/Field';
import FormAlert from '../../components/common/FormAlert';
import { formatDate } from '../../utils/format';

const TONE = { open: 'success', closed: 'danger', draft: 'neutral' };

export default function AdminJobs() {
  const [status, setStatus] = useState('');
  const { data, loading, error, reload } = useFetch('/admin/jobs', status ? { status } : undefined);
  const [msg, setMsg] = useState('');
  const toggle = async (j) => {
    const next = j.status === 'open' ? 'closed' : 'open';
    if (!window.confirm(`Set "${j.title}" to ${next}? The recruiter will be notified.`)) return;
    try { await api.patch(`/admin/jobs/${j._id}/status`, { status: next }); reload(); } catch (e) { setMsg(errorMessage(e)); }
  };
  return (
    <>
      <PageHeader title="Jobs" subtitle="Every job on the platform. Close anything that breaks the rules."
        actions={<Field as="select" aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option><option value="open">Open</option><option value="closed">Closed</option><option value="draft">Draft</option></Field>} />
      <FormAlert>{msg}</FormAlert>
      <DataState loading={loading} error={error}>
        <Card padded={false}>
          {(data?.jobs || []).length === 0 ? <EmptyState icon={Briefcase} title="No jobs" /> : (
            <div className="table-wrap"><table className="data-table">
              <thead><tr><th>Job</th><th>Recruiter</th><th>Posted</th><th>Applicants</th><th>Status</th><th /></tr></thead>
              <tbody>{data.jobs.map((j) => (
                <tr key={j._id}><td data-label="Job"><span className="strong">{j.title}</span><p className="muted small">{j.companyName}</p></td>
                  <td data-label="Recruiter">{j.recruiter?.name}<p className="muted small">{j.recruiter?.email}</p></td><td data-label="Posted">{formatDate(j.createdAt)}</td><td data-label="Applicants">{j.applicationsCount}</td>
                  <td data-label="Status"><Badge tone={TONE[j.status]}>{j.status}</Badge></td>
                  <td style={{ textAlign: 'right' }}>{j.status !== 'draft' && <Button size="sm" variant="outline" onClick={() => toggle(j)}>{j.status === 'open' ? 'Close' : 'Reopen'}</Button>}</td></tr>))}</tbody>
            </table></div>
          )}
        </Card>
      </DataState>
    </>
  );
}
