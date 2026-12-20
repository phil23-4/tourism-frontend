import Badge from '../ui/Badge';
import {
  supportPriorityLabel,
  supportPriorityTone,
  supportStatusLabel,
  supportStatusTone,
} from '../../lib/support';

export default function SupportStatusBadge({ status }) {
  return (
    <Badge tone={supportStatusTone(status)}>{supportStatusLabel(status)}</Badge>
  );
}

export function SupportPriorityBadge({ priority }) {
  return (
    <Badge tone={supportPriorityTone(priority)}>
      {supportPriorityLabel(priority)}
    </Badge>
  );
}
