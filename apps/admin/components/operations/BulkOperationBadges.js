import Badge from '../ui/Badge';
import {
  bulkOperationItemStatusLabel,
  bulkOperationItemStatusTone,
  bulkOperationStatusLabel,
  bulkOperationStatusTone,
} from '../../lib/bulk-operations';

export function BulkOperationStatusBadge({ status }) {
  return (
    <Badge tone={bulkOperationStatusTone(status)}>
      {bulkOperationStatusLabel(status)}
    </Badge>
  );
}

export function BulkOperationItemStatusBadge({ status }) {
  return (
    <Badge tone={bulkOperationItemStatusTone(status)}>
      {bulkOperationItemStatusLabel(status)}
    </Badge>
  );
}
