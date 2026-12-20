import { Badge } from '../ui';
import {
  creditNoteStatusLabel,
  creditNoteStatusTone,
  invoiceStatusLabel,
  invoiceStatusTone,
} from '../../lib/invoices';

export default function InvoiceStatusBadge({ status, className = '' }) {
  return (
    <Badge tone={invoiceStatusTone(status)} className={className}>
      {invoiceStatusLabel(status)}
    </Badge>
  );
}

export function CreditNoteStatusBadge({ status, className = '' }) {
  return (
    <Badge tone={creditNoteStatusTone(status)} className={className}>
      {creditNoteStatusLabel(status)}
    </Badge>
  );
}
