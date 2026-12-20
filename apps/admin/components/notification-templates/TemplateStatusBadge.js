import { Badge } from '../ui';
import {
  NOTIFICATION_TEMPLATE_STATUS_LABELS,
  NOTIFICATION_TEMPLATE_STATUS_TONES,
} from '../../lib/notification-templates';

export default function TemplateStatusBadge({ status, className = '' }) {
  return (
    <Badge
      tone={NOTIFICATION_TEMPLATE_STATUS_TONES[status] || 'neutral'}
      className={className}
    >
      {NOTIFICATION_TEMPLATE_STATUS_LABELS[status] || 'Draft'}
    </Badge>
  );
}
