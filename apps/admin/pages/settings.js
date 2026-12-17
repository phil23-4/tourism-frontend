import AdminShell from '../components/AdminShell';
import ComingSoon from '../components/ComingSoon';
import { requireAdminPage } from '../lib/admin-page';

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

export default function SettingsPage({ admin }) {
  return (
    <AdminShell
      admin={admin}
      title="Settings"
      description="Admin workspace and account settings."
    >
      <div className="admin-panel p-6">
        <p className="admin-eyebrow">Signed in</p>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium uppercase tracking-[0.12em] text-ink-muted">
              Name
            </dt>
            <dd className="mt-1 text-sm text-ink">{admin?.username || '—'}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-[0.12em] text-ink-muted">
              Email
            </dt>
            <dd className="mt-1 text-sm text-ink">{admin?.email || '—'}</dd>
          </div>
        </dl>
      </div>

      <div className="mt-6">
        <ComingSoon title="Workspace settings are not connected yet.">
          Notification preferences, team access and reporting defaults will be added
          once the admin API is defined.
        </ComingSoon>
      </div>
    </AdminShell>
  );
}
