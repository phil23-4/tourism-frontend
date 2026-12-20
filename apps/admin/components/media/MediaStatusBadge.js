import { Badge } from '../ui';
import { mediaStatusLabel, mediaStatusTone } from '../../lib/media';

export default function MediaStatusBadge({ status, className = '' }) {
  return (
    <Badge tone={mediaStatusTone(status)} className={className}>
      {mediaStatusLabel(status)}
    </Badge>
  );
}
