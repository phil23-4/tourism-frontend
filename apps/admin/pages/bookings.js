import AdminShell from '../components/AdminShell';
import ComingSoon from '../components/ComingSoon';
import { requireAdminPage } from '../lib/admin-page';

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

export default function BookingsPage({ admin }) {
  return (
    <AdminShell
      admin={admin}
      title="Bookings"
      description="Confirm, cancel and follow up on traveller bookings."
    >
      <ComingSoon title="Booking operations are not connected yet.">
        This module will call the tourism API through same-origin admin BFF routes
        that enforce the administrator role. Travellers can still manage their own
        reservations from the public site.
      </ComingSoon>
    </AdminShell>
  );
}
