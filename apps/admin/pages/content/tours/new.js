import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import AdminShell from '../../../components/AdminShell';
import TourForm from '../../../components/content/TourForm';
import { requireAdminPage } from '../../../lib/admin-page';

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

export default function NewTourPage({ admin }) {
  const router = useRouter();

  return (
    <AdminShell
      admin={admin}
      title="New tour"
      description="Add a tour with departures, itinerary locations and guides."
    >
      <Link
        href="/content/tours"
        className="inline-flex items-center gap-2 text-sm font-medium text-ink underline underline-offset-4"
      >
        <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
        Back to tours
      </Link>

      <div className="mt-6">
        <TourForm
          onSaved={(tour, meta) =>
            router.push(
              `/content/tours/${encodeURIComponent(tour.id)}?notice=created${
                meta?.mediaWarning ? '&mediaWarning=1' : ''
              }`
            )
          }
          onCancel={() => router.push('/content/tours')}
        />
      </div>
    </AdminShell>
  );
}
