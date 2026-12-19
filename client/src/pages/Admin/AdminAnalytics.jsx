import useFetch from '../../hooks/useFetch';
import PageHeader from '../../components/dashboard/PageHeader';
import Card from '../../components/dashboard/Card';
import DataState from '../../components/dashboard/DataState';
import { BarsChart, TrendChart } from '../../components/dashboard/Charts';

export default function AdminAnalytics() {
  const { data, loading, error } = useFetch('/admin/analytics');
  return (
    <>
      <PageHeader title="Platform analytics" subtitle="Growth and revenue over the last 30 days." />
      <DataState loading={loading} error={error}>
        {data && (
          <div className="stack">
            <div className="cols-2">
              <Card title="New users"><TrendChart data={data.signups} label="Users" /></Card>
              <Card title="Applications"><TrendChart data={data.applications} label="Applications" color="#142B3B" /></Card>
            </div>
            <div className="cols-2">
              <Card title="Commission earned (₹)"><TrendChart data={data.revenue} dataKey="rupees" label="₹" color="#16A37B" /></Card>
              <Card title="Most applied jobs">
                {data.topJobs.length === 0 ? <p className="muted">No jobs yet.</p> : <BarsChart layout="vertical" data={data.topJobs} xKey="title" yKey="applicationsCount" label="Applications" height={220} />}
              </Card>
            </div>
          </div>
        )}
      </DataState>
    </>
  );
}
