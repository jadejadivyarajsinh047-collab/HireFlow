import { Link } from 'react-router-dom';
import { Send, Loader, Trophy, UserCheck, Briefcase } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import { useAuth } from '../../context/AuthContext';
import PageHeader from '../../components/dashboard/PageHeader';
import StatCard from '../../components/dashboard/StatCard';
import Card from '../../components/dashboard/Card';
import DataState from '../../components/dashboard/DataState';
import EmptyState from '../../components/dashboard/EmptyState';
import StageBadge from '../../components/dashboard/StageBadge';
import JobCard from '../../components/dashboard/JobCard';
import Button from '../../components/common/Button';
import { timeAgo } from '../../utils/format';

export default function CandidateDashboard() {
  const { user } = useAuth();
  const { data, loading, error } = useFetch('/candidate/dashboard');
  const s = data?.stats;

  return (
    <>
      <PageHeader title={`Hello, ${user.name.split(' ')[0]}`} subtitle="Here is where your job search stands."
        actions={<Button to="/candidate/jobs" icon={Briefcase}>Find jobs</Button>} />
      <DataState loading={loading} error={error}>
        {data && (
          <div className="stack">
            <div className="grid-stats">
              <StatCard label="Applications" value={s.total} icon={Send} />
              <StatCard label="In progress" value={s.inProgress} icon={Loader} />
              <StatCard label="Selected" value={s.selected} icon={Trophy} />
              <StatCard label="Profile complete" value={`${s.completeness}%`} icon={UserCheck} />
            </div>
            {s.completeness < 100 && (
              <Card>
                <div className="row row--between">
                  <div style={{ flex: 1, minWidth: 220 }}>
                    <p className="strong">Complete your profile to improve your match scores</p>
                    <div className="bar" style={{ margin: '10px 0 0' }}><span style={{ width: `${s.completeness}%` }} /></div>
                  </div>
                  <Button to="/candidate/profile" variant="outline" size="sm">Update profile</Button>
                </div>
              </Card>
            )}
            <div className="cols-2">
              <Card title="Recent applications" action={<Link className="link small" to="/candidate/applications">View all</Link>} padded={false}>
                {data.recent.length === 0 ? (
                  <EmptyState icon={Send} title="No applications yet" text="Browse open roles and apply with your resume." action={<Button to="/candidate/jobs" size="sm">Browse jobs</Button>} />
                ) : (
                  <ul className="list">
                    {data.recent.map((a) => (
                      <li key={a._id} className="list__item">
                        <div><p className="strong">{a.job?.title}</p><p className="muted small">{a.job?.companyName} · {timeAgo(a.createdAt)}</p></div>
                        <StageBadge stage={a.stage} />
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
              <Card title="Jobs that fit your skills">
                {data.recommended.length === 0 ? <p className="muted">No open jobs right now.</p> : (
                  <div className="stack">
                    {data.recommended.slice(0, 3).map((j) => <JobCard key={j._id} job={j} fit={j.fit} to={`/candidate/jobs/${j._id}`} />)}
                  </div>
                )}
              </Card>
            </div>
          </div>
        )}
      </DataState>
    </>
  );
}
