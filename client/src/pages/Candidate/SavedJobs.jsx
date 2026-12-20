import { Bookmark } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import PageHeader from '../../components/dashboard/PageHeader';
import DataState from '../../components/dashboard/DataState';
import EmptyState from '../../components/dashboard/EmptyState';
import JobCard from '../../components/dashboard/JobCard';
import Button from '../../components/common/Button';

export default function SavedJobs() {
  const { data, loading, error } = useFetch('/saved-jobs');
  return (
    <>
      <PageHeader title="Saved jobs" subtitle="Jobs you bookmarked to apply to later." />
      <DataState loading={loading} error={error}>
        {data && (data.jobs.length === 0
          ? <EmptyState icon={Bookmark} title="No saved jobs" text="Use Save on a job page to keep it here." action={<Button to="/candidate/jobs" size="sm">Browse jobs</Button>} />
          : <div className="job-grid">{data.jobs.map((j) => <JobCard key={j._id} job={j} to={`/candidate/jobs/${j._id}`} />)}</div>)}
      </DataState>
    </>
  );
}
