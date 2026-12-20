import { Badge } from '../ui';
import {
  accountingExportStatusLabel,
  accountingExportStatusTone,
} from '../../lib/accounting-exports';

export default function ExportStatusBadge({ status, className = '' }) {
  return (
    <Badge
      tone={accountingExportStatusTone(status)}
      className={className}
    >
      {accountingExportStatusLabel(status)}
    </Badge>
  );
}
