import { Users, Briefcase, Send } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import PageHeader from '../../components/dashboard/PageHeader';
import StatCard from '../../components/dashboard/StatCard';
import Card from '../../components/dashboard/Card';
import DataState from '../../components/dashboard/DataState';
import { timeAgo } from '../../utils/format';

export default function AdminDashboard() {
  const { data, loading, error } = useFetch('/admin/dashboard');
  return (
    <>
      <PageHeader title="Platform overview" subtitle="Users, jobs and recent activity." />
      <DataState loading={loading} error={error}>
        {data && (
          <div className="stack">
            <div className="grid-stats">
              <StatCard label="Users" value={data.stats.users} icon={Users} hint={`${data.roles.candidate || 0} candidates · ${data.roles.recruiter || 0} recruiters`} />
              <StatCard label="Open jobs" value={data.stats.openJobs} icon={Briefcase} />
              <StatCard label="Active applications" value={data.stats.applications} icon={Send} />
            </div>
            <Card title="Recent activity" padded={false}>
              {data.recent.length === 0 ? <p className="muted" style={{ padding: 18 }}>No activity yet.</p> : (
                <ul className="list">
                  {data.recent.map((r) => (
                    <li key={r._id} className="list__item">
                      <div><p className="strong">{r.action}</p><p className="muted small">{r.actor?.name || 'System'} {r.actorRole ? `(${r.actorRole})` : ''}</p></div>
                      <span className="muted small">{timeAgo(r.createdAt)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        )}
      </DataState>
    </>
  );
}
