import Badge from '../ui/Badge';
import { webhookStatusLabel, webhookStatusTone } from '../../lib/webhooks';

export default function WebhookStatusBadge({ status }) {
  return (
    <Badge tone={webhookStatusTone(status)}>
      {webhookStatusLabel(status)}
    </Badge>
  );
}
