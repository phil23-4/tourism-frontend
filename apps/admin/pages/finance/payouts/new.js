import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import AdminShell from '../../../components/AdminShell';
import PayoutCreateForm from '../../../components/finance/PayoutCreateForm';
import { requireAdminPage } from '../../../lib/admin-page';

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

export default function NewPayoutPage({ admin }) {
  const router = useRouter();

  return (
    <AdminShell
      admin={admin}
      title="New payout"
      description="Create a payout for a guide or operator from the platform balance."
    >
      <Link
        href="/finance/payouts"
        className="inline-flex items-center gap-2 text-sm font-medium text-ink underline underline-offset-4"
      >
        <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
        Back to payouts
      </Link>

      <div className="mt-6">
        <PayoutCreateForm
          onCreated={(payout) =>
            router.push(
              `/finance/payouts/${encodeURIComponent(
                payout.id
              )}?notice=created`
            )
          }
          onCancel={() => router.push('/finance/payouts')}
        />
      </div>
    </AdminShell>
  );
}
