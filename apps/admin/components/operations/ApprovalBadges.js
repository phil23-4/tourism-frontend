import Badge from '../ui/Badge';
import {
  approvalStatusLabel,
  approvalStatusTone,
} from '../../lib/approvals';

export function ApprovalStatusBadge({ status }) {
  return (
    <Badge tone={approvalStatusTone(status)}>
      {approvalStatusLabel(status)}
    </Badge>
  );
}
