import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { clientRequest } from '../../lib/client-request';
import {
  GIFT_CARD_LIMITS,
  createGiftCardIdempotencyKey,
  defaultGiftCardMethod,
  formatMinorAmount,
  getGiftCardRedirectUrl,
  getGiftCardSessionStorage,
  getGiftCardStorage,
  giftCardClientErrorMessage,
  giftCardMethodsFor,
  giftCardProviderLabel,
  isGiftCardMobileMoneyMethod,
  isRetryableGiftCardOrderError,
  normalizeGiftCardProducts,
  saveGiftCardCheckoutDetails,
  saveGiftCardRecentOrder,
  saveGiftCardReceiptToken,
  validateGiftCardOrderInput,
} from '../../lib/gift-cards';
import GiftCardFieldError from './GiftCardFieldError';

const FIELD_IDS = {
  productId: 'gift-card-product',
  provider: 'gift-card-provider',
  method: 'gift-card-method',
  phone: 'gift-card-phone',
  purchaserName: 'gift-card-purchaser-name',
  purchaserEmail: 'gift-card-purchaser-email',
  recipientName: 'gift-card-recipient-name',
  recipientEmail: 'gift-card-recipient-email',
};

const FIELD_ORDER = [
  'productId',
  'provider',
  'method',
  'phone',
  'purchaserName',
  'purchaserEmail',
  'recipientName',
  'recipientEmail',
];

function inputClassFor(error) {
  return error ? 'field border-red-400' : 'field';
}

function emptyForm(products) {
  const product = products[0] || null;
  const provider = product?.providers?.[0] || '';
  return {
    productId: product?.id || '',
    provider,
    method: defaultGiftCardMethod(provider),
    phone: '',
    purchaserName: '',
    purchaserEmail: '',
    recipientName: '',
    recipientEmail: '',
  };
}

function keepDetailsOnProductReload(products, current) {
  if (products.some((product) => product.id === current.productId)) {
    return current;
  }
  const next = emptyForm(products);
  return {
    ...next,
    purchaserName: current.purchaserName,
    purchaserEmail: current.purchaserEmail,
    recipientName: current.recipientName,
    recipientEmail: current.recipientEmail,
  };
}

