import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import AdminShell from '../../../components/AdminShell';
import DestinationForm from '../../../components/content/DestinationForm';
import { requireAdminPage } from '../../../lib/admin-page';

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

export default function NewDestinationPage({ admin }) {
  const router = useRouter();

  return (
    <AdminShell
      admin={admin}
      title="New destination"
      description="Add a destination to the public tourism catalogue."
    >
      <Link
        href="/content/destinations"
        className="inline-flex items-center gap-2 text-sm font-medium text-ink underline underline-offset-4"
      >
        <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
        Back to destinations
      </Link>

      <div className="mt-6">
        <DestinationForm
          onSaved={(destination) =>
            router.push(
              `/content/destinations/${encodeURIComponent(
                destination.id
              )}?notice=created`
            )
          }
          onCancel={() => router.push('/content/destinations')}
        />
      </div>
    </AdminShell>
  );
}
