import Link from 'next/link';
import Layout from '../../../components/common/Layout/layout';
import Seo from '../../../components/common/Seo';
import AccountNav from '../../../components/account/AccountNav';
import ProfileSection from '../../../components/account/ProfileSection';
import InvoiceList from '../../../components/account/InvoiceList';
import { isMfaEnrollmentRequired, readSession } from '../../../lib/session';

const NEXT_PATH = '/account/invoices';

export async function getServerSideProps({ req }) {
  const { user, accessToken, refreshToken } = readSession(req);

  if (!user || (!accessToken && !refreshToken)) {
    return {
      redirect: {
        destination: `/login?next=${encodeURIComponent(NEXT_PATH)}`,
        permanent: false,
      },
    };
  }

  if (isMfaEnrollmentRequired(user)) {
    return {
      redirect: {
        destination: `/mfa-setup?next=${encodeURIComponent(NEXT_PATH)}`,
        permanent: false,
      },
    };
  }

  return { props: {} };
}

export default function AccountInvoices() {
  return (
    <Layout>
      <Seo
        title="My invoices"
        description="Review the invoices issued for your Visit Zimbabwe bookings."
        noindex
      />

      <div className="pt-[72px]">
        <header className="border-b border-[#ebe8e1] bg-[#f7f6f2]">
          <div className="wrap py-10 sm:py-12 lg:py-14">
            <div className="max-w-2xl">
              <p className="eyebrow">Your account</p>
              <h1 className="display-sm mt-4">My invoices</h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-ink-soft sm:text-lg sm:leading-8">
                See the invoices issued for your bookings, what has been paid
                or credited, and the balance on each one. Open an invoice to
                view its saved snapshot or share it securely.
              </p>
              <Link
                href="/profile"
                className="mt-6 inline-flex text-sm font-medium text-ink underline-offset-4 hover:underline"
              >
                ← Back to profile settings
              </Link>
            </div>
          </div>
        </header>

        <AccountNav />

        <div className="wrap max-w-4xl py-10 lg:py-14">
          <ProfileSection
            id="invoices"
            eyebrow="Billing"
            title="Invoice history"
            description="Filter your invoices by status or currency. Every invoice opens to the snapshot saved when it was issued, including any credit notes."
          >
            <InvoiceList />
          </ProfileSection>
        </div>
      </div>
    </Layout>
  );
}
