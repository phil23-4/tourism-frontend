import { useState } from 'react';
import Link from 'next/link';
import PageTemplate from '../components/common/PageTemplate/PageTemplate';
import { ArrowUpRightIcon } from '@heroicons/react/24/outline';

const inputClass = 'field';

export default function Contact() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [status, setStatus] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus('sending');

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        setStatus('success');
        setFormData({ name: '', email: '', subject: '', message: '' });
      } else {
        setStatus('error');
      }
    } catch (error) {
      setStatus('error');
    }
  };

  return (
    <PageTemplate
      title="Contact Us"
      description="Get in touch with Visit Zimbabwe. We're here to help plan your perfect Zimbabwe experience."
    >
      <div>
        <p className="eyebrow">Contact</p>
        <h1 className="display-sm mt-4 max-w-3xl">
          Talk to someone who knows Zimbabwe.
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-7 text-ink-soft">
          Questions about a place, a route, a season or a visa? Send us a note
          and a member of the tourism team will reply by email.
        </p>

        <div className="mt-12 grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-12">
          <aside className="rounded-3xl bg-[#f7f6f2] p-7 sm:p-9">
            <h2 className="text-xl font-semibold tracking-[-0.02em]">Tourism House</h2>
            <address className="mt-4 space-y-1 not-italic text-[0.9375rem] leading-7 text-ink-soft">
              <p>55 Samora Machel Avenue</p>
              <p>Harare, Zimbabwe</p>
            </address>

            <div className="mt-7 space-y-5 border-t border-black/10 pt-7">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.13em] text-ink-muted">
                  Email
                </p>
                <a
                  href="mailto:info@zimbabwetourism.net"
                  className="mt-1 inline-flex items-center gap-1.5 text-[0.9375rem] font-medium text-ink underline-offset-4 hover:underline"
                >
                  info@zimbabwetourism.net
                  <ArrowUpRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.13em] text-ink-muted">
                  Telephone
                </p>
                <a
                  href="tel:+263242758730"
                  className="mt-1 block text-[0.9375rem] font-medium text-ink underline-offset-4 hover:underline"
                >
                  +263 242 758 730
                </a>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.13em] text-ink-muted">
                  Office hours
                </p>
                <dl className="mt-2 space-y-1 text-sm text-ink-soft">
                  <div className="flex justify-between gap-4">
                    <dt>Monday – Friday</dt>
                    <dd className="text-ink">08:00 – 16:30</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt>Saturday</dt>
                    <dd className="text-ink">08:00 – 12:00</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt>Sunday</dt>
                    <dd className="text-ink-muted">Closed</dd>
                  </div>
                </dl>
              </div>
            </div>

            <div className="mt-8 rounded-2xl bg-white p-5">
              <p className="text-sm font-medium text-ink">Planning a tour?</p>
              <p className="mt-1 text-sm leading-6 text-ink-muted">
                Include your dates, group size and the places you have in mind.
                We will put you in touch with a local operator.
              </p>
            </div>

            <div className="mt-4 rounded-2xl bg-white p-5">
              <p className="text-sm font-medium text-ink">
                Already booked or need account help?
              </p>
              <p className="mt-1 text-sm leading-6 text-ink-muted">
                Send a private request to our support team and follow it by
                email link or your account.
              </p>
              <Link
                href="/support"
                className="mt-3 inline-flex text-sm font-medium text-ink underline underline-offset-4 hover:text-ink"
              >
                Visit the support centre
              </Link>
            </div>
          </aside>

          <form
            onSubmit={handleSubmit}
            className="rounded-3xl border border-[#ebe8e1] bg-white p-7 sm:p-9"
          >
            <h2 className="text-xl font-semibold tracking-[-0.02em]">
              Send a message
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              We usually reply within one working day.
            </p>

            <div className="mt-7 grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="name" className="label">
                  Name
                </label>
                <input
                  type="text"
                  id="name"
                  required
                  autoComplete="name"
                  className={inputClass}
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                />
              </div>

              <div>
                <label htmlFor="email" className="label">
                  Email
                </label>
                <input
                  type="email"
                  id="email"
                  required
                  autoComplete="email"
                  className={inputClass}
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="mt-5">
              <label htmlFor="subject" className="label">
                Subject
              </label>
              <input
                type="text"
                id="subject"
                required
                className={inputClass}
                value={formData.subject}
                onChange={(e) =>
                  setFormData({ ...formData, subject: e.target.value })
                }
              />
            </div>

            <div className="mt-5">
              <label htmlFor="message" className="label">
                Message
              </label>
              <textarea
                id="message"
                rows={6}
                required
                className={inputClass}
                value={formData.message}
                onChange={(e) =>
                  setFormData({ ...formData, message: e.target.value })
                }
              />
            </div>

            <button
              type="submit"
              className="btn-dark mt-6 w-full sm:w-auto"
              disabled={status === 'sending'}
              aria-busy={status === 'sending'}
            >
              {status === 'sending' ? 'Sending…' : 'Send message'}
            </button>

            <p
              role="status"
              aria-live="polite"
              className={
                status === 'success'
                  ? 'mt-4 text-sm text-accent'
                  : status === 'error'
                    ? 'mt-4 text-sm text-red-600'
                    : 'sr-only'
              }
            >
              {status === 'success'
                ? 'Message sent successfully. We will reply by email.'
                : status === 'error'
                  ? 'Error sending message. Please try again or email info@zimbabwetourism.net.'
                  : ''}
            </p>
          </form>
        </div>
      </div>
    </PageTemplate>
  );
}
