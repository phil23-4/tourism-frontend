import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { clientRequest } from '../../lib/client-request';
import {
  GIFT_CARD_ORDER_MISSING_TITLE,
  GIFT_CARD_ORDER_NOT_FOUND_MESSAGE,
  GIFT_CARD_POLL_MS,
  forgetGiftCardCheckoutDetails,
  forgetGiftCardReceiptToken,
  forgetGiftCardRecentOrder,
  formatGiftCardDate,
  formatGiftCardExpiry,
  formatMinorAmount,
  getGiftCardSessionStorage,
  getGiftCardStorage,
  giftCardCardStatusLabel,
  giftCardClientErrorMessage,
  giftCardMethodLabel,
  giftCardOrderStatusCopy,
  giftCardOrderStatusMeta,
  giftCardProviderLabel,
  isGiftCardOrderTerminalStatus,
  readGiftCardCheckoutDetails,
  readGiftCardRecentOrder,
  readGiftCardReceiptToken,
  shouldPollGiftCardOrder,
} from '../../lib/gift-cards';

const TONE_CLASSES = {
  amber: 'border-amber-200 bg-amber-50 text-amber-950',
  sky: 'border-sky-200 bg-sky-50 text-sky-950',
  emerald: 'border-emerald-200 bg-emerald-50 text-emerald-950',
  red: 'border-red-200 bg-red-50 text-red-950',
  slate: 'border-[#e6e2da] bg-[#f7f6f2] text-ink',
};

function SummaryItem({ label, children }) {
  if (children === null || children === undefined || children === '') {
    return null;
  }
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
        {label}
      </dt>
      <dd className="mt-1 break-words text-sm text-ink">{children}</dd>
    </div>
  );
}

function LoadingOrder() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-3xl border border-[#ebe8e1] bg-white p-7 sm:p-9"
    >
      <p className="sr-only">Loading your gift-card order…</p>
      <div className="h-4 w-32 animate-pulse rounded-full bg-[#f3f1eb]" />
      <div className="mt-4 h-8 w-64 max-w-full animate-pulse rounded-full bg-[#f3f1eb]" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="h-20 animate-pulse rounded-2xl bg-[#f7f6f2]" />
        <div className="h-20 animate-pulse rounded-2xl bg-[#f7f6f2]" />
      </div>
    </div>
  );
}

