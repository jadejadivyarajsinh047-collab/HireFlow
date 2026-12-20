import { Link } from 'react-router-dom';
import { Briefcase, Users, GitBranch, Trophy, PlusCircle } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import useFetch from '../../hooks/useFetch';
import PageHeader from '../../components/dashboard/PageHeader';
import StatCard from '../../components/dashboard/StatCard';
import Card from '../../components/dashboard/Card';
import DataState from '../../components/dashboard/DataState';
import ScoreBadge from '../../components/dashboard/ScoreBadge';
import Button from '../../components/common/Button';
import { STAGES, STAGE_LABEL } from '../../utils/format';

export default function RecruiterDashboard() {
  const { data, loading, error } = useFetch('/recruiter/dashboard');
  const s = data?.stats;
  const funnel = data ? STAGES.map((k) => ({ stage: STAGE_LABEL[k], count: data.byStage[k] || 0 })) : [];

  return (
    <>
      <PageHeader title="Recruiter dashboard" subtitle="Your hiring pipeline at a glance." actions={<Button to="/recruiter/jobs/new" icon={PlusCircle}>Post a job</Button>} />
      <DataState loading={loading} error={error}>
        {data && (
          <div className="stack">
            <div className="grid-stats">
              <StatCard label="Open jobs" value={s.openJobs} icon={Briefcase} hint={`${s.totalJobs} total`} />
              <StatCard label="Applicants" value={s.applicants} icon={Users} />
              <StatCard label="In pipeline" value={s.inPipeline} icon={GitBranch} />
              <StatCard label="Selected" value={s.hired} icon={Trophy} />
            </div>
            <div className="cols-2">
              <Card title="Pipeline by stage">
                <div style={{ height: 260 }}>
                  <ResponsiveContainer>
                    <BarChart data={funnel} margin={{ top: 8, right: 8, left: -20, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5eae7" vertical={false} />
                      <XAxis dataKey="stage" tick={{ fontSize: 11 }} interval={0} angle={-40} textAnchor="end" height={70} tickMargin={6} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="count" name="Candidates" fill="#16a37b" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
              <Card title="Top new applicants" padded={false}>
                {data.topNew.length === 0 ? <p className="muted" style={{ padding: 18 }}>No new applicants to review.</p> : (
                  <ul className="list">
                    {data.topNew.map((a) => (
                      <li key={a._id} className="list__item">
                        <div><p className="strong">{a.candidate?.name}</p><p className="muted small">{a.job?.title}</p></div>
                        <ScoreBadge score={a.match?.score} />
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>
            <Card title="Applications, last 14 days" action={<Link className="link small" to="/recruiter/jobs">Manage jobs</Link>}>
              {data.trend.length === 0 ? <p className="muted">No applications in the last 14 days.</p> : (
                <div style={{ height: 200 }}>
                  <ResponsiveContainer>
                    <LineChart data={data.trend.map((t) => ({ day: t._id.slice(5), n: t.n }))} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5eae7" vertical={false} />
                      <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="n" name="Applications" stroke="#142b3b" strokeWidth={2} dot={{ r: 3 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>
          </div>
        )}
      </DataState>
    </>
  );
}
