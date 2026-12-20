import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, PlusCircle } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import api, { errorMessage } from '../../services/api';
import PageHeader from '../../components/dashboard/PageHeader';
import Card from '../../components/dashboard/Card';
import DataState from '../../components/dashboard/DataState';
import EmptyState from '../../components/dashboard/EmptyState';
import Badge from '../../components/dashboard/Badge';
import Button from '../../components/common/Button';
import FormAlert from '../../components/common/FormAlert';
import { formatDate } from '../../utils/format';

const TONE = { open: 'success', closed: 'danger', draft: 'neutral' };

export default function MyJobs() {
  const { data, loading, error, reload } = useFetch('/recruiter/jobs');
  const [msg, setMsg] = useState('');

  const act = async (fn) => { setMsg(''); try { await fn(); reload(); } catch (e) { setMsg(errorMessage(e)); } };
  const toggle = (j) => act(() => api.patch(`/recruiter/jobs/${j._id}/status`, { status: j.status === 'open' ? 'closed' : 'open' }));
  const clone = (j) => act(() => api.post(`/recruiter/jobs/${j._id}/clone`));
  const remove = (j) => window.confirm(`Delete "${j.title}"?`) && act(() => api.delete(`/recruiter/jobs/${j._id}`));

  return (
    <>
      <PageHeader title="My jobs" subtitle="Manage your postings and review applicants." actions={<Button to="/recruiter/jobs/new" icon={PlusCircle}>Post a job</Button>} />
      <FormAlert>{msg}</FormAlert>
      <DataState loading={loading} error={error}>
        {data && (
          <Card padded={false}>
            {data.jobs.length === 0 ? (
              <EmptyState icon={Briefcase} title="No jobs posted yet" text="Post your first job to start receiving ranked applicants." action={<Button to="/recruiter/jobs/new" size="sm">Post a job</Button>} />
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead><tr><th>Job</th><th>Status</th><th>Applicants</th><th>Shortlisted</th><th>Posted</th><th /></tr></thead>
                  <tbody>
                    {data.jobs.map((j) => (
                      <tr key={j._id}>
                        <td data-label="Job"><Link className="strong" to={`/recruiter/jobs/${j._id}/applicants`}>{j.title}</Link><p className="muted small">{j.location}</p></td>
                        <td data-label="Status"><Badge tone={TONE[j.status]}>{j.status}</Badge></td>
                        <td data-label="Applicants">{j.applicants}</td>
                        <td data-label="Shortlisted">{j.shortlisted}</td>
                        <td data-label="Posted">{formatDate(j.createdAt)}</td>
                        <td>
                          <div className="row" style={{ gap: 4, justifyContent: 'flex-end' }}>
                            <Button to={`/recruiter/jobs/${j._id}/process`} size="sm">Hiring process</Button>
                            <Button to={`/recruiter/jobs/${j._id}/applicants`} variant="outline" size="sm">Applicants</Button>
                            <Button to={`/recruiter/jobs/${j._id}/test`} variant="ghost" size="sm">Test</Button>
                            <Button to={`/recruiter/jobs/${j._id}/edit`} variant="ghost" size="sm">Edit</Button>
                            <Button variant="ghost" size="sm" onClick={() => clone(j)}>Clone</Button>
                            <Button variant="ghost" size="sm" onClick={() => toggle(j)}>{j.status === 'open' ? 'Close' : 'Reopen'}</Button>
                            <Button variant="ghost" size="sm" onClick={() => remove(j)}>Delete</Button>
                          </div>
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
    </>
  );
}
