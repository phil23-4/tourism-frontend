import { useState } from 'react';

// Shared newsletter form used by the homepage section and the footer.
// Submits to /api/newsletter (which forwards to NEWSLETTER_WEBHOOK_URL).
export default function NewsletterForm({ variant = 'section', source = 'website' }) {
  const isFooter = variant === 'footer';
  const inputId = `newsletter-email-${variant}`;

  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();

    if (status === 'loading') return;

    setStatus('loading');
    setMessage('');

    try {
      const response = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, company, source }),
      });
      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          payload?.errors?.email || payload?.message || 'Subscription failed'
        );
      }

      setStatus('success');
      setMessage(payload?.message || 'Thanks for subscribing.');
      setEmail('');
    } catch (error) {
      setStatus('error');
      setMessage(error.message || 'Subscription failed');
    }
  }

  const inputClass = isFooter
    ? 'w-full min-w-0 px-4 py-2 text-sm text-gray-900 bg-white/10 border border-gray-700 rounded-md focus:ring-2 focus:ring-yellow-500 focus:border-transparent placeholder-gray-500'
    : 'flex-1 px-6 py-4 rounded-lg bg-white/10 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-500';

  const buttonClass = isFooter
    ? 'w-full px-4 py-2 text-sm font-medium text-black bg-yellow-500 rounded-md hover:bg-yellow-600 focus:outline-none focus:ring-2 focus:ring-yellow-500 transition duration-300 disabled:opacity-60'
    : 'px-8 py-4 bg-yellow-500 text-black rounded-lg font-medium hover:bg-yellow-400 transition-colors disabled:opacity-60';

  return (
    <div className={isFooter ? 'mt-4' : 'max-w-lg mx-auto'}>
      <form
        onSubmit={handleSubmit}
        className={
          isFooter
            ? 'sm:flex sm:max-w-md'
            : 'flex flex-col sm:flex-row gap-4 max-w-lg mx-auto'
        }
        noValidate
      >
        <label htmlFor={inputId} className="sr-only">
          Email address
        </label>
        <input
          id={inputId}
          type="email"
          name="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Enter your email"
          className={inputClass}
          aria-invalid={status === 'error'}
          aria-describedby={message ? `${inputId}-status` : undefined}
        />

        {/* Honeypot: hidden from people, tempting to bots. */}
        <div className="absolute -left-[9999px]" aria-hidden="true">
          <label htmlFor={`${inputId}-company`}>Company</label>
          <input
            id={`${inputId}-company`}
            type="text"
            name="company"
            tabIndex={-1}
            autoComplete="off"
            value={company}
            onChange={(event) => setCompany(event.target.value)}
          />
        </div>

        <div className={isFooter ? 'mt-3 sm:mt-0 sm:ml-3' : ''}>
          <button type="submit" disabled={status === 'loading'} className={buttonClass}>
            {status === 'loading' ? 'Subscribing…' : 'Subscribe'}
          </button>
        </div>
      </form>

      {message && (
        <p
          id={`${inputId}-status`}
          role="status"
          aria-live="polite"
          className={`mt-3 text-sm ${
            status === 'success' ? 'text-green-400' : 'text-red-400'
          }`}
        >
          {message}
        </p>
      )}
    </div>
  );
}
