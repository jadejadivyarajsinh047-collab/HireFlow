import { useState } from 'react';
import { ScrollText } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import PageHeader from '../../components/dashboard/PageHeader';
import Card from '../../components/dashboard/Card';
import DataState from '../../components/dashboard/DataState';
import EmptyState from '../../components/dashboard/EmptyState';
import Button from '../../components/common/Button';
import Field from '../../components/common/Field';
import { formatDateTime } from '../../utils/format';

const GROUPS = ['', 'auth', 'application', 'job', 'interview', 'admin'];

export default function Activity() {
  const [page, setPage] = useState(1);
  const [action, setAction] = useState('');
  const { data, loading, error } = useFetch('/admin/activity', { page, ...(action ? { action } : {}) });
  return (
    <>
      <PageHeader title="Activity log" subtitle="Who did what, newest first."
        actions={<Field as="select" aria-label="Filter by type" value={action} onChange={(e) => { setAction(e.target.value); setPage(1); }}>{GROUPS.map((g) => <option key={g} value={g}>{g || 'All activity'}</option>)}</Field>} />
      <DataState loading={loading} error={error}>
        {data && (
          <Card padded={false}>
            {data.items.length === 0 ? <EmptyState icon={ScrollText} title="No activity" /> : (
              <div className="table-wrap"><table className="data-table">
                <thead><tr><th>When</th><th>Who</th><th>Action</th><th>IP</th></tr></thead>
                <tbody>{data.items.map((r) => <tr key={r._id}><td data-label="When">{formatDateTime(r.createdAt)}</td><td data-label="Who">{r.actor?.name || 'System'} <span className="muted small">{r.actorRole}</span></td><td data-label="Action" className="strong">{r.action}</td><td data-label="IP" className="muted small">{r.ip}</td></tr>)}</tbody>
              </table></div>
            )}
            <div className="pager">
              <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
              <span className="muted small">Page {data.page} of {data.pages}</span>
              <Button size="sm" variant="outline" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</Button>
            </div>
          </Card>
        )}
      </DataState>
    </>
  );
}
