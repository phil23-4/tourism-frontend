import { Badge } from '../ui';
import {
  notificationStatusLabel,
  notificationStatusTone,
} from '../../lib/notification-outbox';

export default function NotificationStatusBadge({
  status,
  className = '',
}) {
  return (
    <Badge tone={notificationStatusTone(status)} className={className}>
      {notificationStatusLabel(status)}
    </Badge>
  );
}
