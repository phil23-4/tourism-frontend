import { Badge } from '../ui';
import {
  announcementStatusLabel,
  announcementStatusTone,
} from '../../lib/announcements-admin';

export default function AnnouncementStatusBadge({ status, className = '' }) {
  return (
    <Badge tone={announcementStatusTone(status)} className={className}>
      {announcementStatusLabel(status)}
    </Badge>
  );
}
