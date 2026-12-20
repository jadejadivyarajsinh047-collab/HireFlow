import { CalendarClock, CalendarPlus, ExternalLink, MapPin, Phone, Video } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import PageHeader from '../../components/dashboard/PageHeader';
import Card from '../../components/dashboard/Card';
import DataState from '../../components/dashboard/DataState';
import EmptyState from '../../components/dashboard/EmptyState';
import Badge from '../../components/dashboard/Badge';
import Button from '../../components/common/Button';
import { downloadFile } from '../../utils/download';
import { canJoinCall, formatDateTime } from '../../utils/format';

const MODE_ICON = { video: Video, phone: Phone, onsite: MapPin };
const TONE = { scheduled: 'info', completed: 'success', cancelled: 'danger' };

export default function CandidateInterviews() {
  const { data, loading, error } = useFetch('/interviews/mine');
  const now = Date.now();
  const list = data?.interviews || [];
  const upcoming = list.filter((i) => i.status === 'scheduled' && new Date(i.scheduledAt) >= now - 36e5);
  const past = list.filter((i) => !upcoming.includes(i)).reverse();

  const Item = ({ i }) => {
    const Icon = MODE_ICON[i.mode] || Video;
    return (
      <li className="list__item">
        <div>
          <p className="strong">{i.job?.title} · {i.round === 'hr' ? 'HR round' : 'Technical round'}</p>
          <p className="muted small">{i.job?.companyName} · {i.durationMinutes} min</p>
          <p className="row small" style={{ gap: 6, marginTop: 4 }}><Icon size={14} />{i.mode === 'onsite' ? i.location : i.mode === 'phone' ? 'Phone call' : 'In-app video call'}{i.mode === 'video' && i.meetingLink && <a className="link" href={i.meetingLink} target="_blank" rel="noreferrer noopener">External link <ExternalLink size={12} /></a>}</p>
        </div>
        <div style={{ textAlign: 'right' }}><p className="strong">{formatDateTime(i.scheduledAt)}</p><Badge tone={TONE[i.status]}>{i.status}</Badge>
          {i.mode === 'video' && i.status === 'scheduled' && <p>{canJoinCall(i) ? <Button to={`/call/${i._id}`} size="sm">Join video call</Button> : <span className="muted small">Call opens 15 min before</span>}</p>}
          {i.status === 'scheduled' && <p><Button variant="ghost" size="sm" icon={CalendarPlus} onClick={() => downloadFile(`/interviews/${i._id}/calendar`, 'interview.ics')}>Add to calendar</Button></p>}</div>
      </li>
    );
  };
  return (
    <>
      <PageHeader title="Interviews" subtitle="Your scheduled technical and HR rounds." />
      <DataState loading={loading} error={error}>
        <div className="stack">
          <Card title="Upcoming" padded={false}>
            {upcoming.length === 0 ? <EmptyState icon={CalendarClock} title="No upcoming interviews" text="When a recruiter schedules one, you'll be notified here." /> : <ul className="list">{upcoming.map((i) => <Item key={i._id} i={i} />)}</ul>}
          </Card>
          {past.length > 0 && <Card title="Past and cancelled" padded={false}><ul className="list">{past.map((i) => <Item key={i._id} i={i} />)}</ul></Card>}
        </div>
      </DataState>
    </>
  );
}
