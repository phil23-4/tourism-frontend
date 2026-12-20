import { useEffect, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import Layout from '../../components/common/Layout/layout';
import Seo from '../../components/common/Seo';
import InvoiceDocument from '../../components/invoices/InvoiceDocument';
import PrintInvoiceButton from '../../components/invoices/PrintInvoiceButton';
import { formatInvoiceDate, normalizeShareToken } from '../../lib/invoices';
import { clientRequest } from '../../lib/client-request';

export async function getServerSideProps({ res, params }) {
  // The token is a bearer secret: keep it out of shared caches and do not
  // send it as a Referer to any third-party resource.
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');

  if (!normalizeShareToken(params?.token)) {
    return { notFound: true };
  }

  return { props: {} };
}

function LoadingState() {
  return (
    <div role="status" aria-live="polite" className="space-y-4">
      <p className="sr-only">Loading the shared invoice…</p>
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

export default function SharedInvoicePage() {
  const router = useRouter();
  const [phase, setPhase] = useState('loading');
  const [invoice, setInvoice] = useState(null);
  const [share, setShare] = useState(null);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const queryToken =
    typeof router.query?.token === 'string' ? router.query.token : '';

  useEffect(() => {
    if (!router.isReady) return undefined;

    let active = true;

    async function load() {
      if (!queryToken) {
        setPhase('not-found');
        return;
      }

      setPhase('loading');
      setError('');

      try {
        const payload = await clientRequest(
          `/api/public/invoices/${encodeURIComponent(queryToken)}`
        );

        if (!active) return;

        if (!payload?.invoice) {
          setPhase('not-found');
          return;
        }

        setInvoice(payload.invoice);
        setShare(payload.share || null);
        setPhase('ready');
      } catch (requestError) {
        if (!active) return;

        // Expired, revoked and unknown tokens all land on the same friendly
        // not-found state. Never surface the token in an error message.
        if (
          requestError?.status === 404 ||
          requestError?.errorCode === 'INVOICE_SHARE_NOT_FOUND'
        ) {
          setPhase('not-found');
          return;
        }

        setError(
          requestError?.message ||
            'We could not load this invoice. Please try again.'
        );
        setPhase('error');
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [router.isReady, queryToken, reloadKey]);

  return (
    <Layout>
      <Seo
        title="Shared invoice"
        description="View an invoice shared with you by Visit Zimbabwe."
        path="/invoice"
        noindex
      />
      <Head>
        <meta name="referrer" content="no-referrer" />
      </Head>

      <div className="pt-[104px] print:pt-0 lg:pt-[124px]">
        <div className="wrap pb-16 pt-4 lg:pb-24 print:pb-0">
          {phase === 'loading' ? <LoadingState /> : null}

          {phase === 'not-found' ? (
            <div className="mx-auto max-w-xl rounded-3xl border border-[#ebe8e1] bg-white p-7 text-center sm:p-10">
              <p className="eyebrow">Shared invoice</p>
              <h1 className="mt-3 text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">
                This invoice link is no longer available
              </h1>
              <p className="mt-4 text-sm leading-6 text-ink-soft">
                Invoice links expire after a set period and can be revoked by
                the sender. Ask the sender for a new link if you still need a
                copy of the invoice.
              </p>
              <Link href="/" className="btn-dark btn-sm mt-6">
                Return to Visit Zimbabwe
              </Link>
            </div>
          ) : null}

          {phase === 'error' ? (
            <div className="mx-auto max-w-xl rounded-3xl border border-[#f0d6d1] bg-[#fdf5f3] p-7 sm:p-10">
              <p className="eyebrow">Shared invoice</p>
              <h1 className="mt-3 text-2xl font-semibold tracking-[-0.02em]">
                We could not load this invoice
              </h1>
              <p className="mt-4 text-sm leading-6 text-ink-soft">{error}</p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setReloadKey((key) => key + 1)}
                  className="btn-dark btn-sm"
                >
                  Try again
                </button>
                <Link href="/" className="btn-outline btn-sm">
                  Visit Zimbabwe home
                </Link>
              </div>
            </div>
          ) : null}

          {phase === 'ready' && invoice ? (
            <>
              <div className="mb-5 flex flex-wrap items-start justify-between gap-3 print:hidden">
                <div>
                  <p className="eyebrow">Shared invoice</p>
                  <h1 className="mt-2 text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">
                    Invoice from Visit Zimbabwe
                  </h1>
                  <p className="mt-2 text-sm text-ink-muted">
                    {share?.expiresAt
                      ? `This link is valid until ${formatInvoiceDate(
                          share.expiresAt,
                          { time: true }
                        )}.`
                      : 'This secure link may be revoked by the sender.'}
                  </p>
                </div>
                <PrintInvoiceButton />
              </div>

              <InvoiceDocument invoice={invoice} />

              <p className="mt-4 text-xs leading-5 text-ink-muted print:hidden">
                This shared view is read-only. It hides your billing email and
                internal invoice references.
              </p>
            </>
          ) : null}
        </div>
      </div>
    </Layout>
  );
}
