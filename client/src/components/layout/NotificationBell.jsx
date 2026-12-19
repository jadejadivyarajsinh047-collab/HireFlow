import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { timeAgo } from '../../utils/format';
import './NotificationBell.css';

export default function NotificationBell() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const ref = useRef(null);

  const load = useCallback(() => {
    api.get('/notifications').then(({ data }) => { setItems(data.notifications); setUnread(data.unread); }).catch(() => {});
  }, []);

  useEffect(() => { load(); const t = setInterval(load, 60000); return () => clearInterval(t); }, [load]);
  useEffect(() => {
    const away = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', away);
    return () => document.removeEventListener('mousedown', away);
  }, []);

  const markAll = async () => { await api.patch('/notifications/read').catch(() => {}); load(); };

  return (
    <div className="bell" ref={ref}>
      <button className="bell__btn" onClick={() => setOpen((o) => !o)} aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`} aria-expanded={open}>
        <Bell size={18} />{unread > 0 && <span className="bell__dot">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div className="bell__panel">
          <div className="bell__head"><strong>Notifications</strong>{unread > 0 && <button onClick={markAll}>Mark all read</button>}</div>
          {items.length === 0 ? <p className="bell__empty">You're all caught up.</p> : (
            <ul>
              {items.map((n) => (
                <li key={n._id} className={n.read ? '' : 'is-unread'}>
                  <Link to={n.link || '#'} onClick={() => { setOpen(false); api.patch(`/notifications/${n._id}/read`).then(load).catch(() => {}); }}>
                    <span className="bell__title">{n.title}</span>
                    {n.message && <span className="bell__msg">{n.message}</span>}
                    <span className="bell__time">{timeAgo(n.createdAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link to={`/${user.role}/notifications`} className="bell__empty" style={{ display: 'block', textAlign: 'center', fontWeight: 600 }} onClick={() => setOpen(false)}>View all</Link>
        </div>
      )}
    </div>
  );
}
