import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { formatMinorAmount } from '@visit-zimbabwe/shared/money';
import { clientRequest } from '../../lib/client-request';
import {
  amountPayableNow,
  buildCheckoutReturnUrl,
  checkoutProvidersForCurrency,
  defaultMethodForProvider,
  isPaymentPending,
  isSafeProviderUrl,
  methodsForProvider,
  needsPhoneForMethod,
  paymentAttemptStatusLabel,
  paymentEligibility,
  paymentMethodLabel,
  paymentPurposeLabel,
  providerLabel,
  validatePaymentRequest,
} from '../../lib/payments';
import {
  bookingFinancialErrorMessage,
  formatBookingDateTime,
} from '../../lib/bookings';
import {
  sessionNoticeFromError,
  signInPath,
} from '../../lib/session-notice';

const POLL_INTERVAL_MS = 5000;

function badgeClass(status) {
  if (status === 'succeeded') return 'bg-accent-soft text-accent-dark';
  if (status === 'failed') return 'bg-[#fdf0ed] text-[#8f2d1e]';
  if (status === 'cancelled') return 'bg-[#f3f1eb] text-ink-muted';
  if (status === 'processing' || status === 'requires_action') {
    return 'bg-[#fdf3e7] text-[#8a4b12]';
  }
  return 'bg-[#f3f1eb] text-ink-muted';
}

function AttemptBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[0.6875rem] font-semibold uppercase tracking-[0.08em] ${badgeClass(
        status
      )}`}
    >
      {paymentAttemptStatusLabel(status)}
    </span>
  );
}

export default function BookingCheckout({
  booking,
  bookingId,
  refreshKey = 0,
  onSettled,
}) {
  const router = useRouter();
  const [loadStatus, setLoadStatus] = useState('loading');
  const [loadError, setLoadError] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const [schedule, setSchedule] = useState(null);
  const [products, setProducts] = useState([]);
  const [attempt, setAttempt] = useState(null);
  const [provider, setProvider] = useState('');
  const [method, setMethod] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [syncError, setSyncError] = useState('');
  const [redirecting, setRedirecting] = useState(false);
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [syncBusy, setSyncBusy] = useState(false);
  const [cancelBusy, setCancelBusy] = useState(false);
  const [attemptKey, setAttemptKey] = useState('');

  const onSettledRef = useRef(onSettled);
  onSettledRef.current = onSettled;
  const returnHandledRef = useRef(false);

  const currency = booking?.currency || 'USD';

  useEffect(() => {
    if (!router.isReady) return undefined;

    let active = true;
    const controller = new AbortController();

    async function load() {
      setLoadStatus('loading');
      setLoadError('');

      try {
        const [schedulePayload, paymentsPayload, productsPayload] =
          await Promise.all([
            clientRequest(
              `/api/bookings/${encodeURIComponent(bookingId)}/payment-schedule`,
              { signal: controller.signal }
            ),
            clientRequest(
              `/api/payments?booking=${encodeURIComponent(bookingId)}`,
              { signal: controller.signal }
            ),
            clientRequest('/api/gift-cards/products', {
              signal: controller.signal,
            }),
          ]);

        if (!active) return;

        const paymentList = Array.isArray(paymentsPayload?.payments)
          ? paymentsPayload.payments
          : [];
        const productList = Array.isArray(productsPayload?.products)
          ? productsPayload.products
          : [];
        const returning =
          router.query.checkout === 'return' && !returnHandledRef.current;

        if (router.query.checkout !== 'return') returnHandledRef.current = false;

        let nextAttempt = paymentList.find((entry) => entry.active) || null;

        if (returning) {
          nextAttempt = paymentList[0] || nextAttempt;
        }

        // If a payment is still pending (including the return from a provider
        // redirect), ask the API to sync its provider status before showing it.
        if (nextAttempt && isPaymentPending(nextAttempt.status)) {
          try {
            const syncPayload = await clientRequest(
              `/api/payments/${encodeURIComponent(nextAttempt.id)}/sync`,
              { method: 'POST', signal: controller.signal }
            );
            if (!active) return;
            if (syncPayload?.payment) nextAttempt = syncPayload.payment;
          } catch (syncRequestError) {
            if (!active) return;
            if (syncRequestError?.status === 401) {
              router.replace(
                signInPath(
                  `/account/bookings/${bookingId}`,
                  sessionNoticeFromError(syncRequestError)
                )
              );
              return;
            }
            setSyncError(
              bookingFinancialErrorMessage(
                syncRequestError,
                'We could not check that payment. Use “Check status” to try again.'
              )
            );
          }
        }

        setSchedule(schedulePayload?.schedule || null);
        setProducts(productList);
        setAttempt(nextAttempt);
        setLoadStatus('ready');

        if (returning) {
          // Remove the return marker before refreshing the page so a remount
          // does not run the sync/return path twice.
          returnHandledRef.current = true;
          await router.replace(
            { pathname: router.pathname, query: { bookingId } },
            undefined,
            { shallow: true }
          );

          if (nextAttempt?.status === 'succeeded') {
            onSettledRef.current?.(
              'Your payment was successful. Thank you for booking with us.'
            );
          } else if (
            nextAttempt &&
            ['failed', 'cancelled'].includes(nextAttempt.status)
          ) {
            onSettledRef.current?.(
              'Your payment was not completed. You can try again below.'
            );
          }
        } else if (nextAttempt?.status === 'succeeded') {
          onSettledRef.current?.(
            'Your payment was successful. Thank you for booking with us.'
          );
        }
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          router.replace(
            signInPath(
              `/account/bookings/${bookingId}`,
              sessionNoticeFromError(requestError)
            )
          );
          return;
        }

        setLoadError(
          bookingFinancialErrorMessage(
            requestError,
            'We could not load the payment options. Please try again.'
          )
        );
        setLoadStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [bookingId, refreshKey, retryKey, router, router.isReady, router.query.checkout, router.pathname]);

  // Poll an in-flight payment until it settles. `requires_capture` is left for
  // an administrator to capture, so polling stops there and Check status is
  // still available.
  useEffect(() => {
    if (!attempt?.id || !isPaymentPending(attempt.status)) return undefined;
    if (attempt.status === 'requires_capture') return undefined;

    let active = true;
    let inFlight = false;

    async function check() {
      if (inFlight) return;
      inFlight = true;

      try {
        const payload = await clientRequest(
          `/api/payments/${encodeURIComponent(attempt.id)}/sync`,
          { method: 'POST' }
        );

        if (!active) return;

        const updated = payload?.payment;

        if (!updated) return;

        setAttempt(updated);
        setSyncError('');

        if (updated.status === 'succeeded') {
          onSettledRef.current?.(
            'Your payment was successful. Thank you for booking with us.'
          );
        } else if (['failed', 'cancelled'].includes(updated.status)) {
          onSettledRef.current?.(
            'Your payment was not completed. You can try again below.'
          );
        }
      } catch (requestError) {
        if (!active) return;

        if (requestError?.status === 401) {
          router.replace(
            signInPath(
              `/account/bookings/${bookingId}`,
              sessionNoticeFromError(requestError)
            )
          );
          return;
        }

        setSyncError(
          bookingFinancialErrorMessage(
            requestError,
            'We could not check that payment. Please try again.'
          )
        );
      } finally {
        inFlight = false;
      }
    }

    const timer = setInterval(check, POLL_INTERVAL_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [attempt?.id, attempt?.status, bookingId, router]);

  const checkoutProviders = checkoutProvidersForCurrency(products, currency);
  const selectedProvider = checkoutProviders.includes(provider)
    ? provider
    : checkoutProviders[0] || '';
  const methodOptions = methodsForProvider(selectedProvider);
  const selectedMethod = methodOptions.includes(method)
    ? method
    : defaultMethodForProvider(selectedProvider) || '';
  const showPhone = needsPhoneForMethod(selectedProvider, selectedMethod);
  const due = amountPayableNow(booking, schedule);
  const eligibility = paymentEligibility(booking);

  const clearAttemptKey = () => setAttemptKey('');

  const handleProviderChange = (nextProvider) => {
    setProvider(nextProvider);
    setMethod(defaultMethodForProvider(nextProvider));
    setPhone('');
    setError('');
    clearAttemptKey();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (busy || redirecting || !selectedProvider) return;

    const validation = validatePaymentRequest({
      booking: bookingId,
      provider: selectedProvider,
      method: selectedMethod,
      phone: showPhone ? phone : '',
      returnUrl:
        typeof window !== 'undefined'
          ? buildCheckoutReturnUrl(window.location.origin, bookingId)
          : '',
    });

    if (!validation.valid) {
      setError(
        Object.values(validation.errors)[0] || 'Check your payment details.'
      );
      return;
    }

    const key =
      attemptKey ||
      (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `booking-payment-${Date.now()}-${Math.random().toString(36).slice(2)}`);

    if (!attemptKey) setAttemptKey(key);

    setBusy(true);
    setError('');
    setSyncError('');

    try {
      const payload = await clientRequest('/api/payments', {
        method: 'POST',
        headers: { 'Idempotency-Key': key },
        body: validation.value,
      });

      const payment = payload?.payment;

      if (!payment?.id) {
        throw new Error('The API returned an unexpected payment response.');
      }

      setAttemptKey('');
      setAttempt(payment);

      if (payment.redirectUrl) {
        if (isSafeProviderUrl(payment.redirectUrl)) {
          setRedirecting(true);
          window.location.assign(payment.redirectUrl);
          return;
        }

        setError(
          'The payment provider returned an invalid checkout address. Please cancel the payment and try again.'
        );
        return;
      }

      if (payment.status === 'succeeded') {
        onSettledRef.current?.(
          'Your payment was successful. Thank you for booking with us.'
        );
      } else if (payload?.clientSecret) {
        setError(
          'Card confirmation is not available in this checkout yet. Cancel this payment and choose another method.'
        );
      }
    } catch (requestError) {
      if (requestError?.status === 401) {
        router.replace(
          signInPath(
            `/account/bookings/${bookingId}`,
            sessionNoticeFromError(requestError)
          )
        );
        return;
      }

      if (
        requestError?.status !== 0 &&
        requestError?.errorCode !== 'NETWORK_ERROR' &&
        requestError?.errorCode !== 'IDEMPOTENCY_IN_PROGRESS'
      ) {
        setAttemptKey('');
      }

      setError(
        bookingFinancialErrorMessage(
          requestError,
          'We could not start that payment. Please try again.'
        )
      );
    } finally {
      setBusy(false);
    }
  };

  const syncNow = async () => {
    if (!attempt?.id || syncBusy) return;

    setSyncBusy(true);
    setSyncError('');

    try {
      const payload = await clientRequest(
        `/api/payments/${encodeURIComponent(attempt.id)}/sync`,
        { method: 'POST' }
      );
      const updated = payload?.payment;

      if (updated) {
        setAttempt(updated);
        if (updated.status === 'succeeded') {
          onSettledRef.current?.(
            'Your payment was successful. Thank you for booking with us.'
          );
        } else if (['failed', 'cancelled'].includes(updated.status)) {
          onSettledRef.current?.(
            'Your payment was not completed. You can try again below.'
          );
        }
      }
    } catch (requestError) {
      if (requestError?.status === 401) {
        router.replace(
          signInPath(
            `/account/bookings/${bookingId}`,
            sessionNoticeFromError(requestError)
          )
        );
        return;
      }
      setSyncError(
        bookingFinancialErrorMessage(
          requestError,
          'We could not check that payment. Please try again.'
        )
      );
    } finally {
      setSyncBusy(false);
    }
  };

  const cancelAttempt = async () => {
    if (!attempt?.id || cancelBusy) return;

    setCancelBusy(true);
    setSyncError('');

    try {
      await clientRequest(
        `/api/payments/${encodeURIComponent(attempt.id)}/cancel`,
        { method: 'POST' }
      );
      setConfirmingCancel(false);
      setAttempt(null);
      onSettledRef.current?.(
        'Your payment attempt was cancelled. You can start a new payment below.'
      );
    } catch (requestError) {
      if (requestError?.status === 401) {
        router.replace(
          signInPath(
            `/account/bookings/${bookingId}`,
            sessionNoticeFromError(requestError)
          )
        );
        return;
      }
      setSyncError(
        bookingFinancialErrorMessage(
          requestError,
          'We could not cancel that payment. Please try again.'
        )
      );
    } finally {
      setCancelBusy(false);
    }
  };

  if (loadStatus === 'loading') {
    return (
      <section
        className="mt-5 rounded-3xl border border-[#ebe8e1] bg-white p-6 sm:p-8"
        aria-label="Pay online"
      >
        <p role="status" aria-live="polite" className="text-sm font-semibold text-ink">
          Pay online
        </p>
        <p className="mt-2 text-sm text-ink-muted">Loading payment options…</p>
      </section>
    );
  }

  if (loadStatus === 'error') {
    return (
      <section
        className="mt-5 rounded-3xl border border-[#ebe8e1] bg-white p-6 sm:p-8"
        aria-label="Pay online"
      >
        <div role="alert">
          <p className="text-sm font-semibold text-ink">Pay online</p>
          <p className="mt-2 text-sm leading-6 text-ink-soft">
            {loadError || 'We could not load the payment options.'}
          </p>
          <button
            type="button"
            className="btn-outline btn-sm mt-4"
            onClick={() => setRetryKey((key) => key + 1)}
          >
            Try again
          </button>
        </div>
      </section>
    );
  }

  if (attempt) {
    const applied = attempt.redirectUrl && isSafeProviderUrl(attempt.redirectUrl);

    return (
      <section
        className="mt-5 rounded-3xl border border-[#ebe8e1] bg-white p-6 sm:p-8"
        aria-labelledby="booking-checkout-heading"
      >
        <p className="eyebrow">Payments</p>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3
              id="booking-checkout-heading"
              className="text-xl font-semibold tracking-[-0.02em] text-ink"
            >
              {redirecting
                ? 'Redirecting to payment provider…'
                : attempt.status === 'requires_reconciliation'
                  ? 'Payment needs review'
                  : 'Payment in progress'}
            </h3>
            <p className="mt-1 text-sm leading-6 text-ink-soft">
              {attempt.reference ? `Reference ${attempt.reference} · ` : ''}
              {paymentPurposeLabel(attempt.purpose)} ·{' '}
              {formatMinorAmount(attempt.amountMinor, attempt.currency || currency)}
              {' · '}
              {providerLabel(attempt.provider)}
              {' · '}
              {paymentMethodLabel(attempt.method)}
            </p>
          </div>
          <AttemptBadge status={attempt.status} />
        </div>

        {redirecting ? (
          <p role="status" className="mt-4 text-sm leading-6 text-ink-soft">
            We are taking you to the secure payment provider. After paying you
            will return to this page and we will check the payment status.
          </p>
        ) : null}

        {attempt.instructions ? (
          <p className="mt-4 rounded-xl bg-[#f7f6f2] px-4 py-3 text-sm leading-6 text-ink-soft">
            {attempt.instructions}
          </p>
        ) : null}

        {attempt.authorizationCode ? (
          <p className="mt-3 text-sm leading-6 text-ink-soft">
            <span className="font-medium text-ink">Authorization code:</span>{' '}
            <span className="font-mono">{attempt.authorizationCode}</span>
            {attempt.authorizationExpires
              ? ` · expires ${formatBookingDateTime(attempt.authorizationExpires) || '—'}`
              : ''}
          </p>
        ) : null}

        {isPaymentPending(attempt.status) && !redirecting ? (
          <p className="mt-4 text-sm leading-6 text-ink-soft">
            We are checking this payment automatically. You can also check its
            status now or cancel the attempt.
          </p>
        ) : null}

        {attempt.status === 'requires_capture' ? (
          <p className="mt-4 text-sm leading-6 text-ink-soft">
            The payment is authorised and is waiting for capture by our team.
          </p>
        ) : null}

        {attempt.status === 'requires_reconciliation' ? (
          <p role="status" className="mt-4 rounded-xl bg-[#fdf3e7] px-4 py-3 text-sm leading-6 text-[#8a4b12]">
            We could not confirm whether the provider accepted this payment.
            Do not start another payment. Use Check status to retry the same
            payment; our team also reconciles it automatically.
          </p>
        ) : null}

        {attempt.failureMessage ? (
          <p className="mt-4 text-sm leading-6 text-ink-soft">
            {attempt.failureMessage}
          </p>
        ) : null}

        {syncError ? (
          <p role="alert" className="mt-3 text-sm leading-6 text-red-700">
            {syncError}
          </p>
        ) : null}

        {!redirecting ? (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              className="btn-outline btn-sm"
              onClick={syncNow}
              disabled={syncBusy || cancelBusy}
              aria-busy={syncBusy}
            >
              {syncBusy ? 'Checking status…' : 'Check status'}
            </button>

            {attempt.status === 'requires_reconciliation' ? null : confirmingCancel ? (
              <>
                <span className="text-sm text-ink-soft">
                  Cancel this payment attempt?
                </span>
                <button
                  type="button"
                  className="btn-dark btn-sm"
                  onClick={cancelAttempt}
                  disabled={cancelBusy}
                  aria-busy={cancelBusy}
                >
                  {cancelBusy ? 'Cancelling…' : 'Yes, cancel payment'}
                </button>
                <button
                  type="button"
                  className="btn-outline btn-sm"
                  onClick={() => setConfirmingCancel(false)}
                  disabled={cancelBusy}
                >
                  Keep payment
                </button>
              </>
            ) : (
              <button
                type="button"
                className="text-sm font-medium text-ink underline underline-offset-4"
                onClick={() => setConfirmingCancel(true)}
              >
                Cancel payment
              </button>
            )}
          </div>
        ) : null}

        {applied && !redirecting ? (
          <div className="mt-4">
            <a
              href={attempt.redirectUrl}
              className="btn-outline btn-sm"
              rel="noreferrer"
            >
              Continue to payment provider
            </a>
          </div>
        ) : null}
      </section>
    );
  }

  if (!eligibility.eligible) {
    return (
      <section
        className="mt-5 rounded-3xl border border-[#ebe8e1] bg-white p-6 sm:p-8"
        aria-label="Pay online"
      >
        <p className="eyebrow">Payments</p>
        <h3 className="mt-2 text-xl font-semibold tracking-[-0.02em] text-ink">
          Pay online
        </h3>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-ink-soft">
          {eligibility.message}
        </p>
      </section>
    );
  }

  if (!due) {
    return (
      <section
        className="mt-5 rounded-3xl border border-[#ebe8e1] bg-white p-6 sm:p-8"
        aria-label="Pay online"
      >
        <p className="eyebrow">Payments</p>
        <h3 className="mt-2 text-xl font-semibold tracking-[-0.02em] text-ink">
          Pay online
        </h3>
        <p className="mt-3 text-sm leading-6 text-ink-soft">
          There is no outstanding balance to pay online right now.
        </p>
      </section>
    );
  }

  if (checkoutProviders.length === 0) {
    return (
      <section
        className="mt-5 rounded-3xl border border-[#ebe8e1] bg-white p-6 sm:p-8"
        aria-label="Pay online"
      >
        <p className="eyebrow">Payments</p>
        <h3 className="mt-2 text-xl font-semibold tracking-[-0.02em] text-ink">
          Pay online
        </h3>
        <p className="mt-3 text-sm leading-6 text-ink-soft">
          Online card and mobile payments are temporarily unavailable for this
          booking. You can apply a gift card below or contact the team for help.
        </p>
      </section>
    );
  }

  return (
    <section
      className="mt-5 rounded-3xl border border-[#ebe8e1] bg-white p-6 sm:p-8"
      aria-labelledby="booking-checkout-heading"
    >
      <p className="eyebrow">Payments</p>
      <h3
        id="booking-checkout-heading"
        className="mt-2 text-xl font-semibold tracking-[-0.02em] text-ink"
      >
        Pay online
      </h3>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-ink-soft">
        Pay {due.label.toLowerCase()} of{' '}
        <span className="font-semibold text-ink">
          {formatMinorAmount(due.amountMinor, currency)}
        </span>{' '}
        now. You will complete the payment with the provider and return here for
        the updated booking status.
      </p>

      <form onSubmit={handleSubmit} className="mt-5 max-w-xl" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="booking-checkout-provider" className="label">
              Payment provider
            </label>
            <select
              id="booking-checkout-provider"
              name="provider"
              value={selectedProvider}
              onChange={(event) => handleProviderChange(event.target.value)}
              className="field"
            >
              {checkoutProviders.map((option) => (
                <option key={option} value={option}>
                  {providerLabel(option)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="booking-checkout-method" className="label">
              Payment method
            </label>
            <select
              id="booking-checkout-method"
              name="method"
              value={selectedMethod}
              onChange={(event) => {
                setMethod(event.target.value);
                setError('');
                clearAttemptKey();
              }}
              className="field"
            >
              {methodOptions.map((option) => (
                <option key={option} value={option}>
                  {paymentMethodLabel(option)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {showPhone ? (
          <div className="mt-4">
            <label htmlFor="booking-checkout-phone" className="label">
              Mobile number
            </label>
            <input
              id="booking-checkout-phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="+263 77 000 0000"
              value={phone}
              onChange={(event) => {
                setPhone(event.target.value);
                setError('');
                clearAttemptKey();
              }}
              className="field"
              aria-describedby="booking-checkout-phone-hint"
            />
            <p
              id="booking-checkout-phone-hint"
              className="mt-2 text-xs leading-5 text-ink-muted"
            >
              We will send the payment prompt to this number.
            </p>
          </div>
        ) : null}

        {error ? (
          <p role="alert" className="mt-4 text-sm leading-6 text-red-700">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          className="btn-accent mt-5 w-full sm:w-auto"
          disabled={busy || redirecting}
          aria-busy={busy}
        >
          {busy ? 'Starting secure payment…' : `Pay ${formatMinorAmount(due.amountMinor, currency)}`}
        </button>
      </form>

      <p className="mt-4 text-xs leading-5 text-ink-muted">
        Payments are processed by the selected provider. Card confirmation is
        not available in this checkout yet; the payment options shown are those
        that can be completed here.
      </p>
    </section>
  );
}
