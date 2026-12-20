import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import AdminShell from '../components/AdminShell';
import RoleForm from '../components/roles/RoleForm';
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  InlineMessage,
  Skeleton,
} from '../components/ui';
import { adminRequest } from '../lib/admin-client';
import { requireAdminPage } from '../lib/admin-page';
import { hasPermission } from '../lib/permissions';
import {
  normalizePermissionCatalogue,
  permissionLabel,
  roleErrorMessage,
} from '../lib/roles';
import { normalizeRoles, roleLabel } from '../lib/users';

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

function RoleCard({
  role,
  catalogue,
  onEdit,
  onDelete,
  canManage,
}) {
  const [showPermissions, setShowPermissions] = useState(false);

  return (
    <li className="admin-panel p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-ink">
              {roleLabel(role.key, [role])}
            </h3>
            <Badge tone={role.isSystem ? 'neutral' : 'positive'}>
              {role.isSystem ? 'Built-in' : 'Custom'}
            </Badge>
          </div>
          <p className="mt-1 font-mono text-[12px] text-ink-muted">
            {role.key}
          </p>
          {role.description ? (
            <p className="mt-2 max-w-2xl text-sm leading-[22px] text-ink-soft">
              {role.description}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-surface-muted px-2.5 py-1 text-[12px] font-medium text-ink-soft">
            {role.userCount} {role.userCount === 1 ? 'person' : 'people'}
          </span>
          <span className="rounded-full bg-surface-muted px-2.5 py-1 text-[12px] font-medium text-ink-soft">
            {role.permissions.length} permissions
          </span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <Link
          href={`/people?role=${encodeURIComponent(role.key)}`}
          className="text-[13px] font-medium text-ink underline underline-offset-4"
        >
          View people with this role
        </Link>
        <button
          type="button"
          onClick={() => setShowPermissions((current) => !current)}
          className="text-[13px] font-medium text-ink underline underline-offset-4"
          aria-expanded={showPermissions}
        >
          {showPermissions ? 'Hide permissions' : 'Show permissions'}
        </button>
        {role.isSystem ? (
          <span className="text-[13px] text-ink-muted">
            Built-in roles are read-only.
          </span>
        ) : canManage ? (
          <>
            <button
              type="button"
              onClick={() => onEdit(role)}
              className="text-[13px] font-medium text-ink underline underline-offset-4"
            >
              Edit role
            </button>
            <button
              type="button"
              onClick={() => onDelete(role)}
              className="text-[13px] font-medium text-danger underline underline-offset-4"
            >
              Delete role
            </button>
          </>
        ) : (
          <span className="text-[13px] text-ink-muted">
            Your role can view the catalogue but not change roles.
          </span>
        )}
      </div>

      {showPermissions ? (
        role.permissions.length ? (
          <ul className="mt-3 grid gap-1.5 text-[13px] text-ink-soft sm:grid-cols-2">
            {role.permissions.map((permission) => (
              <li key={permission} className="break-words">
                <span className="font-medium text-ink">
                  {permissionLabel(permission, catalogue)}
                </span>{' '}
                <span className="font-mono text-[12px] text-ink-muted">
                  {permission}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-[13px] text-ink-muted">
            This role has no permissions.
          </p>
        )
      ) : null}
    </li>
  );
}

export default function RolesPage({ admin }) {
  const router = useRouter();
  const canManage = hasPermission(admin, 'roles.manage');
  const [roles, setRoles] = useState([]);
  const [catalogue, setCatalogue] = useState({ groups: [], permissions: [] });
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [editor, setEditor] = useState(null);
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletePending, setDeletePending] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      try {
        const [rolesPayload, permissionsPayload] = await Promise.all([
          adminRequest('/api/admin/roles', { signal: controller.signal }),
          adminRequest('/api/admin/roles/permissions', {
            signal: controller.signal,
          }),
        ]);

        if (!active) return;

        if (!Array.isArray(rolesPayload?.roles)) {
          throw new Error('The API returned an unexpected role list response.');
        }

        setRoles(normalizeRoles(rolesPayload.roles));
        setCatalogue(
          normalizePermissionCatalogue(permissionsPayload || {})
        );
        setStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setError(
          requestError?.message ||
            'We could not load roles and permissions. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadKey, router]);

  const openCreate = () => {
    setNotice('');
    setEditor({ mode: 'create', role: null });
  };

  const openEdit = (role) => {
    setNotice('');
    setEditor({ mode: 'edit', role });
  };

  const handleSaved = async (role, mode) => {
    setEditor(null);
    setNotice(
      mode === 'create'
        ? `Role “${roleLabel(role?.key, [role])}” created.`
        : `Role “${roleLabel(role?.key, [role])}” updated.`
    );
    setReloadKey((key) => key + 1);
    // Role edits can change the caller's own effective permissions, so re-run
    // the server-side guard and pick up a fresh /v1/users/me/permissions read.
    router.replace(router.asPath, undefined, { scroll: false });
  };

  const openDelete = (role) => {
    setNotice('');
    setDeleteError('');
    setDeleteTarget(role);
  };

  const confirmDelete = async () => {
    if (!deleteTarget || deletePending) return;

    setDeletePending(true);
    setDeleteError('');

    try {
      await adminRequest(
        `/api/admin/roles/${encodeURIComponent(deleteTarget.key)}`,
        { method: 'DELETE' }
      );
      const name = roleLabel(deleteTarget.key, [deleteTarget]);
      setDeletePending(false);
      setDeleteTarget(null);
      setNotice(`Role “${name}” deleted.`);
      setReloadKey((key) => key + 1);
    } catch (requestError) {
      if (requestError?.status === 401) {
        setDeletePending(false);
        await router.replace('/signin');
        return;
      }

      setDeletePending(false);
      setDeleteError(
        roleErrorMessage(
          requestError?.errorCode,
          requestError?.message ||
            'We could not delete that role. Please try again.'
        )
      );
    }
  };

  return (
    <AdminShell
      admin={admin}
      title="Roles and permissions"
      description="Manage custom roles and inspect the grouped permission catalogue."
      actions={
        canManage ? (
          <Button
            size="sm"
            onClick={openCreate}
            disabled={status !== 'ready' || Boolean(editor)}
          >
            New custom role
          </Button>
        ) : null
      }
    >
      {notice ? (
        <InlineMessage tone="success" className="mb-4">
          {notice}
        </InlineMessage>
      ) : null}

      <div className="space-y-6">
        {editor && canManage ? (
          <RoleForm
            key={editor.mode === 'edit' ? `edit-${editor.role?.key}` : 'create'}
            mode={editor.mode}
            role={editor.role}
            roles={roles}
            catalogue={catalogue}
            onSaved={handleSaved}
            onCancel={() => setEditor(null)}
          />
        ) : null}

        <section className="admin-panel p-5 sm:p-6">
          <h2 className="text-lg font-semibold">Role assignment</h2>
          <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
            Assign roles to people from the People module. Changing a
            person’s role revokes their active sessions immediately and
            requires them to sign in again.
          </p>
          <InlineMessage tone="info" className="mt-4">
            Effective permissions from /v1/users/me/permissions now drive the
            admin navigation, page access and action buttons. Custom roles
            still cannot sign in to the panel: /v1/users/me requires the
            legacy manageUser right, which custom roles cannot be granted.
          </InlineMessage>
          <Link
            href="/people"
            className="mt-4 inline-block text-sm font-medium text-ink underline underline-offset-4"
          >
            Open People
          </Link>
        </section>

        {status === 'loading' ? (
          <section className="admin-panel p-5 sm:p-6" role="status" aria-live="polite">
            <p className="sr-only">Loading roles…</p>
            <Skeleton className="h-4 w-40" />
            <Skeleton className="mt-4 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-2/3" />
          </section>
        ) : status === 'error' ? (
          <ErrorState
            title="We could not load roles and permissions."
            description={error}
            onRetry={() => setReloadKey((key) => key + 1)}
          />
        ) : roles.length === 0 ? (
          <EmptyState
            title="No roles found."
            description="The role catalogue is empty."
          />
        ) : (
          <section aria-label="Roles">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-semibold">Role catalogue</h2>
              <p className="text-[13px] text-ink-muted">
                {roles.length} {roles.length === 1 ? 'role' : 'roles'} ·
                built-in roles are read-only
              </p>
            </div>
            <ul className="space-y-4">
              {roles.map((role) => (
                <RoleCard
                  key={role.key}
                  role={role}
                  catalogue={catalogue}
                  onEdit={openEdit}
                  onDelete={openDelete}
                  canManage={canManage}
                />
              ))}
            </ul>
          </section>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (deletePending) return;
          setDeleteTarget(null);
          setDeleteError('');
        }}
        title={`Delete the ${deleteTarget ? roleLabel(deleteTarget.key, [deleteTarget]) : ''} role?`}
        description="This permanently removes the custom role. People assigned to it must be reassigned first, otherwise the API refuses the delete."
        confirmLabel="Delete role"
        pendingLabel="Deleting role…"
        tone="danger"
        pending={deletePending}
        error={deleteError}
        onConfirm={confirmDelete}
      />
    </AdminShell>
  );
}
