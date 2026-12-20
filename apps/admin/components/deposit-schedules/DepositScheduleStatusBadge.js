import { Badge } from '../ui';
import {
  depositScheduleStatusLabel,
  depositScheduleStatusTone,
} from '../../lib/deposit-schedules';

export default function DepositScheduleStatusBadge({
  status,
  className = '',
}) {
  return (
    <Badge tone={depositScheduleStatusTone(status)} className={className}>
      {depositScheduleStatusLabel(status)}
    </Badge>
  );
}
