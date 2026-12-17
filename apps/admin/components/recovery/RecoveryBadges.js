import Badge from '../ui/Badge';
import {
  restoreRequestStatusLabel,
} from '../../lib/recovery';

const RESTORE_TONES = {
  pending: 'warning',
  approved: 'positive',
  rejected: 'danger',
  cancelled: 'neutral',
};

export function RestoreRequestStatusBadge({ status }) {
  return (
    <Badge tone={RESTORE_TONES[status] || 'neutral'}>
      {restoreRequestStatusLabel(status)}
    </Badge>
  );
}
