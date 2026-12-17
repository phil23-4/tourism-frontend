import AdminShell from '../components/AdminShell';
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
      <div className="admin-empty">
        <p className="admin-eyebrow">Admin scaffold</p>
        <h2 className="text-lg font-semibold">
          The admin workspace is ready for its first module.
        </h2>
        <p className="max-w-2xl text-sm leading-[22px] text-ink-soft">
          This app is deployed separately from the public site and keeps its own admin
          session. Booking, review and content operations will be added here; none of
          them belong in the traveller-facing frontend.
        </p>
      </div>
    </AdminShell>
  );
}
