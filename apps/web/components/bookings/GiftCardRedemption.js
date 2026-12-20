import { useId, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { formatMinorAmount } from '@visit-zimbabwe/shared/money';
import { clientRequest } from '../../lib/client-request';
import {
  sessionNoticeFromError,
  signInPath,
} from '../../lib/session-notice';
import {
  createGiftCardIdempotencyKey,
  giftCardErrorMessage,
  giftCardIneligibilityMessage,
  isBookingGiftCardEligible,
  validateGiftCardCode,
} from '../../lib/gift-card-redemption';

const FALLBACK_ERROR = 'We could not apply that gift card. Please try again.';

// A retry with the same key is safe for an in-flight request or a lost
// response. Any other failure is expected to be the same answer, so the next
// submission gets a fresh key.
function shouldReuseAttempt(error) {
  return (
    error?.status === 0 ||
    error?.errorCode === 'NETWORK_ERROR' ||
    error?.errorCode === 'IDEMPOTENCY_IN_PROGRESS'
  );
}

export default function GiftCardRedemption({ booking, bookingId, onRedeemed }) {
  const router = useRouter();
  const headingId = useId();
  const inputId = useId();
  const errorId = useId();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const attemptKey = useRef('');

  const bookingRef = String(booking?.id || bookingId || '');

  if (!isBookingGiftCardEligible(booking)) {
    return (
      <section
        aria-labelledby={headingId}
        className="mt-5 rounded-3xl border border-[#ebe8e1] bg-white p-6 sm:p-8"
      >
        <p className="eyebrow">Gift card</p>
        <h2
          id={headingId}
          className="mt-2 text-xl font-semibold tracking-[-0.02em] text-ink"
        >
          Gift card redemption
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-ink-soft">
          {giftCardIneligibilityMessage(booking)}
        </p>
      </section>
    );
  }

  const currency = booking.currency || 'USD';
  const credit =
    Number.isFinite(Number(booking.giftCardCreditMinor)) &&
    Number(booking.giftCardCreditMinor) > 0
      ? Number(booking.giftCardCreditMinor)
      : 0;
  const amountDue = Number(booking.amountDueMinor);
  const hasAmountDue =
    booking.amountDueMinor !== null &&
    booking.amountDueMinor !== undefined &&
    Number.isFinite(amountDue) &&
    amountDue > 0;

  const handleChange = (event) => {
    // The attempt key belongs to one code: editing it must retry as a new
    // request rather than replaying the previous answer.
    attemptKey.current = '';
    setCode(event.target.value.toUpperCase());
    setError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (busy) return;

    const checked = validateGiftCardCode(code);

    if (!checked.valid) {
      setError(checked.message);
      return;
    }

    if (!attemptKey.current) {
      attemptKey.current = createGiftCardIdempotencyKey();
    }

    setBusy(true);
    setError('');

    try {
      const payload = await clientRequest(
        `/api/bookings/${encodeURIComponent(bookingRef)}/gift-cards`,
        {
          method: 'POST',
          headers: { 'Idempotency-Key': attemptKey.current },
          body: { code: checked.value },
        }
      );

      attemptKey.current = '';
      setCode('');
      onRedeemed?.(payload);
    } catch (requestError) {
      if (requestError?.status === 401) {
        router.replace(
          signInPath(
            `/account/bookings/${bookingRef}`,
            sessionNoticeFromError(requestError)
          )
        );
        return;
      }

      if (!shouldReuseAttempt(requestError)) attemptKey.current = '';
      setError(giftCardErrorMessage(requestError, FALLBACK_ERROR));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      aria-labelledby={headingId}
      className="mt-5 rounded-3xl border border-[#ebe8e1] bg-white p-6 sm:p-8"
    >
      <p className="eyebrow">Gift card</p>
      <h2
        id={headingId}
        className="mt-2 text-xl font-semibold tracking-[-0.02em] text-ink"
      >
        Apply a gift card
      </h2>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-ink-soft">
        Use a gift card to reduce the amount due on this booking. We will apply
        up to the remaining balance on the card.
      </p>
      {credit > 0 ? (
        <p className="mt-2 text-sm leading-6 text-ink-soft">
          Gift card credit applied so far:{' '}
          <span className="font-medium text-ink">
            {formatMinorAmount(credit, currency)}
          </span>
          {hasAmountDue
            ? ` — ${formatMinorAmount(amountDue, currency)} still due.`
            : '.'}
        </p>
      ) : null}
      {hasAmountDue && credit === 0 ? (
        <p className="mt-2 text-sm leading-6 text-ink-soft">
          Amount due:{' '}
          <span className="font-medium text-ink">
            {formatMinorAmount(amountDue, currency)}
          </span>
        </p>
      ) : null}

      <form className="mt-5 max-w-md" onSubmit={handleSubmit} noValidate>
        <label htmlFor={inputId} className="label">
          Gift card code
        </label>
        <input
          id={inputId}
          name="giftCardCode"
          type="text"
          value={code}
          onChange={handleChange}
          maxLength={80}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder="GIFT-XXXX-XXXX-XXXX"
          className="field font-mono uppercase"
          disabled={busy}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? errorId : undefined}
        />

        {error ? (
          <p
            id={errorId}
            role="alert"
            className="mt-3 text-sm leading-6 text-red-700"
          >
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          className="btn-dark btn-sm mt-4"
          disabled={busy}
          aria-busy={busy}
        >
          {busy ? 'Applying gift card…' : 'Apply gift card'}
        </button>
      </form>
    </section>
  );
}
