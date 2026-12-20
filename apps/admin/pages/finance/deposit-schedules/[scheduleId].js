import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import AdminShell from '../../../components/AdminShell';
import DepositScheduleBookingCard from '../../../components/deposit-schedules/DepositScheduleBookingCard';
import DepositScheduleProgress from '../../../components/deposit-schedules/DepositScheduleProgress';
import DepositScheduleSummary from '../../../components/deposit-schedules/DepositScheduleSummary';
import { Button, ErrorState, Skeleton } from '../../../components/ui';
import { adminRequest } from '../../../lib/admin-client';
import { requireAdminPage } from '../../../lib/admin-page';
import {
  depositScheduleErrorMessage,
  normalizeDepositSchedule,
} from '../../../lib/deposit-schedules';

export async function getServerSideProps(context) {
  const guard = await requireAdminPage(context);

  if (guard.redirect) return guard;

  return {
    props: {
      ...guard.props,
      scheduleId: String(context.params.scheduleId),
    },
  };
}

export default function DepositScheduleDetailPage({ admin, scheduleId }) {
  const router = useRouter();
  const [schedule, setSchedule] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      try {
        const payload = await adminRequest(
          `/api/admin/deposit-schedules/${encodeURIComponent(scheduleId)}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!payload?.schedule) {
          throw new Error(
            'The API returned an unexpected deposit schedule response.'
          );
        }

        setSchedule(normalizeDepositSchedule(payload.schedule));
        setStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setError(
          depositScheduleErrorMessage(
            requestError,
            'We could not load that deposit schedule. Please try again.'
          )
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadKey, router, scheduleId]);

  if (status === 'loading') {
    return (
      <AdminShell
        admin={admin}
        title="Deposit schedule"
        description="Deposit and balance payment progress for one booking."
      >
        <div role="status" aria-live="polite" className="space-y-4">
          <p className="sr-only">Loading deposit schedule…</p>
          <div className="admin-panel p-6 sm:p-8">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="mt-4 h-8 w-64 max-w-full" />
            <Skeleton className="mt-6 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-2/3" />
          </div>
          <div className="admin-panel p-6 sm:p-8">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="mt-4 h-6 w-48 max-w-full" />
            <Skeleton className="mt-6 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-4/5" />
          </div>
        </div>
      </AdminShell>
    );
  }

  if (status === 'error' || !schedule) {
    return (
      <AdminShell
        admin={admin}
        title="Deposit schedule"
        description="Deposit and balance payment progress for one booking."
      >
        <Link
          href="/finance/deposit-schedules"
          className="inline-flex items-center gap-2 text-sm font-medium text-ink underline underline-offset-4"
        >
          <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
          Back to deposit schedules
        </Link>

        <div className="mt-6">
          <ErrorState
            title="We could not load that deposit schedule."
            description={
              error ||
              'The schedule may have been removed. Return to the list to try again.'
            }
            onRetry={() => setReloadKey((key) => key + 1)}
          />
        </div>
      </AdminShell>
    );
  }

  return (
    <AdminShell
      admin={admin}
      title="Deposit schedule"
      description="Deposit and balance payment progress for one booking."
      actions={
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setReloadKey((key) => key + 1)}
        >
          Refresh
        </Button>
      }
    >
      <Link
        href="/finance/deposit-schedules"
        className="inline-flex items-center gap-2 text-sm font-medium text-ink underline underline-offset-4"
      >
        <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
        Back to deposit schedules
      </Link>

      <div className="mt-6 space-y-6">
        <DepositScheduleSummary schedule={schedule} />
        <DepositScheduleProgress schedule={schedule} />
        <DepositScheduleBookingCard schedule={schedule} />
      </div>
    </AdminShell>
  );
}
