import Link from 'next/link';
import Layout from '../../../components/common/Layout/layout';
import Seo from '../../../components/common/Seo';
import AccountNav from '../../../components/account/AccountNav';
import InvoiceDetail from '../../../components/account/InvoiceDetail';
import { isObjectId } from '../../../lib/ids';
import { isMfaEnrollmentRequired, readSession } from '../../../lib/session';

export async function getServerSideProps({ req, params }) {
  const invoiceId = params?.invoiceId;

  if (!isObjectId(invoiceId)) {
    return { notFound: true };
  }

  const { user, accessToken, refreshToken } = readSession(req);

  if (!user || (!accessToken && !refreshToken)) {
    return {
      redirect: {
        destination: `/login?next=${encodeURIComponent(
          `/account/invoices/${invoiceId}`
        )}`,
        permanent: false,
      },
    };
  }

  if (isMfaEnrollmentRequired(user)) {
    return {
      redirect: {
        destination: `/mfa-setup?next=${encodeURIComponent(
          `/account/invoices/${invoiceId}`
        )}`,
        permanent: false,
      },
    };
  }

  return { props: { invoiceId } };
}

export default function InvoiceDetailsPage({ invoiceId }) {
  return (
    <Layout>
      <Seo
        title="Invoice details"
        description="View a saved Visit Zimbabwe invoice snapshot and its share links."
        noindex
      />

      <div className="pt-[72px] print:pt-0">
        <header className="border-b border-[#ebe8e1] bg-[#f7f6f2] print:hidden">
          <div className="wrap py-10 sm:py-12 lg:py-14">
            <div className="max-w-2xl">
              <p className="eyebrow">Your account</p>
              <h1 className="display-sm mt-4">Invoice details</h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-ink-soft sm:text-lg sm:leading-8">
                The saved snapshot of this invoice, including its line items,
                payments, credits and share links. You can print it with your
                browser.
              </p>
              <Link
                href="/account/invoices"
                className="mt-6 inline-flex text-sm font-medium text-ink underline-offset-4 hover:underline"
              >
                ← All invoices
              </Link>
            </div>
          </div>
        </header>

        <div className="print:hidden">
          <AccountNav />
        </div>

        <div className="wrap max-w-4xl py-10 lg:py-14 print:max-w-none print:py-0">
          <InvoiceDetail invoiceId={invoiceId} />
        </div>
      </div>
    </Layout>
  );
}
