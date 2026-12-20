import { useState } from 'react';
import useFetch from '../../hooks/useFetch';
import api, { errorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import PageHeader from '../../components/dashboard/PageHeader';
import Card from '../../components/dashboard/Card';
import DataState from '../../components/dashboard/DataState';
import Badge from '../../components/dashboard/Badge';
import Button from '../../components/common/Button';
import Field from '../../components/common/Field';
import FormAlert from '../../components/common/FormAlert';
import { formatDate } from '../../utils/format';

export default function Users() {
  const { user: me } = useAuth();
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [applied, setApplied] = useState({});
  const { data, loading, error, reload } = useFetch('/admin/users', applied);
  const [msg, setMsg] = useState('');

  const toggle = async (u) => {
    setMsg('');
    try { await api.patch(`/admin/users/${u._id}/active`, { isActive: !u.isActive }); reload(); } catch (e) { setMsg(errorMessage(e)); }
  };

  return (
    <>
      <PageHeader title="Users" subtitle="Search accounts and deactivate access when needed." />
      <form className="toolbar" style={{ gridTemplateColumns: '2fr 1fr auto' }} onSubmit={(e) => { e.preventDefault(); setApplied({ ...(q && { q }), ...(role && { role }) }); }}>
        <Field label="Search" placeholder="Name or email" value={q} onChange={(e) => setQ(e.target.value)} />
        <Field label="Role" as="select" value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="">All</option><option value="candidate">Candidates</option><option value="recruiter">Recruiters</option><option value="admin">Admins</option>
        </Field>
        <Button type="submit">Filter</Button>
      </form>
      <FormAlert>{msg}</FormAlert>
      <DataState loading={loading} error={error}>
        {data && (
          <Card padded={false}>
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>User</th><th>Role</th><th>Status</th><th>Joined</th><th /></tr></thead>
                <tbody>
                  {data.users.map((u) => (
                    <tr key={u._id}>
                      <td data-label="User"><p className="strong">{u.name}</p><p className="muted small">{u.email}</p></td>
                      <td data-label="Role" style={{ textTransform: 'capitalize' }}>{u.role}</td>
                      <td data-label="Status"><Badge tone={u.isActive ? 'success' : 'danger'}>{u.isActive ? 'Active' : 'Deactivated'}</Badge></td>
                      <td data-label="Joined">{formatDate(u.createdAt)}</td>
                      <td style={{ textAlign: 'right' }}>{u._id !== me._id && <Button variant="outline" size="sm" onClick={() => toggle(u)}>{u.isActive ? 'Deactivate' : 'Reactivate'}</Button>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </DataState>
    </>
  );
}
