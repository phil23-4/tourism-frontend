import Link from 'next/link';
import Badge from '../ui/Badge';
import DataTable from '../ui/DataTable';
import {
  formatRecoveryDateTime,
} from '../../lib/recovery';
import { jobRemainingText } from '../../lib/jobs';

export default function JobLockTable({ locks = [] }) {
  const columns = [
    {
      key: 'key',
      header: 'Job',
      cellClassName: 'align-top',
      render: (lock) => (
        <Link
          href={`/operations/jobs/${encodeURIComponent(lock.key || '')}`}
          className="break-all font-mono text-[12px] font-medium leading-[18px] text-ink underline underline-offset-4"
        >
          {lock.key || '—'}
        </Link>
      ),
    },
    {
      key: 'owner',
      header: 'Owner',
      cellClassName: 'align-top',
      render: (lock) => (
        <span className="break-all text-[13px] leading-[18px] text-ink-soft">
          {lock.owner || '—'}
        </span>
      ),
    },
    {
      key: 'active',
      header: 'State',
      cellClassName: 'align-top',
      render: (lock) => (
        <Badge tone={lock.active ? 'positive' : 'neutral'}>
          {lock.active ? 'Active' : 'Expired'}
        </Badge>
      ),
    },
    {
      key: 'expiresAt',
      header: 'Expires',
      cellClassName: 'align-top',
      render: (lock) => (
        <span className="whitespace-nowrap text-[13px] leading-[18px] text-ink-muted">
          {formatRecoveryDateTime(lock.expiresAt) || '—'}
        </span>
      ),
    },
    {
      key: 'remainingMs',
      header: 'Remaining',
      cellClassName: 'align-top',
      render: (lock) => (
        <span className="whitespace-nowrap tabular-nums text-[13px] leading-[18px] text-ink-muted">
          {jobRemainingText(lock.remainingMs)}
        </span>
      ),
    },
  ];

  return (
    <DataTable
      caption="Job locks"
      columns={columns}
      rows={locks}
      rowKey={(lock, index) =>
        lock.id || `${lock.key || 'lock'}-${lock.owner || index}-${index}`
      }
      empty={
        <p className="text-sm leading-[22px] text-ink-muted">
          No job locks are currently recorded.
        </p>
      }
      minWidthClass="min-w-[720px]"
    />
  );
}