export default function GiftCardPurchaseForm({ initialProducts = [] }) {
  const router = useRouter();
  const initialList = normalizeGiftCardProducts(initialProducts);

  const [products, setProducts] = useState(initialList);
  const [cataloguePhase, setCataloguePhase] = useState(
    initialList.length ? 'ready' : 'loading'
  );
  const [catalogueError, setCatalogueError] = useState('');
  const [form, setForm] = useState(() => emptyForm(initialList));
  const [errors, setErrors] = useState({});
  const [phase, setPhase] = useState('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [retrySafe, setRetrySafe] = useState(false);
  const idempotencyKeyRef = useRef(null);

  const loadProducts = useCallback(async () => {
    setCataloguePhase('loading');
    setCatalogueError('');
    try {
      const payload = await clientRequest('/api/gift-cards/products');
      const list = normalizeGiftCardProducts(payload?.products);
      setProducts(list);
      setForm((current) => keepDetailsOnProductReload(list, current));
      setCataloguePhase(list.length ? 'ready' : 'unavailable');
    } catch (error) {
      setCatalogueError(
        giftCardClientErrorMessage(
          error,
          'We could not load the gift-card options. Please try again.'
        )
      );
      setCataloguePhase('error');
    }
  }, []);

  // When the server-rendered catalogue is empty (API cold start, etc.), try
  // the same-origin proxy once on mount. The retry button re-runs it.
  useEffect(() => {
    if (initialList.length === 0) loadProducts();
  }, [initialList.length, loadProducts]);

  function update(field) {
    return (event) => {
      const value = event.target.value;
      idempotencyKeyRef.current = null;
      setRetrySafe(false);

      setForm((current) => {
        const next = { ...current, [field]: value };

        if (field === 'productId') {
          const product = products.find((entry) => entry.id === value);
          const provider = product?.providers?.includes(current.provider)
            ? current.provider
            : product?.providers?.[0] || '';
          next.provider = provider;
          next.method =
            defaultGiftCardMethod(provider) ||
            giftCardMethodsFor(provider)[0]?.value ||
            '';
          if (!isGiftCardMobileMoneyMethod(provider, next.method)) {
            next.phone = '';
          }
        } else if (field === 'provider') {
          next.method =
            defaultGiftCardMethod(value) ||
            giftCardMethodsFor(value)[0]?.value ||
            '';
          if (!isGiftCardMobileMoneyMethod(value, next.method)) {
            next.phone = '';
          }
        } else if (
          field === 'method' &&
          !isGiftCardMobileMoneyMethod(next.provider, value)
        ) {
          next.phone = '';
        }

        return next;
      });

      setErrors((current) => {
        const next = { ...current };
        delete next[field];
        if (field === 'productId') {
          delete next.provider;
          delete next.method;
          delete next.phone;
        } else if (field === 'provider') {
          delete next.method;
          delete next.phone;
        } else if (field === 'method') {
          delete next.phone;
        }
        return next;
      });
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (phase === 'submitting' || phase === 'redirecting') return;

    const input = validateGiftCardOrderInput(form);
    const nextErrors = { ...input.errors };

    if (!nextErrors.productId) {
      const product = products.find(
        (entry) => entry.id === input.value.productId
      );
      if (!product) {
        nextErrors.productId = 'Choose a gift-card amount.';
      } else if (
        input.value.provider &&
        !product.providers.includes(input.value.provider)
      ) {
        nextErrors.provider = 'Choose an available payment provider.';
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setErrorMessage('');
      setRetrySafe(false);
      setPhase('idle');
      const first = FIELD_ORDER.find((field) => nextErrors[field]);
      if (first && typeof document !== 'undefined') {
        document.getElementById(FIELD_IDS[first])?.focus();
      }
      return;
    }

    // One key per set of inputs. It survives network/5xx/rate-limit failures
    // so a retry asks the API to replay the same order (with a fresh receipt
    // token). It is cleared whenever any input changes.
    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = createGiftCardIdempotencyKey();
    }

    setPhase('submitting');
    setErrors({});
    setErrorMessage('');
    setRetrySafe(false);

    try {
      const payload = await clientRequest('/api/gift-cards/orders', {
        method: 'POST',
        body: input.value,
        headers: { 'Idempotency-Key': idempotencyKeyRef.current },
      });

      const order = payload?.order;
      if (
        !order?.id ||
        typeof payload?.receiptToken !== 'string' ||
        !payload.receiptToken
      ) {
        const invalid = new Error(
          'The order response was incomplete. Please try again.'
        );
        invalid.status = 502;
        invalid.errorCode = 'GIFT_CARD_ORDER_RESPONSE_INVALID';
        throw invalid;
      }

      // Save the one-time receipt token before any navigation. It is never
      // placed in a URL; only the order id is.
      const storage = getGiftCardStorage();
      saveGiftCardReceiptToken(storage, order.id, {
        token: payload.receiptToken,
        expiresAt: payload.receiptTokenExpiresAt,
      });
      saveGiftCardRecentOrder(storage, order.id);
      saveGiftCardCheckoutDetails(
        getGiftCardSessionStorage(),
        order.id,
        payload.checkout || {}
      );
      idempotencyKeyRef.current = null;

      const redirectUrl = getGiftCardRedirectUrl(payload.checkout);
      if (redirectUrl) {
        setPhase('redirecting');
        window.location.assign(redirectUrl);
        return;
      }

      setPhase('redirecting');
      router.push(`/gift-cards/orders/${order.id}`);
    } catch (error) {
      if (error?.errors && typeof error.errors === 'object') {
        setErrors(error.errors);
      }
      setErrorMessage(
        giftCardClientErrorMessage(
          error,
          'We could not start your gift-card order. No gift card was issued. Please try again.'
        )
      );
      const retryable = isRetryableGiftCardOrderError(error);
      if (!retryable) idempotencyKeyRef.current = null;
      setRetrySafe(retryable);
      setPhase('error');
    }
  }

  const selectedProduct =
    products.find((product) => product.id === form.productId) || null;
  const providerOptions = selectedProduct?.providers || [];
  const methodOptions = giftCardMethodsFor(form.provider);
  const phoneRequired = isGiftCardMobileMoneyMethod(
    form.provider,
    form.method
  );
  const submitting = phase === 'submitting';
  const redirecting = phase === 'redirecting';
  const busy = submitting || redirecting;

  if (cataloguePhase === 'loading' && products.length === 0) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-3xl border border-[#ebe8e1] bg-white p-7 sm:p-9"
      >
        <p className="sr-only">Loading gift-card options…</p>
        <div className="h-5 w-40 animate-pulse rounded-full bg-[#f3f1eb]" />
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {[0, 1, 2, 3].map((key) => (
            <div
              key={key}
              className="h-20 animate-pulse rounded-2xl bg-[#f7f6f2]"
            />
          ))}
        </div>
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="rounded-3xl border border-[#ebe8e1] bg-white p-7 sm:p-9">
        <h2 className="text-xl font-semibold tracking-[-0.02em]">
          Gift cards are unavailable right now
        </h2>
        <p className="mt-3 text-sm leading-6 text-ink-soft" role="alert">
          {catalogueError ||
            'No gift-card amounts are available for purchase at the moment. Please check back shortly.'}
        </p>
        <button
          type="button"
          className="btn-outline mt-6"
          onClick={loadProducts}
          disabled={cataloguePhase === 'loading'}
        >
          {cataloguePhase === 'loading' ? 'Checking…' : 'Try again'}
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-3xl border border-[#ebe8e1] bg-white p-7 sm:p-9"
    >
      <h2 className="text-xl font-semibold tracking-[-0.02em]">
        Buy a gift card
      </h2>
      <p className="mt-1 text-sm text-ink-muted">
        Choose an amount, pay with your preferred provider, and the card code
        appears on your order page once payment is confirmed.
      </p>

      {errorMessage ? (
        <div
          role="alert"
          className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-800"
        >
          <p>{errorMessage}</p>
          {retrySafe ? (
            <p className="mt-2">
              You can safely try again — this attempt will not create a second
              order.
            </p>
          ) : null}
        </div>
      ) : null}

      <fieldset className="mt-7">
        <legend className="text-sm font-semibold text-ink">
          Choose an amount
        </legend>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {products.map((product) => {
            const selected = form.productId === product.id;
            return (
              <label
                key={product.id}
                className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${
                  selected
                    ? 'border-ink ring-1 ring-ink'
                    : 'border-[#e6e2da] hover:border-ink/40'
                }`}
              >
                <input
                  type="radio"
                  id={selected ? FIELD_IDS.productId : undefined}
                  name="productId"
                  value={product.id}
                  checked={selected}
                  onChange={update('productId')}
                  className="mt-0.5 h-4 w-4 border-[#c9c4b8] text-ink focus:ring-ink"
                />
                <span className="min-w-0">
                  <span className="block text-base font-semibold text-ink">
                    {product.label}
                  </span>
                  <span className="mt-0.5 block text-sm text-ink-soft">
                    {formatMinorAmount(product.amountMinor, product.currency)}{' '}
                    · {product.currency}
                  </span>
                  <span className="mt-1 block text-xs text-ink-muted">
                    {product.providers
                      .map((provider) => giftCardProviderLabel(provider))
                      .join(' · ')}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
        <GiftCardFieldError
          id="gift-card-product-error"
          message={errors.productId}
        />
      </fieldset>

      <div className="mt-7 grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor={FIELD_IDS.provider} className="label">
            Payment provider
          </label>
          <select
            id={FIELD_IDS.provider}
            name="provider"
            className={inputClassFor(errors.provider)}
            value={form.provider}
            onChange={update('provider')}
            aria-invalid={Boolean(errors.provider)}
            aria-describedby={
              errors.provider ? 'gift-card-provider-error' : undefined
            }
          >
            {providerOptions.map((provider) => (
              <option key={provider} value={provider}>
                {giftCardProviderLabel(provider)}
              </option>
            ))}
          </select>
          <GiftCardFieldError
            id="gift-card-provider-error"
            message={errors.provider}
          />
        </div>

        <div>
          <label htmlFor={FIELD_IDS.method} className="label">
            Payment method
          </label>
          <select
            id={FIELD_IDS.method}
            name="method"
            className={inputClassFor(errors.method)}
            value={form.method}
            onChange={update('method')}
            aria-invalid={Boolean(errors.method)}
            aria-describedby={
              errors.method ? 'gift-card-method-error' : undefined
            }
          >
            {methodOptions.map((method) => (
              <option key={method.value} value={method.value}>
                {method.label}
              </option>
            ))}
          </select>
          <GiftCardFieldError
            id="gift-card-method-error"
            message={errors.method}
          />
        </div>
      </div>

      {phoneRequired ? (
        <div className="mt-5">
          <label htmlFor={FIELD_IDS.phone} className="label">
            Mobile-money phone number
          </label>
          <input
            type="tel"
            id={FIELD_IDS.phone}
            name="phone"
            autoComplete="tel"
            maxLength={GIFT_CARD_LIMITS.phoneMax}
            required
            className={inputClassFor(errors.phone)}
            value={form.phone}
            onChange={update('phone')}
            aria-invalid={Boolean(errors.phone)}
            aria-describedby={
              errors.phone
                ? 'gift-card-phone-error'
                : 'gift-card-phone-help'
            }
            placeholder="+263 77 000 0000"
          />
          <p id="gift-card-phone-help" className="mt-1.5 text-sm text-ink-muted">
            We share this number only with {giftCardProviderLabel(form.provider)}{' '}
            to send the payment prompt.
          </p>
          <GiftCardFieldError
            id="gift-card-phone-error"
            message={errors.phone}
          />
        </div>
      ) : null}

      <div className="mt-7 grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor={FIELD_IDS.purchaserName} className="label">
            Your name
          </label>
          <input
            type="text"
            id={FIELD_IDS.purchaserName}
            name="purchaserName"
            autoComplete="name"
            required
            maxLength={GIFT_CARD_LIMITS.nameMax}
            className={inputClassFor(errors.purchaserName)}
            value={form.purchaserName}
            onChange={update('purchaserName')}
            aria-invalid={Boolean(errors.purchaserName)}
            aria-describedby={
              errors.purchaserName
                ? 'gift-card-purchaser-name-error'
                : undefined
            }
          />
          <GiftCardFieldError
            id="gift-card-purchaser-name-error"
            message={errors.purchaserName}
          />
        </div>

        <div>
          <label htmlFor={FIELD_IDS.purchaserEmail} className="label">
            Your email
          </label>
          <input
            type="email"
            id={FIELD_IDS.purchaserEmail}
            name="purchaserEmail"
            autoComplete="email"
            inputMode="email"
            required
            maxLength={GIFT_CARD_LIMITS.emailMax}
            className={inputClassFor(errors.purchaserEmail)}
            value={form.purchaserEmail}
            onChange={update('purchaserEmail')}
            aria-invalid={Boolean(errors.purchaserEmail)}
            aria-describedby={
              errors.purchaserEmail
                ? 'gift-card-purchaser-email-error'
                : undefined
            }
          />
          <GiftCardFieldError
            id="gift-card-purchaser-email-error"
            message={errors.purchaserEmail}
          />
        </div>
      </div>

      <fieldset className="mt-7 rounded-2xl bg-[#f7f6f2] p-5 sm:p-6">
        <legend className="px-1 text-sm font-semibold text-ink">
          Recipient (optional)
        </legend>
        <p className="text-sm leading-6 text-ink-soft">
          Leave these blank to send the gift card to yourself. You can also
          check the balance with either email address.
        </p>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor={FIELD_IDS.recipientName} className="label">
              Recipient name
            </label>
            <input
              type="text"
              id={FIELD_IDS.recipientName}
              name="recipientName"
              autoComplete="off"
              maxLength={GIFT_CARD_LIMITS.nameMax}
              className={inputClassFor(errors.recipientName)}
              value={form.recipientName}
              onChange={update('recipientName')}
              aria-invalid={Boolean(errors.recipientName)}
              aria-describedby={
                errors.recipientName
                  ? 'gift-card-recipient-name-error'
                  : undefined
              }
            />
            <GiftCardFieldError
              id="gift-card-recipient-name-error"
              message={errors.recipientName}
            />
          </div>

          <div>
            <label htmlFor={FIELD_IDS.recipientEmail} className="label">
              Recipient email
            </label>
            <input
              type="email"
              id={FIELD_IDS.recipientEmail}
              name="recipientEmail"
              autoComplete="off"
              inputMode="email"
              maxLength={GIFT_CARD_LIMITS.emailMax}
              className={inputClassFor(errors.recipientEmail)}
              value={form.recipientEmail}
              onChange={update('recipientEmail')}
              aria-invalid={Boolean(errors.recipientEmail)}
              aria-describedby={
                errors.recipientEmail
                  ? 'gift-card-recipient-email-error'
                  : undefined
              }
            />
            <GiftCardFieldError
              id="gift-card-recipient-email-error"
              message={errors.recipientEmail}
            />
          </div>
        </div>
      </fieldset>

      <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-md text-xs leading-5 text-ink-muted">
          The order and its secure receipt are kept only in this browser. We
          never put the receipt token in the address bar.
        </p>
        <button
          type="submit"
          className="btn-dark justify-center sm:min-w-[13rem]"
          disabled={busy}
          aria-busy={busy}
        >
          {submitting
            ? 'Starting payment…'
            : redirecting
              ? 'Opening payment…'
              : 'Continue to payment'}
        </button>
      </div>
    </form>
  );
}
