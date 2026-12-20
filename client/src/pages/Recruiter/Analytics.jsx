import { BarChart3, Clock, Target, UserCheck } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import PageHeader from '../../components/dashboard/PageHeader';
import StatCard from '../../components/dashboard/StatCard';
import Card from '../../components/dashboard/Card';
import DataState from '../../components/dashboard/DataState';
import { BarsChart, TrendChart } from '../../components/dashboard/Charts';
import { STAGE_LABEL } from '../../utils/format';

export default function RecruiterAnalytics() {
  const { data, loading, error } = useFetch('/recruiter/analytics');
  const t = data?.totals;
  return (
    <>
      <PageHeader title="Hiring analytics" subtitle="How your pipeline is performing across all your jobs." />
      <DataState loading={loading} error={error}>
        {data && (
          <div className="stack">
            <div className="grid-stats">
              <StatCard label="Applicants" value={t.applicants} icon={BarChart3} />
              <StatCard label="Hired" value={t.hired} icon={UserCheck} hint={`${t.hireRate}% of applicants`} />
              <StatCard label="Avg match score" value={`${t.avgMatch}%`} icon={Target} hint={t.avgAptitude === null ? 'No aptitude results yet' : `Avg aptitude ${t.avgAptitude}%`} />
              <StatCard label="Avg time to hire" value={t.avgDaysToHire === null ? '—' : `${t.avgDaysToHire} days`} icon={Clock} />
            </div>
            <div className="cols-2">
              <Card title="Hiring funnel (reached each stage)">
                {t.applicants === 0 ? <p className="muted">No applicants yet.</p> : <BarsChart layout="vertical" data={data.funnel.map((f) => ({ ...f, name: STAGE_LABEL[f.stage] }))} xKey="name" yKey="count" label="Candidates" color="#16A37B" height={260} />}
              </Card>
              <Card title="Applications, last 30 days"><TrendChart data={data.trend} label="Applications" /></Card>
            </div>
            <Card title="Top jobs by applicants">
              {data.perJob.length === 0 ? <p className="muted">No data yet.</p> : (
                <div className="table-wrap"><table className="data-table">
                  <thead><tr><th>Job</th><th>Applicants</th><th>Hired</th><th>Avg match</th></tr></thead>
                  <tbody>{data.perJob.map((j) => <tr key={j.job}><td data-label="Job" className="strong">{j.job}</td><td data-label="Applicants">{j.applicants}</td><td data-label="Hired">{j.hired}</td><td data-label="Avg match">{j.avgMatch}%</td></tr>)}</tbody>
                </table></div>
              )}
            </Card>
          </div>
        )}
      </DataState>
    </>
  );
}
