import { useState } from 'react';
import { Search, SearchX } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import PageHeader from '../../components/dashboard/PageHeader';
import DataState from '../../components/dashboard/DataState';
import EmptyState from '../../components/dashboard/EmptyState';
import JobCard from '../../components/dashboard/JobCard';
import Field from '../../components/common/Field';
import Button from '../../components/common/Button';

const EMPTY = { q: '', location: '', workMode: '', employmentType: '' };

export default function Jobs() {
  const [form, setForm] = useState(EMPTY);
  const [filters, setFilters] = useState(EMPTY);
  const [page, setPage] = useState(1);
  const params = { ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)), page, limit: 9 };
  const { data, loading, error } = useFetch('/jobs', params);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const submit = (e) => { e.preventDefault(); setPage(1); setFilters(form); };
  const reset = () => { setForm(EMPTY); setFilters(EMPTY); setPage(1); };

  return (
    <>
      <PageHeader title="Find jobs" subtitle="Search open roles and see how well your resume matches." />
      <form className="toolbar" onSubmit={submit}>
        <Field label="Keyword" placeholder="Title, company or skill" value={form.q} onChange={set('q')} />
        <Field label="Location" placeholder="City" value={form.location} onChange={set('location')} />
        <Field label="Work mode" as="select" value={form.workMode} onChange={set('workMode')}>
          <option value="">Any</option><option value="onsite">On-site</option><option value="hybrid">Hybrid</option><option value="remote">Remote</option>
        </Field>
        <Field label="Type" as="select" value={form.employmentType} onChange={set('employmentType')}>
          <option value="">Any</option><option value="full-time">Full-time</option><option value="part-time">Part-time</option>
          <option value="contract">Contract</option><option value="internship">Internship</option>
        </Field>
        <div className="row"><Button type="submit" icon={Search}>Search</Button><Button variant="ghost" onClick={reset}>Reset</Button></div>
      </form>

      <DataState loading={loading} error={error}>
        {data && (data.jobs.length === 0
          ? <EmptyState icon={SearchX} title="No jobs found" text="Try a different keyword or clear the filters." />
          : (
            <>
              <p className="muted small" style={{ marginBottom: 12 }}>{data.total} open job{data.total === 1 ? '' : 's'}</p>
              <div className="job-grid">
                {data.jobs.map((j) => <JobCard key={j._id} job={j} to={`/candidate/jobs/${j._id}`} />)}
              </div>
              {data.pages > 1 && (
                <div className="pager">
                  <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
                  <span className="muted">Page {page} of {data.pages}</span>
                  <Button variant="outline" size="sm" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</Button>
                </div>
              )}
            </>
          ))}
      </DataState>
    </>
  );
}
