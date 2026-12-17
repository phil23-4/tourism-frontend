import AdminShell from '../components/AdminShell';
import ComingSoon from '../components/ComingSoon';
import { requireAdminPage } from '../lib/admin-page';

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

export default function ReviewsPage({ admin }) {
  return (
    <AdminShell
      admin={admin}
      title="Reviews"
      description="Moderate traveller reviews and handle reports."
    >
      <ComingSoon title="Review moderation is not connected yet.">
        The public site lets travellers write and manage their own reviews. Moderation
        will live here, behind the admin role.
      </ComingSoon>
    </AdminShell>
  );
}
