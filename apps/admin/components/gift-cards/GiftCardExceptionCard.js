import { useState } from 'react';
import Link from 'next/link';
import {
  Badge,
  Button,
  ConfirmDialog,
  FormField,
  InlineMessage,
  Money,
} from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  GIFT_CARD_RESOLUTION_MAX_LENGTH,
  formatGiftCardDateTime,
  giftCardErrorMessage,
  giftCardExceptionKindLabel,
  giftCardExceptionKindTone,
  giftCardExceptionStatusLabel,
  giftCardExceptionStatusTone,
  giftCardProviderLabel,
  giftCardReferenceId,
  validateGiftCardExceptionResolveInput,
} from '../../lib/gift-cards';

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

export default function GiftCardExceptionCard({
  exception,
  onResolved,
  onUnauthorized,
}) {
  const [resolution, setResolution] = useState('');
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, setPending] = useState(false);

  const status = exception?.status;
  const isOpen = status === 'open';
  const orderId = giftCardReferenceId(exception?.order);
  const giftCardId = giftCardReferenceId(exception?.giftCard);
  const reversalId = giftCardReferenceId(exception?.reversal);
  const resolvedById = giftCardReferenceId(exception?.resolvedBy);

  const submit = (event) => {
    event.preventDefault();
    setError('');

    const validation = validateGiftCardExceptionResolveInput({ resolution });
    setErrors(validation.errors);
    if (!validation.valid) return;

    setConfirmOpen(true);
  };

  const confirmResolve = async () => {
    if (pending || !exception?.id) return;

    const validation = validateGiftCardExceptionResolveInput({ resolution });
    if (!validation.valid) {
      setErrors(validation.errors);
      setConfirmOpen(false);
      return;
    }

    setPending(true);
    setError('');

    try {
      const payload = await adminRequest(
        `/api/admin/gift-card-exceptions/${encodeURIComponent(
          exception.id
        )}/resolve`,
        { method: 'POST', body: validation.value }
      );

      if (!payload?.exception) {
        throw new Error(
          'The API returned an unexpected gift card exception response.'
        );
      }

      setPending(false);
      setConfirmOpen(false);
      setResolution('');
      setErrors({});
      onResolved?.(payload.exception);
    } catch (requestError) {
      if (requestError?.status === 401) {
        setPending(false);
        setConfirmOpen(false);
        await onUnauthorized?.();
        return;
      }

      setPending(false);
      setError(
        giftCardErrorMessage(
          requestError,
          'We could not resolve this gift card exception. Please try again.'
        )
      );
    }
  };

  return (
    <li className="admin-panel p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="admin-eyebrow">Gift card exception</p>
          <p className="mt-1 break-all font-mono text-[12px] text-ink-muted">
            {exception?.id}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge tone={giftCardExceptionStatusTone(status)}>
              {giftCardExceptionStatusLabel(status)}
            </Badge>
            <Badge tone={giftCardExceptionKindTone(exception?.kind)}>
              {giftCardExceptionKindLabel(exception?.kind)}
            </Badge>
            <Badge>{giftCardProviderLabel(exception?.provider)}</Badge>
          </div>
        </div>

        <div className="text-right">
          <p className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
            Shortfall
          </p>
          <Money
            amount={exception?.shortfallMinor}
            currency={exception?.currency || 'USD'}
            minor
            className="mt-1.5 block text-xl font-semibold text-ink"
          />
        </div>
      </div>

      <dl className="mt-5 grid gap-4 border-t border-line-soft pt-5 sm:grid-cols-2 lg:grid-cols-3">
        <DetailItem label="Order">
          <ReferenceId value={orderId} />
        </DetailItem>
        <DetailItem label="Gift card">
          {giftCardId ? (
            <Link
              href={`/finance/gift-cards/${encodeURIComponent(giftCardId)}`}
              className="break-all font-mono text-[12px] font-medium text-ink underline underline-offset-4"
            >
              {giftCardId}
            </Link>
          ) : (
            '—'
          )}
        </DetailItem>
        <DetailItem label="Provider reversal">
          <ReferenceId value={exception?.providerReversalId} />
        </DetailItem>
        <DetailItem label="Reversal">
          <ReferenceId value={reversalId} />
        </DetailItem>
        <DetailItem label="Created">
          {formatGiftCardDateTime(exception?.createdAt)}
        </DetailItem>
        <DetailItem label="Resolved at">
          {formatGiftCardDateTime(exception?.resolvedAt)}
        </DetailItem>
        <DetailItem label="Resolved by">
          <ReferenceId value={resolvedById} />
        </DetailItem>
      </dl>

      {exception?.resolution ? (
        <div className="mt-5 rounded-2xl bg-surface-muted p-4">
          <p className="admin-eyebrow">Resolution</p>
          <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-[22px] text-ink">
            {exception.resolution}
          </p>
        </div>
      ) : null}

      {isOpen ? (
        <form
          onSubmit={submit}
          noValidate
          className="mt-5 border-t border-line-soft pt-5"
          aria-label={`Resolve gift card exception ${exception.id}`}
        >
          <FormField
            id={`gift-card-exception-resolution-${exception.id}`}
            label="Resolution note"
            required
            error={errors.resolution}
            hint="Describe how the shortfall was handled. This is recorded on the exception."
          >
            {({ id, describedBy, invalid }) => (
              <textarea
                id={id}
                rows={3}
                value={resolution}
                onChange={(event) => {
                  setResolution(event.target.value);
                  if (errors.resolution) setErrors({});
                }}
                maxLength={GIFT_CARD_RESOLUTION_MAX_LENGTH}
                className="admin-field"
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
              />
            )}
          </FormField>

          <Button type="submit" size="sm" className="mt-3">
            Resolve exception
          </Button>
        </form>
      ) : (
        <InlineMessage tone="success" className="mt-5">
          This exception is resolved. It can be reviewed but not reopened from
          the console.
        </InlineMessage>
      )}

      {isOpen ? (
        <ConfirmDialog
          open={confirmOpen}
          onClose={() => {
            if (pending) return;
            setConfirmOpen(false);
            setError('');
          }}
          title="Resolve this gift card exception?"
          description="This records the resolution note on the exception and marks it resolved. Resolved exceptions cannot be reopened from the console."
          confirmLabel="Resolve exception"
          pendingLabel="Resolving…"
          pending={pending}
          error={error}
          onConfirm={confirmResolve}
        >
          <div className="rounded-xl bg-surface-muted p-3">
            <p className="admin-eyebrow">Resolution note</p>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-[22px] text-ink">
              {resolution.trim()}
            </p>
          </div>
        </ConfirmDialog>
      ) : null}
    </li>
  );
}
