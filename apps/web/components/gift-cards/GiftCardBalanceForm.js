import { useState } from 'react';
import { clientRequest } from '../../lib/client-request';
import {
  GIFT_CARD_BALANCE_NOT_FOUND_MESSAGE,
  GIFT_CARD_LIMITS,
  formatGiftCardExpiry,
  formatMinorAmount,
  giftCardCardStatusLabel,
  giftCardClientErrorMessage,
  validateGiftCardBalanceInput,
} from '../../lib/gift-cards';
import GiftCardFieldError from './GiftCardFieldError';

const CODE_ID = 'gift-card-balance-code';
const EMAIL_ID = 'gift-card-balance-email';

function inputClassFor(error) {
  return error ? 'field border-red-400' : 'field';
}

export default function GiftCardBalanceForm() {
  const [form, setForm] = useState({ code: '', email: '' });
  const [errors, setErrors] = useState({});
  const [phase, setPhase] = useState('idle');
  const [giftCard, setGiftCard] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  function update(field) {
    return (event) => {
      const value = event.target.value;
      setForm((current) => ({ ...current, [field]: value }));
      setErrors((current) => {
        if (!(field in current)) return current;
        const next = { ...current };
        delete next[field];
        return next;
      });
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (phase === 'checking') return;

    const input = validateGiftCardBalanceInput(form);
    if (!input.valid) {
      setErrors(input.errors);
      setGiftCard(null);
      setErrorMessage('');
      setPhase('idle');
      const first = Object.keys(input.errors)[0];
      if (first && typeof document !== 'undefined') {
        document.getElementById(first === 'code' ? CODE_ID : EMAIL_ID)?.focus();
      }
      return;
    }

    setPhase('checking');
    setErrors({});
    setErrorMessage('');
    setGiftCard(null);

    try {
      const payload = await clientRequest('/api/gift-cards/balance', {
        method: 'POST',
        body: input.value,
      });

      if (!payload?.giftCard) {
        const invalid = new Error(
          'We could not check that gift card right now. Please try again.'
        );
        invalid.status = 502;
        throw invalid;
      }

      setGiftCard(payload.giftCard);
      setPhase('found');
    } catch (error) {
      // The API deliberately returns one indistinguishable 404 for an unknown
      // code, an unknown email, or the wrong pairing. Always use the same
      // copy here too.
      if (
        error?.status === 404 ||
        error?.errorCode === 'GIFT_CARD_NOT_FOUND'
      ) {
        setGiftCard(null);
        setErrorMessage('');
        setPhase('not-found');
        return;
      }

      if (
        error?.status === 400 &&
        error?.errors &&
        typeof error.errors === 'object' &&
        Object.keys(error.errors).length > 0
      ) {
        setErrors(error.errors);
        setErrorMessage('');
        setPhase('idle');
        return;
      }

      setErrorMessage(
        giftCardClientErrorMessage(
          error,
          'We could not check that gift card right now. Please try again.'
        )
      );
      setPhase('error');
    }
  }

  const checking = phase === 'checking';

  return (
    <div>
      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-3xl border border-[#ebe8e1] bg-white p-7 sm:p-9"
      >
        <h2 className="text-xl font-semibold tracking-[-0.02em]">
          Check a gift card balance
        </h2>
        <p className="mt-1 text-sm leading-6 text-ink-muted">
          Enter the gift-card code and the email address used by the purchaser
          or recipient. Both must match the card.
        </p>

        <div className="mt-7 grid gap-5">
          <div>
            <label htmlFor={CODE_ID} className="label">
              Gift-card code
            </label>
            <input
              type="text"
              id={CODE_ID}
              name="code"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={GIFT_CARD_LIMITS.codeMax}
              required
              className={`${inputClassFor(errors.code)} font-mono uppercase tracking-wide`}
              value={form.code}
              onChange={update('code')}
              placeholder="GIFT-XXXX-XXXX-XXXX"
              aria-invalid={Boolean(errors.code)}
              aria-describedby={
                errors.code ? 'gift-card-balance-code-error' : undefined
              }
            />
            <GiftCardFieldError
              id="gift-card-balance-code-error"
              message={errors.code}
            />
          </div>

          <div>
            <label htmlFor={EMAIL_ID} className="label">
              Purchaser or recipient email
            </label>
            <input
              type="email"
              id={EMAIL_ID}
              name="email"
              autoComplete="email"
              inputMode="email"
              maxLength={GIFT_CARD_LIMITS.emailMax}
              required
              className={inputClassFor(errors.email)}
              value={form.email}
              onChange={update('email')}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={
                errors.email ? 'gift-card-balance-email-error' : undefined
              }
            />
            <GiftCardFieldError
              id="gift-card-balance-email-error"
              message={errors.email}
            />
          </div>
        </div>

        <button
          type="submit"
          className="btn-dark mt-7"
          disabled={checking}
          aria-busy={checking}
        >
          {checking ? 'Checking…' : 'Check balance'}
        </button>
      </form>

      <div aria-live="polite">
        {phase === 'not-found' ? (
          <div
            role="status"
            className="mt-6 rounded-3xl border border-[#e6e2da] bg-[#f7f6f2] p-5 text-sm leading-6 text-ink-soft"
          >
            <p>{GIFT_CARD_BALANCE_NOT_FOUND_MESSAGE}</p>
          </div>
        ) : null}

        {phase === 'error' && errorMessage ? (
          <div
            role="alert"
            className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-800"
          >
            {errorMessage}
          </div>
        ) : null}

        {phase === 'found' && giftCard ? (
          <div
            role="status"
            className="mt-6 rounded-3xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-950"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-emerald-800">
              Gift card balance
            </p>
            <p className="mt-2 text-4xl font-semibold tracking-[-0.04em]">
              {formatMinorAmount(giftCard.balanceMinor, giftCard.currency) ||
                '—'}
            </p>
            <p className="mt-1 text-sm text-emerald-800">
              {giftCard.currency}
            </p>
            <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-emerald-800/80">Status</dt>
                <dd className="mt-0.5 font-medium">
                  {giftCardCardStatusLabel(giftCard.status)}
                </dd>
              </div>
              <div>
                <dt className="text-emerald-800/80">Expires</dt>
                <dd className="mt-0.5 font-medium">
                  {giftCard.expiresAt
                    ? formatGiftCardExpiry(giftCard.expiresAt)
                    : 'No expiry date'}
                </dd>
              </div>
            </dl>
          </div>
        ) : null}
      </div>
    </div>
  );
}
