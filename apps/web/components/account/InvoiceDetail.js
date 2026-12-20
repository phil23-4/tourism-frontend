import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import InvoiceDocument from '../invoices/InvoiceDocument';
import InvoiceShareLinks from '../invoices/InvoiceShareLinks';
import PrintInvoiceButton from '../invoices/PrintInvoiceButton';
import { clientRequest } from '../../lib/client-request';
import {
  sessionNoticeFromError,
  signInPath,
} from '../../lib/session-notice';

export default function InvoiceDetail({ invoiceId }) {
  const router = useRouter();
  const [invoice, setInvoice] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function load() {
      setStatus('loading');
      setError('');

      try {
        const payload = await clientRequest(
          `/api/account/invoices/${encodeURIComponent(invoiceId)}`
        );

        if (!active) return;

        if (!payload?.invoice) {
          setError('We could not find that invoice.');
          setStatus('error');
          return;
        }

        setInvoice(payload.invoice);
        setStatus('ready');
      } catch (requestError) {
        if (!active) return;

        if (requestError?.status === 401) {
          router.replace(
            signInPath(
              `/account/invoices/${invoiceId}`,
              sessionNoticeFromError(requestError)
            )
          );
          return;
        }

        setError(
          requestError?.message ||
            'We could not load that invoice. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [invoiceId, reloadKey, router]);

  if (status === 'loading') {
    return (
      <div role="status" aria-live="polite" className="space-y-4">
        <p className="sr-only">Loading your invoice…</p>
        <div className="rounded-3xl border border-[#ebe8e1] bg-white p-6 sm:p-8">
          <div className="h-4 w-32 animate-pulse rounded-full bg-[#f3f1eb]" />
          <div className="mt-4 h-8 w-64 max-w-full animate-pulse rounded-full bg-[#f3f1eb]" />
          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            <div className="h-20 animate-pulse rounded-2xl bg-[#f7f6f2]" />
            <div className="h-20 animate-pulse rounded-2xl bg-[#f7f6f2]" />
          </div>
          <div className="mt-8 h-40 animate-pulse rounded-2xl bg-[#f7f6f2]" />
        </div>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-[#f0d6d1] bg-[#fdf5f3] p-5"
      >
        <p className="text-sm leading-6 text-ink-soft">{error}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="btn-dark btn-sm"
          >
            Try again
          </button>
          <Link href="/account/invoices" className="btn-outline btn-sm">
            All invoices
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-end gap-3 print:hidden">
        <Link
          href="/account/invoices"
          className="text-sm font-medium text-ink underline-offset-4 hover:underline"
        >
          ← All invoices
        </Link>
        <PrintInvoiceButton />
      </div>

      <InvoiceDocument invoice={invoice} />
      <InvoiceShareLinks invoiceId={invoiceId} />
    </div>
  );
}
