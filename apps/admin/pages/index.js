import AdminShell from '../components/AdminShell';
import { EmptyState } from '../components/ui';
import { requireAdminPage } from '../lib/admin-page';

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

export default function OverviewPage({ admin }) {
  return (
    <AdminShell
      admin={admin}
      title="Overview"
      description="Operations at a glance."
    >
      <EmptyState
        title="The admin workspace is ready for its first module."
        description="This app is deployed separately from the public site and keeps its own admin session. Booking, review and content operations will be added here; none of them belong in the traveller-facing frontend."
      />
    </AdminShell>
  );
}