export default function GiftCardOrderStatus({ orderId }) {
  const [phase, setPhase] = useState('loading');
  const [order, setOrder] = useState(null);
  const [giftCard, setGiftCard] = useState(null);
  const [checkoutDetails, setCheckoutDetails] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [checkError, setCheckError] = useState('');
  const [checking, setChecking] = useState(false);
  const [copyStatus, setCopyStatus] = useState('idle');

  const tokenRef = useRef(null);
  const activeOrderIdRef = useRef(orderId);
  const mountedRef = useRef(true);
  const inFlightForRef = useRef(null);
  const pausedUntilRef = useRef(0);

  const checkStatus = useCallback(
    async ({ manual = false } = {}) => {
      const token = tokenRef.current;
      if (!token) {
        if (activeOrderIdRef.current === orderId) setPhase('missing');
        return;
      }
      if (inFlightForRef.current === orderId) return;

      inFlightForRef.current = orderId;
      if (manual) setChecking(true);

      try {
        const payload = await clientRequest(
          `/api/gift-cards/orders/${encodeURIComponent(orderId)}`,
          { headers: { 'X-Gift-Card-Receipt-Token': token } }
        );

        if (!mountedRef.current || activeOrderIdRef.current !== orderId) return;
        if (!payload?.order) {
          const invalid = new Error(
            'We could not load this order right now. Please try again shortly.'
          );
          invalid.status = 502;
          throw invalid;
        }

        setOrder(payload.order);
        setGiftCard(payload.giftCard || payload.order.giftCard || null);
        setPhase('ready');
        setCheckError('');
        setLoadError('');
        pausedUntilRef.current = 0;
      } catch (error) {
        if (!mountedRef.current || activeOrderIdRef.current !== orderId) return;

        if (
          error?.status === 404 ||
          error?.errorCode === 'GIFT_CARD_ORDER_NOT_FOUND'
        ) {
          // Expired, unknown and wrong-token receipts all look the same. The
          // local receipt is no longer usable, so drop it and the non-secret
          // recent-order pointer.
          const storage = getGiftCardStorage();
          forgetGiftCardReceiptToken(storage, orderId);
          const recent = readGiftCardRecentOrder(storage);
          if (recent?.orderId === orderId) forgetGiftCardRecentOrder(storage);
          forgetGiftCardCheckoutDetails(
            getGiftCardSessionStorage(),
            orderId
          );
          tokenRef.current = null;
          setOrder(null);
          setGiftCard(null);
          setCheckoutDetails(null);
          setCheckError('');
          setLoadError('');
          setPhase('missing');
          return;
        }

        if (error?.status === 429 || error?.errorCode === 'RATE_LIMITED') {
          pausedUntilRef.current = Date.now() + 15000;
        }

        const message = giftCardClientErrorMessage(
          error,
          'We could not check this order right now. Please try again shortly.'
        );

        if (order) {
          setCheckError(message);
        } else {
          setLoadError(message);
          setPhase('error');
        }
      } finally {
        if (inFlightForRef.current === orderId) {
          inFlightForRef.current = null;
        }
        if (mountedRef.current && activeOrderIdRef.current === orderId) {
          setChecking(false);
        }
      }
    },
    [order, orderId]
  );

  // Read the receipt from this browser's localStorage, then load once. The
  // token is only ever sent in the BFF request header.
  useEffect(() => {
    activeOrderIdRef.current = orderId;
    mountedRef.current = true;

    const storage = getGiftCardStorage();
    const token = readGiftCardReceiptToken(storage, orderId);
    tokenRef.current = token;
    setCheckoutDetails(
      readGiftCardCheckoutDetails(getGiftCardSessionStorage(), orderId)
    );
    setOrder(null);
    setGiftCard(null);
    setCheckError('');
    setLoadError('');
    setChecking(false);
    setCopyStatus('idle');
    pausedUntilRef.current = 0;

    if (!token) {
      setPhase('missing');
    } else {
      setPhase('loading');
      checkStatus();
    }

    return () => {
      mountedRef.current = false;
    };
    // checkStatus is intentionally excluded here: it changes when `order`
    // updates, and this effect must only run for a (re)mount or new order id.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId]);

  const status = order?.status || '';
  const shouldPoll = phase === 'ready' && shouldPollGiftCardOrder(status);
  const terminal = Boolean(order) && isGiftCardOrderTerminalStatus(status);

  // While payment is pending (or paid but not yet fulfilled) refresh every few
  // seconds. Terminal states stop the timer; manual "Check status" still works.
  useEffect(() => {
    if (!shouldPoll) return undefined;

    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      if (Date.now() < pausedUntilRef.current) return;
      checkStatus();
    }, GIFT_CARD_POLL_MS);

    return () => clearInterval(timer);
  }, [shouldPoll, checkStatus]);

  useEffect(() => {
    if (!shouldPoll || typeof document === 'undefined') return undefined;

    function handleVisibility() {
      if (document.hidden) return;
      if (Date.now() < pausedUntilRef.current) return;
      checkStatus();
    }

    document.addEventListener('visibilitychange', handleVisibility);
    return () =>
      document.removeEventListener('visibilitychange', handleVisibility);
  }, [shouldPoll, checkStatus]);

  function handleCheck() {
    pausedUntilRef.current = 0;
    checkStatus({ manual: true });
  }

  async function handleCopy() {
    const code = giftCard?.code || order?.giftCard?.code;
    if (!code) return;

    try {
      if (
        typeof navigator === 'undefined' ||
        !navigator.clipboard ||
        typeof navigator.clipboard.writeText !== 'function'
      ) {
        throw new Error('Clipboard is not available');
      }
      await navigator.clipboard.writeText(code);
      setCopyStatus('copied');
      window.setTimeout(() => {
        setCopyStatus((current) => (current === 'copied' ? 'idle' : current));
      }, 2500);
    } catch (error) {
      setCopyStatus('error');
    }
  }

  const meta = giftCardOrderStatusMeta(status);
  const card =
    order?.status === 'fulfilled' ? giftCard || order?.giftCard : null;
  const reversedMinor = Number(order?.reversedMinor) || 0;
  const shortfallMinor = Number(order?.shortfallMinor) || 0;
  const authorizationExpiry = checkoutDetails?.authorizationExpires
    ? formatGiftCardDate(checkoutDetails.authorizationExpires)
    : '';
  const hasCheckoutDetails = Boolean(
    checkoutDetails &&
      (checkoutDetails.instructions || checkoutDetails.authorizationCode)
  );

  return (
    <div className="mx-auto max-w-[80rem] px-5 pb-20 pt-[104px] sm:px-8 lg:px-12 lg:pb-24 lg:pt-[124px]">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="eyebrow">Gift card order</p>
          <h1 className="display-sm mt-4 max-w-3xl">Your gift card order</h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-ink-soft">
            Follow your purchase from payment to a ready-to-use gift card.
            Payment is confirmed by the provider before a card is issued.
          </p>
        </div>
        <Link href="/gift-cards" className="link-arrow">
          Buy another gift card
        </Link>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
        <div>
          {phase === 'loading' ? <LoadingOrder /> : null}

          {phase === 'missing' ? (
            <section className="rounded-3xl border border-[#ebe8e1] bg-white p-7 sm:p-9">
              <h2 className="text-2xl font-semibold tracking-[-0.03em]">
                {GIFT_CARD_ORDER_MISSING_TITLE}
              </h2>
              <p className="mt-3 text-sm leading-6 text-ink-soft">
                {GIFT_CARD_ORDER_NOT_FOUND_MESSAGE}
              </p>
              <p className="mt-3 text-sm leading-6 text-ink-soft">
                For your security, order details are only kept in the browser
                where the purchase was started, for 30 days. We cannot tell
                whether an order exists from a different browser.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <Link href="/gift-cards" className="btn-dark justify-center">
                  Buy a gift card
                </Link>
                <Link
                  href="/gift-cards/balance"
                  className="btn-outline justify-center"
                >
                  Check a gift card balance
                </Link>
              </div>
              <p className="mt-6 text-sm leading-6 text-ink-muted">
                Started the purchase but use a different browser now? Contact
                support with the email address you used and the time of the
                order.
              </p>
            </section>
          ) : null}

          {phase === 'error' ? (
            <section className="rounded-3xl border border-[#ebe8e1] bg-white p-7 sm:p-9">
              <h2 className="text-2xl font-semibold tracking-[-0.03em]">
                We could not load this order
              </h2>
              <p className="mt-3 text-sm leading-6 text-ink-soft" role="alert">
                {loadError ||
                  'We could not load this order right now. Please try again shortly.'}
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  className="btn-dark justify-center"
                  onClick={handleCheck}
                  disabled={checking}
                  aria-busy={checking}
                >
                  {checking ? 'Checking…' : 'Try again'}
                </button>
                <Link href="/gift-cards" className="btn-outline justify-center">
                  Back to gift cards
                </Link>
              </div>
            </section>
          ) : null}

          {phase === 'ready' && order ? (
            <>
              <section
                aria-labelledby="gift-card-order-status-heading"
                className={`rounded-3xl border p-7 sm:p-9 ${
                  TONE_CLASSES[meta.tone] || TONE_CLASSES.slate
                }`}
              >
                <p className="text-xs font-semibold uppercase tracking-[0.14em] opacity-80">
                  Order status
                </p>
                <h2
                  id="gift-card-order-status-heading"
                  className="mt-2 text-2xl font-semibold tracking-[-0.02em]"
                >
                  {meta.label}
                </h2>
                <p className="mt-3 text-sm leading-6">
                  {giftCardOrderStatusCopy(order.status)}
                </p>
                {order.failureCode ? (
                  <p className="mt-3 text-sm">
                    Reason code:{' '}
                    <span className="font-mono font-semibold">
                      {order.failureCode}
                    </span>
                  </p>
                ) : null}
                <p className="mt-5 text-xs opacity-80">
                  Reference{' '}
                  <span className="font-mono font-semibold">
                    {order.reference}
                  </span>
                </p>
              </section>

              <div className="mt-6 flex flex-col gap-4 rounded-2xl bg-[#f7f6f2] p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-sm leading-6 text-ink-soft">
                  {shouldPoll
                    ? 'We check the status automatically every few seconds. You can also check now.'
                    : terminal
                      ? 'This order has reached a final state. Use “Check status” if anything changes.'
                      : 'Use “Check status” to refresh this order.'}
                  {checkError ? (
                    <p role="alert" className="mt-2 text-sm text-red-700">
                      {checkError}
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  className="btn-outline shrink-0 justify-center"
                  onClick={handleCheck}
                  disabled={checking}
                  aria-busy={checking}
                >
                  {checking ? 'Checking…' : 'Check status'}
                </button>
              </div>

              {order.status === 'fulfilled' && card?.code ? (
                <section
                  aria-labelledby="gift-card-code-heading"
                  className="mt-8 rounded-3xl border border-[#ebe8e1] bg-white p-7 sm:p-9"
                >
                  <h2
                    id="gift-card-code-heading"
                    className="text-xl font-semibold tracking-[-0.02em]"
                  >
                    Your gift card
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-ink-soft">
                    Treat this code like cash. Anyone who has it can spend the
                    balance.
                  </p>
                  <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
                    <code className="block flex-1 break-all rounded-xl bg-[#f7f6f2] px-4 py-3 font-mono text-lg font-semibold tracking-[0.06em] text-ink">
                      {card.code}
                    </code>
                    <button
                      type="button"
                      className="btn-dark shrink-0 justify-center"
                      onClick={handleCopy}
                    >
                      {copyStatus === 'copied' ? 'Copied' : 'Copy code'}
                    </button>
                  </div>
                  {copyStatus === 'error' ? (
                    <p role="alert" className="mt-2 text-sm text-red-700">
                      We could not copy the code automatically. Select it and
                      copy it manually.
                    </p>
                  ) : null}
                  <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-3">
                    <div>
                      <dt className="text-ink-muted">Remaining balance</dt>
                      <dd className="mt-1 text-lg font-semibold">
                        {formatMinorAmount(
                          card.balanceMinor,
                          card.currency || order.currency
                        ) || '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-ink-muted">Card status</dt>
                      <dd className="mt-1 font-medium">
                        {giftCardCardStatusLabel(card.status)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-ink-muted">Expires</dt>
                      <dd className="mt-1 font-medium">
                        {card.expiresAt
                          ? formatGiftCardExpiry(card.expiresAt)
                          : 'No expiry date'}
                      </dd>
                    </div>
                  </dl>
                </section>
              ) : null}

              {reversedMinor > 0 || shortfallMinor > 0 ? (
                <section className="mt-8 rounded-3xl border border-[#e6e2da] bg-white p-7">
                  <h2 className="text-xl font-semibold tracking-[-0.02em]">
                    Reversal details
                  </h2>
                  <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-3">
                    <div>
                      <dt className="text-ink-muted">Reversed</dt>
                      <dd className="mt-1 font-medium">
                        {formatMinorAmount(reversedMinor, order.currency) ||
                          '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-ink-muted">Shortfall</dt>
                      <dd className="mt-1 font-medium">
                        {formatMinorAmount(shortfallMinor, order.currency) ||
                          '—'}
                      </dd>
                    </div>
                    {order.reversedAt ? (
                      <div>
                        <dt className="text-ink-muted">Reversed at</dt>
                        <dd className="mt-1 font-medium">
                          {formatGiftCardDate(order.reversedAt)}
                        </dd>
                      </div>
                    ) : null}
                  </dl>
                  {shortfallMinor > 0 ? (
                    <p className="mt-4 text-sm leading-6 text-ink-soft">
                      We could not recover{' '}
                      {formatMinorAmount(shortfallMinor, order.currency)} from
                      the card. Our support team will follow up about the
                      shortfall.
                    </p>
                  ) : null}
                </section>
              ) : null}

              {order.provider === 'stripe' && shouldPoll ? (
                <section className="mt-8 rounded-3xl border border-[#e6e2da] bg-[#f7f6f2] p-6">
                  <h2 className="text-base font-semibold text-ink">
                    Card confirmation is not available on this site
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-ink-soft">
                    This order was started with Stripe, but this site cannot
                    show or complete a Stripe card payment. Opening this page
                    does not confirm payment. If you have already paid, use
                    “Check status” — the order updates once the payment
                    provider confirms it.
                  </p>
                </section>
              ) : null}

              {hasCheckoutDetails && order.status === 'pending_payment' ? (
                <section className="mt-8 rounded-3xl border border-[#e6e2da] bg-white p-7 sm:p-9">
                  <h2 className="text-xl font-semibold tracking-[-0.02em]">
                    Payment instructions
                  </h2>
                  {checkoutDetails.instructions ? (
                    <p className="mt-3 whitespace-pre-line text-sm leading-6 text-ink-soft">
                      {checkoutDetails.instructions}
                    </p>
                  ) : null}
                  {checkoutDetails.authorizationCode ? (
                    <p className="mt-4 text-sm text-ink-soft">
                      Authorization code:{' '}
                      <code className="rounded bg-[#f7f6f2] px-2 py-1 font-mono font-semibold text-ink">
                        {checkoutDetails.authorizationCode}
                      </code>
                    </p>
                  ) : null}
                  {authorizationExpiry ? (
                    <p className="mt-2 text-sm text-ink-muted">
                      Use it before {authorizationExpiry}.
                    </p>
                  ) : null}
                </section>
              ) : null}
            </>
          ) : null}
        </div>

        {phase === 'ready' && order ? (
          <aside className="lg:sticky lg:top-28 lg:self-start">
            <div className="rounded-3xl border border-[#ebe8e1] bg-white p-7">
              <h2 className="text-lg font-semibold tracking-[-0.02em]">
                Order summary
              </h2>
              <dl className="mt-5 grid gap-4">
                <SummaryItem label="Reference">
                  <span className="font-mono">{order.reference}</span>
                </SummaryItem>
                <SummaryItem label="Amount">
                  {formatMinorAmount(order.amountMinor, order.currency) ||
                    '—'}{' '}
                  <span className="text-ink-muted">({order.currency})</span>
                </SummaryItem>
                <SummaryItem label="Payment provider">
                  {giftCardProviderLabel(order.provider)}
                </SummaryItem>
                <SummaryItem label="Payment method">
                  {giftCardMethodLabel(order.method)}
                </SummaryItem>
                <SummaryItem label="Purchaser">
                  {order.purchaserName}
                </SummaryItem>
                <SummaryItem label="Recipient">
                  {order.recipientName || order.purchaserName}
                </SummaryItem>
                <SummaryItem label="Created">
                  {formatGiftCardDate(order.createdAt)}
                </SummaryItem>
                <SummaryItem label="Paid">
                  {order.paidAt ? formatGiftCardDate(order.paidAt) : ''}
                </SummaryItem>
                <SummaryItem label="Fulfilled">
                  {order.fulfilledAt
                    ? formatGiftCardDate(order.fulfilledAt)
                    : ''}
                </SummaryItem>
              </dl>
            </div>
            <p className="mt-4 text-xs leading-5 text-ink-muted">
              Order details are shown only in this browser. The secure receipt
              is kept here for up to 30 days and is never placed in a web
              address.
            </p>
          </aside>
        ) : null}
      </div>
    </div>
  );
}
