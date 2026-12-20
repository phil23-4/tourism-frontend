import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import AdminShell from '../../../components/AdminShell';
import GiftCardEditForm from '../../../components/gift-cards/GiftCardEditForm';
import GiftCardStatusBadge from '../../../components/gift-cards/GiftCardStatusBadge';
import GiftCardTransactionsTable from '../../../components/gift-cards/GiftCardTransactionsTable';
import GiftCardVoidDialog from '../../../components/gift-cards/GiftCardVoidDialog';
import {
  Button,
  ErrorState,
  InlineMessage,
  Money,
  Skeleton,
} from '../../../components/ui';
import { adminRequest } from '../../../lib/admin-client';
import { requireAdminPage } from '../../../lib/admin-page';
import { hasPermission } from '../../../lib/permissions';
import {
  canEditGiftCard,
  canVoidGiftCard,
  formatGiftCardDateTime,
  giftCardReferenceId,
  giftCardUserLabel,
} from '../../../lib/gift-cards';

function DetailItem({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
        {label}
      </dt>
      <dd className="mt-1.5 break-words text-sm leading-[22px] text-ink">
        {children === undefined || children === null || children === ''
          ? '—'
          : children}
      </dd>
    </div>
  );
}

function ReferenceId({ value }) {
  if (!value) return '—';
  return (
    <span className="break-all font-mono text-[12px] leading-[18px]">
      {value}
    </span>
  );
}

export async function getServerSideProps(context) {
  const guard = await requireAdminPage(context);

  if (guard.redirect) return guard;

  return {
    props: {
      ...guard.props,
      giftCardId: String(context.params.giftCardId),
    },
  };
}

