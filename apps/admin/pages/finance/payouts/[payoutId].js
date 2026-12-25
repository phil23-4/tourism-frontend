import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import AdminShell from '../../../components/AdminShell';
import RecordAuditTimeline from '../../../components/audit/RecordAuditTimeline';
import PayoutActions from '../../../components/finance/PayoutActions';
import { PayoutStatusBadge } from '../../../components/finance/FinanceBadges';
import {
  ErrorState,
  InlineMessage,
  Money,
  Skeleton,
} from '../../../components/ui';
import { adminRequest } from '../../../lib/admin-client';
import { requireAdminPage } from '../../../lib/admin-page';
import {
  formatFinanceDateTime,
  getPayoutReference,
  payoutProviderLabel,
} from '../../../lib/finance';
import { userDisplayName } from '../../../lib/users';

function DetailItem({ label, children }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
        {label}
      </dt>
      <dd className="mt-1.5 text-sm leading-[22px] text-ink">
        {children || '—'}
      </dd>
    </div>
  );
}

export async function getServerSideProps(context) {
  const guard = await requireAdminPage(context);

  if (guard.redirect) return guard;

  return {
    props: {
      ...guard.props,
      payoutId: String(context.params.payoutId),
    },
  };
}

export default function PayoutDetailPage({ admin, payoutId }) {
  const router = useRouter();
  const [payout, setPayout] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (router.query.notice !== 'created') return;

    setNotice('The payout has been created.');
    router.replace(
      `/finance/payouts/${encodeURIComponent(payoutId)}`,
      undefined,
      { shallow: true }
    );
  }, [payoutId, router, router.query.notice]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      try {
        const payload = await adminRequest(
          `/api/admin/payouts/${encodeURIComponent(payoutId)}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!payload?.payout) {
          throw new Error('The API returned an unexpected payout response.');
        }

        setPayout(payload.payout);
        setStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setError(
          requestError?.message ||
            'We could not load that payout. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [payoutId, reloadKey, router]);

  if (status === 'loading') {
    return (
      <AdminShell
        admin={admin}
        title="Payout details"
        description="Payout settlement state and related ledger references."
      >
        <div role="status" aria-live="polite" className="space-y-4">
          <p className="sr-only">Loading payout…</p>
          <div className="admin-panel p-6 sm:p-8">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="mt-4 h-8 w-64 max-w-full" />
            <Skeleton className="mt-6 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-2/3" />
          </div>
        </div>
      </AdminShell>
    );
  }

  if (status === 'error' || !payout) {
    return (
      <AdminShell
        admin={admin}
        title="Payout details"
        description="Payout settlement state and related ledger references."
      >
        <ErrorState
          title="We could not load that payout."
          description={
            error ||
            'The payout may have been removed. Return to the payout list to try again.'
          }
          onRetry={() => setReloadKey((key) => key + 1)}
        >
          <Link
            href="/finance/payouts"
            className="text-sm font-medium text-ink underline underline-offset-4"
          >
            Back to payouts
          </Link>
        </ErrorState>
      </AdminShell>
    );
  }

  const currency = payout.currency || 'USD';
  const recipient = payout.recipient;
  const bookingId =
    typeof payout.booking === 'string'
      ? payout.booking
      : payout.booking?.id || '';

  const handleUpdated = (updated) => {
    setPayout((current) => ({
      ...current,
      ...updated,
      recipient:
        updated?.recipient && typeof updated.recipient === 'object'
          ? updated.recipient
          : current?.recipient,
    }));
  };

  return (
    <AdminShell
      admin={admin}
      title="Payout details"
      description="Payout settlement state and related ledger references."
    >
      <Link
        href="/finance/payouts"
        className="inline-flex items-center gap-2 text-sm font-medium text-ink underline underline-offset-4"
      >
        <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
        Back to payouts
      </Link>

      {notice ? (
        <InlineMessage tone="success" className="mt-4">
          {notice}
        </InlineMessage>
      ) : null}

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6 xl:order-1">
          <section className="admin-panel p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="admin-eyebrow">Payout</p>
                <h2 className="mt-2 break-all text-xl sm:text-2xl">
                  {getPayoutReference(payout)}
                </h2>
                <p className="mt-1 text-sm leading-[22px] text-ink-soft">
                  {recipient && typeof recipient === 'object' ? (
                    <Link
                      href={`/people/${encodeURIComponent(recipient.id)}`}
                      className="font-medium text-ink underline underline-offset-4"
                    >
                      {userDisplayName(recipient)}
                    </Link>
                  ) : (
                    'Recipient unavailable'
                  )}
                  {recipient?.email ? (
                    <span className="block text-[13px] leading-[18px] text-ink-muted">
                      {recipient.email}
                    </span>
                  ) : null}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <PayoutStatusBadge status={payout.status} />
              </div>
            </div>

            <dl className="mt-6 grid gap-5 border-t border-line-soft pt-6 sm:grid-cols-2 lg:grid-cols-3">
              <DetailItem label="Amount">
                <Money
                  amount={payout.amountMinor}
                  currency={currency}
                  minor
                />
              </DetailItem>
              {payout.status === 'partially_reversed' ||
              Number(payout.reversedAmountMinor) > 0 ? (
                <DetailItem label="Reversed amount">
                  <Money
                    amount={payout.reversedAmountMinor || 0}
                    currency={currency}
                    minor
                  />
                </DetailItem>
              ) : null}
              <DetailItem label="Provider">
                {payoutProviderLabel(payout.provider)}
              </DetailItem>
              <DetailItem label="Processed">
                {formatFinanceDateTime(payout.processedAt)}
              </DetailItem>
            </dl>
          </section>

          <section className="admin-panel p-5 sm:p-6">
            <h2 className="text-lg font-semibold">Settlement details</h2>
            <dl className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <DetailItem label="Payout ID">
                <span className="break-all">{payout.id}</span>
              </DetailItem>
              <DetailItem label="Provider transfer ID">
                <span className="break-all">
                  {payout.providerTransferId}
                </span>
              </DetailItem>
              <DetailItem label="Provider account ID">
                <span className="break-all">
                  {payout.providerAccountId}
                </span>
              </DetailItem>
              <DetailItem label="Reference note">
                {payout.referenceNote}
              </DetailItem>
              <DetailItem label="Related booking">
                {bookingId ? (
                  <Link
                    href={`/bookings/${encodeURIComponent(bookingId)}`}
                    className="font-medium text-ink underline underline-offset-4"
                  >
                    {bookingId}
                  </Link>
                ) : (
                  '—'
                )}
              </DetailItem>
              <DetailItem label="Failure reason">
                {payout.failureReason}
              </DetailItem>
              {payout.notes ? (
                <div className="sm:col-span-2 lg:col-span-3">
                  <DetailItem label="Notes">{payout.notes}</DetailItem>
                </div>
              ) : null}
            </dl>
          </section>
        </div>

        <aside className="order-first space-y-4 xl:order-2">
          <section className="admin-panel p-5">
            <h2 className="text-base font-semibold">Payout actions</h2>
            <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
              Settle manual or Paynow payouts, or mark a pending payout as
              failed. Actions are recorded in the audit trail.
            </p>
            <div className="mt-4">
              <PayoutActions
                payout={payout}
                onUpdated={handleUpdated}
                onNotice={setNotice}
                stacked
                size="md"
                emptyText="No payout actions are available in this state."
              />
            </div>
          </section>
        </aside>
      </div>

      <div className="mt-6">
        <RecordAuditTimeline resourceType="payout" resourceId={payout.id} />
      </div>
    </AdminShell>
  );
}
