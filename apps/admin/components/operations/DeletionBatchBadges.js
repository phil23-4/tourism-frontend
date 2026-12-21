import Badge from '../ui/Badge';
import {
  deletionBatchStatusLabel,
  deletionBatchStatusTone,
  deletionResourceStateLabel,
  deletionResourceStateTone,
} from '../../lib/deletion-batches';

export function DeletionBatchStatusBadge({ status }) {
  return (
    <Badge tone={deletionBatchStatusTone(status)}>
      {deletionBatchStatusLabel(status)}
    </Badge>
  );
}

export function DeletionResourceStateBadge({ state }) {
  return (
    <Badge tone={deletionResourceStateTone(state)}>
      {deletionResourceStateLabel(state)}
    </Badge>
  );
}