export default function GiftCardDetailPage({ admin, giftCardId }) {
  const router = useRouter();
  const canManage = hasPermission(admin, 'giftcards.manage');
  const [giftCard, setGiftCard] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [notice, setNotice] = useState('');
  const [voidOpen, setVoidOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      try {
        const payload = await adminRequest(
          `/api/admin/gift-cards/${encodeURIComponent(giftCardId)}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!payload?.giftCard) {
          throw new Error(
            'The API returned an unexpected gift card response.'
          );
        }

        setGiftCard(payload.giftCard);
        setTransactions(
          Array.isArray(payload.transactions) ? payload.transactions : []
        );
        setStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setError(
          requestError?.message ||
            'We could not load that gift card. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [giftCardId, reloadKey, router]);

  const refreshDetail = useCallback(
    () => setReloadKey((key) => key + 1),
    []
  );
  const handleUnauthorized = useCallback(
    () => router.replace('/signin'),
    [router]
  );

  const handleSaved = (nextGiftCard) => {
    setNotice('Gift card details updated.');
    if (nextGiftCard) setGiftCard(nextGiftCard);
    refreshDetail();
  };

  const handleVoided = (nextGiftCard) => {
    setVoidOpen(false);
    setNotice('Gift card voided.');
    if (nextGiftCard) setGiftCard(nextGiftCard);
    refreshDetail();
  };

  if (status === 'loading') {
    return (
      <AdminShell
        admin={admin}
        title="Gift card details"
        description="Balances, contacts, expiry, transaction history and void controls for this gift card."
      >
        <div role="status" aria-live="polite" className="space-y-4">
          <p className="sr-only">Loading gift card…</p>
          <div className="admin-panel p-6 sm:p-8">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="mt-4 h-8 w-64 max-w-full" />
            <Skeleton className="mt-4 h-4 w-44" />
            <div className="mt-7 grid gap-5 sm:grid-cols-3">
              {[0, 1, 2, 3, 4, 5].map((index) => (
                <div key={index}>
                  <Skeleton className="h-2.5 w-20" />
                  <Skeleton className="mt-3 h-4 w-32 max-w-full" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </AdminShell>
    );
  }

  if (status === 'error' || !giftCard) {
    return (
      <AdminShell
        admin={admin}
        title="Gift card details"
        description="Balances, contacts, expiry, transaction history and void controls for this gift card."
      >
        <ErrorState
          title="We could not load that gift card."
          description={
            error ||
              'The gift card may have been removed. Return to the gift-card list to try again.'
          }
          onRetry={refreshDetail}
        >
          <Link
            href="/finance/gift-cards"
            className="text-sm font-medium text-ink underline underline-offset-4"
          >
            Back to gift cards
          </Link>
        </ErrorState>
      </AdminShell>
    );
  }

  const currency = giftCard.currency || 'USD';
  const sourceOrderId = giftCardReferenceId(giftCard.sourceOrder);
  const issuedToId = giftCardReferenceId(giftCard.issuedTo);
  const issuedById = giftCardReferenceId(giftCard.issuedBy);
  const issuedByLabel = giftCardUserLabel(giftCard.issuedBy);
  const isVoid = giftCard.status === 'void';
  const editable = canManage && canEditGiftCard(giftCard);
  const voidable = canManage && canVoidGiftCard(giftCard);
  const metadata = giftCard.metadata;
  const hasMetadata =
    Boolean(metadata) &&
    (typeof metadata !== 'object' || Object.keys(metadata).length > 0);
  const metadataText = hasMetadata
    ? typeof metadata === 'string'
      ? metadata
      : JSON.stringify(metadata, null, 2)
    : '';

  return (
    <AdminShell
      admin={admin}
      title="Gift card details"
      description="Balances, contacts, expiry, transaction history and void controls for this gift card."
    >
      <Link
        href="/finance/gift-cards"
        className="inline-flex items-center gap-2 text-sm font-medium text-ink underline underline-offset-4"
      >
        <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
        Back to gift cards
      </Link>

      {notice ? (
        <InlineMessage tone="success" className="mt-4">
          {notice}
        </InlineMessage>
      ) : null}

      {isVoid ? (
        <InlineMessage tone="warning" className="mt-4">
          This gift card is void. It cannot be edited, redeemed or voided
          again.
        </InlineMessage>
      ) : null}

      <div className="mt-6 space-y-6">
        <section
          className="admin-panel p-5 sm:p-6"
          aria-labelledby="gift-card-detail-heading"
        >
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="min-w-0">
              <p className="admin-eyebrow">Gift card</p>
              <h2
                id="gift-card-detail-heading"
                className="mt-2 break-all font-mono text-xl font-semibold text-ink sm:text-2xl"
              >
                {giftCard.code || giftCard.id}
              </h2>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <GiftCardStatusBadge status={giftCard.status} />
                <span className="text-[13px] text-ink-muted">
                  {currency}
                </span>
              </div>
            </div>

            <dl className="flex flex-wrap gap-8">
              <div>
                <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
                  Remaining balance
                </dt>
                <dd className="mt-1.5">
                  <Money
                    amount={giftCard.balanceMinor}
                    currency={currency}
                    minor
                    className="text-2xl font-semibold text-ink"
                  />
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
                  Initial amount
                </dt>
                <dd className="mt-1.5">
                  <Money
                    amount={giftCard.initialAmountMinor}
                    currency={currency}
                    minor
                    className="text-2xl font-semibold text-ink"
                  />
                </dd>
              </div>
            </dl>
          </div>
        </section>

        <section
          className="admin-panel p-5 sm:p-6"
          aria-labelledby="gift-card-overview-heading"
        >
          <h2
            id="gift-card-overview-heading"
            className="text-lg font-semibold"
          >
            Gift card overview
          </h2>

          <dl className="mt-5 grid gap-5 border-t border-line-soft pt-5 sm:grid-cols-2 lg:grid-cols-3">
            <DetailItem label="Gift card id">
              <ReferenceId value={giftCard.id} />
            </DetailItem>
            <DetailItem label="Currency">{currency}</DetailItem>
            <DetailItem label="Recipient name">
              {giftCard.recipientName || '—'}
            </DetailItem>
            <DetailItem label="Recipient email">
              {giftCard.recipientEmail || '—'}
            </DetailItem>
            <DetailItem label="Purchaser name">
              {giftCard.purchaserName || '—'}
            </DetailItem>
            <DetailItem label="Purchaser email">
              {giftCard.purchaserEmail || '—'}
            </DetailItem>
            <DetailItem label="Issued to user">
              <ReferenceId value={issuedToId} />
            </DetailItem>
            <DetailItem label="Issued by">
              <span>{issuedByLabel}</span>
              {issuedById ? (
                <span className="mt-1 block break-all font-mono text-[12px] text-ink-muted">
                  {issuedById}
                </span>
              ) : null}
            </DetailItem>
            <DetailItem label="Expires">
              {formatGiftCardDateTime(giftCard.expiresAt)}
            </DetailItem>
            <DetailItem label="Voided at">
              {formatGiftCardDateTime(giftCard.voidedAt)}
            </DetailItem>
            <DetailItem label="Void reason">
              {giftCard.voidReason || '—'}
            </DetailItem>
            <DetailItem label="Source order">
              <ReferenceId value={sourceOrderId} />
            </DetailItem>
            <div className="min-w-0 sm:col-span-2 lg:col-span-3">
              <DetailItem label="Metadata">
                {hasMetadata ? (
                  <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-surface-muted p-3 font-mono text-xs leading-[18px] text-ink-soft">
                    {metadataText}
                  </pre>
                ) : (
                  '—'
                )}
              </DetailItem>
            </div>
          </dl>
        </section>

        <section aria-labelledby="gift-card-transactions-heading">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2
              id="gift-card-transactions-heading"
              className="text-lg font-semibold"
            >
              Transactions
            </h2>
            <p className="text-[13px] text-ink-muted">
              <span className="tabular-nums">{transactions.length}</span>{' '}
              {transactions.length === 1 ? 'transaction' : 'transactions'} ·
              oldest first
            </p>
          </div>

          <GiftCardTransactionsTable transactions={transactions} />
        </section>

        {editable ? (
          <GiftCardEditForm
            giftCard={giftCard}
            onSaved={handleSaved}
            onUnauthorized={handleUnauthorized}
          />
        ) : null}

        {voidable ? (
          <section className="rounded-2xl border border-danger-border bg-danger-panel p-5 sm:p-6">
            <h2 className="text-base font-semibold">Void gift card</h2>
            <p className="mt-1 max-w-2xl text-sm leading-[22px] text-ink-soft">
              Voiding sets the remaining balance to zero and adds a void
              transaction. This cannot be undone.
            </p>
            <Button
              variant="danger"
              size="sm"
              className="mt-3"
              onClick={() => {
                setNotice('');
                setVoidOpen(true);
              }}
            >
              Void gift card
            </Button>
          </section>
        ) : null}

        {!canManage ? (
          <InlineMessage tone="info">
            You can view this gift card but need giftcards.manage to edit or
            void it.
          </InlineMessage>
        ) : null}
      </div>

      {voidable ? (
        <GiftCardVoidDialog
          open={voidOpen}
          giftCard={giftCard}
          onClose={() => setVoidOpen(false)}
          onVoided={handleVoided}
          onUnauthorized={handleUnauthorized}
        />
      ) : null}
    </AdminShell>
  );
}
