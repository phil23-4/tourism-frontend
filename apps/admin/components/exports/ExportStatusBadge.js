import Badge from '../ui/Badge';
import { exportStatusLabel, exportStatusTone } from '../../lib/exports';

export default function ExportStatusBadge({ status }) {
  return (
    <Badge tone={exportStatusTone(status)}>
      {exportStatusLabel(status)}
    </Badge>
  );
}
