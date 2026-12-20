import { Video } from 'lucide-react';
import Button from '../common/Button';

// Button that opens an online interview's external meeting link (Zoom, Meet, Teams...) in a new tab.
export default function JoinMeeting({ interview, size = 'sm' }) {
  if (interview.meetingLink) return <Button href={interview.meetingLink} size={size} icon={Video}>Join meeting</Button>;
  return <span className="muted small">Link not added yet</span>;
}
