import { useState } from 'react';
import Link from 'next/link';
import Layout from '../../components/common/Layout/layout';
import Seo from '../../components/common/Seo';
import { clientRequest } from '../../lib/client-request';
import { readSession } from '../../lib/session';
import {
  SUPPORT_CATEGORIES,
  SUPPORT_LIMITS,
  getSupportStorage,
  saveSupportAccessToken,
  supportErrorDetails,
  validateSupportIntake,
} from '../../lib/support';

const FIELDS = ['subject', 'category', 'message', 'name', 'email', 'phone'];

const EMPTY_FORM = {
  subject: '',
  category: 'other',
  message: '',
  name: '',
  email: '',
  phone: '',
};

export async function getServerSideProps({ req, res }) {
  const { user, accessToken, refreshToken } = readSession(req);
  const signedIn = Boolean(user && (accessToken || refreshToken));

  // The page reflects the signed-in state, so keep it out of shared caches.
  res.setHeader('Cache-Control', 'private, no-store');

  return { props: { signedIn } };
}

function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 text-sm text-red-600">
      {message}
    </p>
  );
}

export default function SupportCentre({ signedIn = false }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [receipt, setReceipt] = useState(null);

  function update(field) {
    return (event) => {
      setForm((current) => ({ ...current, [field]: event.target.value }));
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
    if (status === 'sending') return;

    const input = validateSupportIntake(form, { signedIn });

    if (!input.valid) {
      setErrors(input.errors);
      setStatus('idle');
      setErrorMessage('');
      const firstInvalid = FIELDS.find((field) => input.errors[field]);
      if (firstInvalid && typeof document !== 'undefined') {
        document.getElementById(firstInvalid)?.focus();
      }
      return;
    }

    setStatus('sending');
    setErrors({});
    setErrorMessage('');

    try {
      const payload = await clientRequest('/api/support/tickets', {
        method: 'POST',
        body: input.value,
      });

      const ticket = payload?.ticket;
      if (!ticket?.id) {
        throw new Error(
          'Your request may have been received, but the ticket details were missing.'
        );
      }

      // Guests get a one-time receipt token. Save it against the ticket id
      // before showing the thread link, and never place it in a URL.
      let savedLocally = true;
      if (payload.accessToken) {
        savedLocally = saveSupportAccessToken(
          getSupportStorage(),
          ticket.id,
          {
            accessToken: payload.accessToken,
            accessTokenExpiresAt: payload.accessTokenExpiresAt,
          }
        );
      }

      setReceipt({
        ticket,
        savedLocally,
        email: signedIn ? '' : input.value.email,
      });
      setForm(EMPTY_FORM);
      setStatus('success');
    } catch (error) {
      const details = supportErrorDetails(error);
      setErrors(
        error?.errors && typeof error.errors === 'object' ? error.errors : {}
      );
      setErrorMessage(details.message);
      setStatus('error');
    }
  }

  function handleAnother() {
    setReceipt(null);
    setStatus('idle');
    setErrorMessage('');
    setErrors({});
  }

  return (
    <Layout>
      <Seo
        title="Support centre"
        description="Need help with a booking, payment, account or tour? Send a private support request to the Visit Zimbabwe team and follow your ticket."
        path="/support"
      />

      <div className="mx-auto max-w-[80rem] px-5 pb-20 pt-[104px] sm:px-8 lg:px-12 lg:pb-24 lg:pt-[124px]">
        <div>
          <p className="eyebrow">Support centre</p>
          <h1 className="display-sm mt-4 max-w-3xl">
            Help when you need it.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-ink-soft">
            Tell us what happened and a member of the Visit Zimbabwe team will
            reply by email. Questions about a booking, payment, account or tour
            all start here.
          </p>
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-12">
          <aside className="rounded-3xl bg-[#f7f6f2] p-7 sm:p-9">
            <h2 className="text-xl font-semibold tracking-[-0.02em]">
              What happens next
            </h2>
            <ol className="mt-5 space-y-4 text-[0.9375rem] leading-7 text-ink-soft">
              <li>
                <span className="font-medium text-ink">1.</span> We read your
                message and reply to you by email.
              </li>
              <li>
                <span className="font-medium text-ink">2.</span>{' '}
                {signedIn
                  ? 'This request is linked to your account, and we will reply to your account email.'
                  : 'We email you a private link to your ticket. It is valid for 30 days.'}
              </li>
              <li>
                <span className="font-medium text-ink">3.</span> You can add
                more details on the ticket page. A follow-up reopens the
                conversation if it was waiting or resolved.
              </li>
            </ol>

            {signedIn ? (
              <p className="mt-7 rounded-2xl bg-white p-5 text-sm leading-6 text-ink-muted">
                You are signed in, so this request will be linked to your
                account and we will use your account email. Open the ticket by
                its link while you are signed in to follow the thread.
              </p>
            ) : (
              <p className="mt-7 rounded-2xl bg-white p-5 text-sm leading-6 text-ink-muted">
                For your privacy, tickets are not listed on this site. Keep the
                private link in your email safe — anyone with it can view your
                ticket thread.
              </p>
            )}
          </aside>

          {receipt ? (
            <div
              role="status"
              className="rounded-3xl border border-[#ebe8e1] bg-white p-7 sm:p-9"
            >
              <p className="eyebrow">Request received</p>
              <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em]">
                Thanks — your support request is in.
              </h2>
              <p className="mt-3 text-sm leading-6 text-ink-soft">
                Your reference is{' '}
                <span className="font-semibold text-ink">
                  {receipt.ticket.reference || receipt.ticket.id}
                </span>
                . We have emailed a confirmation to you.
              </p>

              <ul className="mt-6 space-y-3 text-sm leading-6 text-ink-soft">
                <li>
                  Keep this reference handy — you can quote it in any reply.
                </li>
                {signedIn ? (
                  <li>
                    This ticket is linked to your account. Open it while signed
                    in to follow the thread and add replies.
                  </li>
                ) : (
                  <li>
                    We have sent a private access link to{' '}
                    <span className="font-medium text-ink">
                      {receipt.email}
                    </span>
                    . It expires after 30 days. You can also open the ticket
                    from this browser while its access is saved.
                  </li>
                )}
              </ul>

              {signedIn || receipt.savedLocally ? (
                <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                  <Link
                    href={`/support/tickets/${receipt.ticket.id}`}
                    className="btn-dark"
                  >
                    Open your ticket
                  </Link>
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={handleAnother}
                  >
                    Send another request
                  </button>
                </div>
              ) : (
                <>
                  <p className="mt-6 rounded-2xl bg-[#f7f6f2] p-4 text-sm leading-6 text-ink-soft">
                    This browser could not save your access link. Use the
                    private link in your email to open the ticket.
                  </p>
                  <button
                    type="button"
                    className="btn-outline mt-5"
                    onClick={handleAnother}
                  >
                    Send another request
                  </button>
                </>
              )}
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              noValidate
              className="rounded-3xl border border-[#ebe8e1] bg-white p-7 sm:p-9"
            >
              <h2 className="text-xl font-semibold tracking-[-0.02em]">
                Send a support request
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                Name and phone are optional; the rest helps us reply.
              </p>

              <div className="mt-7 grid gap-5">
                <div>
                  <label htmlFor="subject" className="label">
                    Subject
                  </label>
                  <input
                    type="text"
                    id="subject"
                    name="subject"
                    required
                    maxLength={SUPPORT_LIMITS.subjectMax}
                    className={inputClassFor(errors.subject)}
                    value={form.subject}
                    onChange={update('subject')}
                    aria-invalid={Boolean(errors.subject)}
                    aria-describedby={
                      errors.subject ? 'subject-error' : undefined
                    }
                  />
                  <FieldError id="subject-error" message={errors.subject} />
                </div>

                <div>
                  <label htmlFor="category" className="label">
                    Category
                  </label>
                  <select
                    id="category"
                    name="category"
                    className={inputClassFor(errors.category)}
                    value={form.category}
                    onChange={update('category')}
                    aria-invalid={Boolean(errors.category)}
                    aria-describedby={
                      errors.category ? 'category-error' : undefined
                    }
                  >
                    {SUPPORT_CATEGORIES.map((category) => (
                      <option key={category.value} value={category.value}>
                        {category.label}
                      </option>
                    ))}
                  </select>
                  <FieldError id="category-error" message={errors.category} />
                </div>

                <div>
                  <label htmlFor="message" className="label">
                    Message
                  </label>
                  <textarea
                    id="message"
                    name="message"
                    rows={7}
                    required
                    maxLength={SUPPORT_LIMITS.messageMax}
                    className={inputClassFor(errors.message)}
                    value={form.message}
                    onChange={update('message')}
                    aria-invalid={Boolean(errors.message)}
                    aria-describedby={
                      errors.message ? 'message-error' : 'message-help'
                    }
                  />
                  <p id="message-help" className="mt-1.5 text-xs text-ink-muted">
                    Include booking references, dates or tour names if you have
                    them. Up to 50,000 characters.
                  </p>
                  <FieldError id="message-error" message={errors.message} />
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="name" className="label">
                      Name <span className="text-ink-muted">(optional)</span>
                    </label>
                    <input
                      type="text"
                      id="name"
                      name="name"
                      autoComplete="name"
                      maxLength={SUPPORT_LIMITS.nameMax}
                      className={inputClassFor(errors.name)}
                      value={form.name}
                      onChange={update('name')}
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? 'name-error' : undefined}
                    />
                    <FieldError id="name-error" message={errors.name} />
                  </div>

                  <div>
                    <label htmlFor="phone" className="label">
                      Phone <span className="text-ink-muted">(optional)</span>
                    </label>
                    <input
                      type="tel"
                      id="phone"
                      name="phone"
                      autoComplete="tel"
                      maxLength={SUPPORT_LIMITS.phoneMax}
                      className={inputClassFor(errors.phone)}
                      value={form.phone}
                      onChange={update('phone')}
                      aria-invalid={Boolean(errors.phone)}
                      aria-describedby={
                        errors.phone ? 'phone-error' : undefined
                      }
                    />
                    <FieldError id="phone-error" message={errors.phone} />
                  </div>
                </div>

                {!signedIn && (
                  <div>
                    <label htmlFor="email" className="label">
                      Email
                    </label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      required
                      autoComplete="email"
                      maxLength={SUPPORT_LIMITS.emailMax}
                      className={inputClassFor(errors.email)}
                      value={form.email}
                      onChange={update('email')}
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={
                        errors.email ? 'email-help email-error' : 'email-help'
                      }
                    />
                    <p id="email-help" className="mt-1.5 text-xs text-ink-muted">
                      We send your private ticket access link to this address.
                    </p>
                    <FieldError id="email-error" message={errors.email} />
                  </div>
                )}
              </div>

              {status === 'error' && errorMessage ? (
                <p
                  role="alert"
                  className="mt-5 rounded-2xl bg-red-50 px-4 py-3 text-sm leading-6 text-red-700"
                >
                  {errorMessage}
                </p>
              ) : null}

              <button
                type="submit"
                className="btn-dark mt-6 w-full sm:w-auto"
                disabled={status === 'sending'}
                aria-busy={status === 'sending'}
              >
                {status === 'sending' ? 'Sending…' : 'Send support request'}
              </button>

              {!signedIn && (
                <p className="mt-4 text-xs leading-5 text-ink-muted">
                  By sending this request you agree that we may email you about
                  this ticket. Read our{' '}
                  <Link
                    href="/privacy"
                    className="underline underline-offset-4 hover:text-ink"
                  >
                    privacy policy
                  </Link>
                  .
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    </Layout>
  );
}

function inputClassFor(error) {
  return error ? 'field border-red-400' : 'field';
}
