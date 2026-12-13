import { useState } from 'react';

const inputClass =
  'py-2.5 sm:py-3 px-4 block w-full border-gray-200 rounded-lg sm:text-sm focus:border-yellow-500 focus:ring-yellow-500 disabled:opacity-50 disabled:pointer-events-none dark:bg-neutral-900 dark:border-neutral-700 dark:text-neutral-400 dark:placeholder-neutral-500 dark:focus:ring-neutral-600';

const labelClass = 'block mb-2 text-sm font-medium dark:text-white';

const initialForm = {
  name: '',
  email: '',
  guests: '2',
  startDate: '',
  message: '',
};

// Replaces the previously inert "Schedule a Tour" form. Sends an email
// inquiry through /api/booking-inquiry; no booking or payment is created.
export default function BookingInquiryForm({ tour }) {
  const [form, setForm] = useState(initialForm);
  const [company, setCompany] = useState('');
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');

  const today = new Date().toISOString().slice(0, 10);

  function update(field) {
    return (event) => setForm((current) => ({ ...current, [field]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (status === 'loading') return;

    setStatus('loading');
    setMessage('');

    try {
      const response = await fetch('/api/booking-inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          company,
          tourName: tour?.name || '',
          tourSlug: tour?.slug || '',
          tourUrl: tour?.slug ? `/tours/${tour.slug}` : '',
        }),
      });
      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        const firstError = payload?.errors ? Object.values(payload.errors)[0] : null;
        throw new Error(firstError || payload?.message || 'Inquiry failed');
      }

      setStatus('success');
      setMessage(
        payload?.message || 'Thanks — we will confirm availability by email shortly.'
      );
      setForm(initialForm);
    } catch (error) {
      setStatus('error');
      setMessage(error.message || 'Inquiry failed');
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="mt-4 mb-2 sm:mb-4">
        <label htmlFor="booking-name" className={labelClass}>
          Full name
        </label>
        <input
          id="booking-name"
          type="text"
          autoComplete="name"
          required
          value={form.name}
          onChange={update('name')}
          className={inputClass}
          placeholder="Full name"
        />
      </div>

      <div className="mb-2 sm:mb-4">
        <label htmlFor="booking-guests" className={labelClass}>
          Number of visitors
        </label>
        <input
          id="booking-guests"
          type="number"
          min="1"
          max="30"
          required
          value={form.guests}
          onChange={update('guests')}
          className={inputClass}
          placeholder="Enter visitor total"
        />
      </div>

      <div className="mb-2 sm:mb-4">
        <label htmlFor="booking-email" className={labelClass}>
          Email address
        </label>
        <input
          id="booking-email"
          type="email"
          autoComplete="email"
          required
          value={form.email}
          onChange={update('email')}
          className={inputClass}
          placeholder="eg. yourname@email.com"
        />
        <p className="mt-2 text-sm text-neutral-400">We&apos;ll never share your details.</p>
      </div>

      <div className="-mt-2">
        <label htmlFor="booking-date" className={labelClass}>
          Preferred start date <span className="font-normal text-neutral-400">(optional)</span>
        </label>
        <div className="mt-1">
          <div className="relative mt-2">
            <input
              id="booking-date"
              type="date"
              min={today}
              value={form.startDate}
              onChange={update('startDate')}
              className={inputClass}
            />
          </div>
        </div>
      </div>

      <div className="mt-4">
        <label htmlFor="booking-message" className={labelClass}>
          Anything else? <span className="font-normal text-neutral-400">(optional)</span>
        </label>
        <textarea
          id="booking-message"
          rows="3"
          maxLength="1000"
          value={form.message}
          onChange={update('message')}
          className={inputClass}
          placeholder="Group details, accessibility needs, questions…"
        />
      </div>

      {/* Honeypot */}
      <div className="absolute -left-[9999px]" aria-hidden="true">
        <label htmlFor="booking-company">Company</label>
        <input
          id="booking-company"
          type="text"
          name="company"
          tabIndex={-1}
          autoComplete="off"
          value={company}
          onChange={(event) => setCompany(event.target.value)}
        />
      </div>

      <div className="mt-6 grid">
        <button
          type="submit"
          disabled={status === 'loading'}
          className="w-full py-3 px-4 inline-flex justify-center items-center gap-x-2 text-sm font-medium rounded-lg border border-transparent bg-yellow-600 text-gray-900 hover:bg-yellow-700 focus:outline-hidden focus:bg-yellow-700 disabled:opacity-60"
        >
          {status === 'loading' ? 'Sending inquiry…' : 'Check Tour Availability'}
        </button>
      </div>

      {message && (
        <p
          role="status"
          aria-live="polite"
          className={`mt-3 text-sm ${
            status === 'success' ? 'text-green-500' : 'text-red-500'
          }`}
        >
          {message}
        </p>
      )}

      <p className="mt-3 text-xs text-neutral-400">
        This sends an availability inquiry by email. No payment is taken and no booking is
        created.
      </p>
    </form>
  );
}
