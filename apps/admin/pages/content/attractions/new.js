import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import AdminShell from '../../../components/AdminShell';
import AttractionForm from '../../../components/content/AttractionForm';
import { requireAdminPage } from '../../../lib/admin-page';

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

export default function NewAttractionPage({ admin }) {
  const router = useRouter();

  return (
    <AdminShell
      admin={admin}
      title="New attraction"
      description="Add an attraction, its location and highlight media."
    >
      <Link
        href="/content/attractions"
        className="inline-flex items-center gap-2 text-sm font-medium text-ink underline underline-offset-4"
      >
        <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
        Back to attractions
      </Link>

      <div className="mt-6">
        <AttractionForm
          onSaved={(attraction, meta) =>
            router.push(
              `/content/attractions/${encodeURIComponent(
                attraction.id
              )}?notice=created${
                meta?.mediaWarning ? '&mediaWarning=1' : ''
              }`
            )
          }
          onCancel={() => router.push('/content/attractions')}
        />
      </div>
    </AdminShell>
  );
}
