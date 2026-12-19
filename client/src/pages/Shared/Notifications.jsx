import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Trash2 } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import api from '../../services/api';
import PageHeader from '../../components/dashboard/PageHeader';
import Card from '../../components/dashboard/Card';
import DataState from '../../components/dashboard/DataState';
import EmptyState from '../../components/dashboard/EmptyState';
import Button from '../../components/common/Button';
import { timeAgo } from '../../utils/format';

export default function Notifications() {
  const [unreadOnly, setUnreadOnly] = useState(false);
  const { data, loading, error, reload } = useFetch('/notifications/all', unreadOnly ? { unread: 'true' } : undefined);
  const items = data?.notifications || [];
  const markAll = async () => { await api.patch('/notifications/read').catch(() => {}); reload(); };
  const open = (n) => { if (!n.read) api.patch(`/notifications/${n._id}/read`).then(reload).catch(() => {}); };
  const remove = async (n) => { await api.delete(`/notifications/${n._id}`).catch(() => {}); reload(); };
  return (
    <>
      <PageHeader title="Notifications" subtitle="Everything that happened on your account."
        actions={<><Button variant="outline" size="sm" onClick={() => setUnreadOnly((v) => !v)}>{unreadOnly ? 'Show all' : 'Unread only'}</Button><Button size="sm" onClick={markAll}>Mark all read</Button></>} />
      <DataState loading={loading} error={error}>
        <Card padded={false}>
          {items.length === 0 ? <EmptyState icon={Bell} title="Nothing here" text="You're all caught up." /> : (
            <ul className="list">{items.map((n) => (
              <li key={n._id} className={`list__item ${n.read ? '' : 'is-unread'}`}>
                <div>
                  {n.link ? <Link to={n.link} onClick={() => open(n)} className="strong">{n.title}</Link> : <p className="strong" onClick={() => open(n)}>{n.title}</p>}
                  {n.message && <p className="muted small">{n.message}</p>}
                </div>
                <div className="row"><span className="muted small">{timeAgo(n.createdAt)}</span>
                  <button className="icon-btn" aria-label="Delete notification" onClick={() => remove(n)}><Trash2 size={15} /></button></div>
              </li>))}
            </ul>
          )}
        </Card>
      </DataState>
    </>
  );
}
