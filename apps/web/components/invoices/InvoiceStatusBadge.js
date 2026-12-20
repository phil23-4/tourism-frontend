import { invoiceStatusLabel } from '../../lib/invoices';

const TONES = {
  issued: 'bg-[#f3f1eb] text-ink-soft',
  partially_credited: 'bg-[#fdf3e7] text-[#8a4b12]',
  credited: 'bg-[#f3f1eb] text-ink-soft',
  paid: 'bg-accent-soft text-accent-dark',
  void: 'bg-[#fdf0ed] text-[#8f2d1e]',
};

export default function InvoiceStatusBadge({ status, className = '' }) {
  const tone = TONES[status] || 'bg-[#f3f1eb] text-ink-soft';

  return (
    <span
      className={`inline-flex items-center rounded-full border border-transparent px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.08em] print:border-current ${tone} ${className}`}
    >
      {invoiceStatusLabel(status)}
    </span>
  );
}
