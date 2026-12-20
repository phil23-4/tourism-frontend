import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import AdminShell from '../../components/AdminShell';
import UserAvatar from '../../components/people/UserAvatar';
import UserRoleBadge, {
  EmailVerificationBadge,
} from '../../components/people/UserBadges';
import {
  Button,
  DataTable,
  EmptyState,
  FilterChips,
  FormField,
  InlineMessage,
  Pagination,
} from '../../components/ui';
import { adminRequest } from '../../lib/admin-client';
import { requireAdminPage } from '../../lib/admin-page';
import { hasPermission } from '../../lib/permissions';
import {
  DEFAULT_ROLES,
  USER_PAGE_SIZE,
  USER_SORT_OPTIONS,
  normalizeRoles,
  roleLabel,
  userDisplayName,
} from '../../lib/users';

const DEFAULT_FILTERS = { username: '', role: '' };
const DEFAULT_SORT = 'username:asc';

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

export default function PeoplePage({ admin }) {
  const router = useRouter();
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [usernameDraft, setUsernameDraft] = useState('');
  const [sortBy, setSortBy] = useState(DEFAULT_SORT);
  const [page, setPage] = useState(1);
  const [users, setUsers] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalResults, setTotalResults] = useState(0);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [roles, setRoles] = useState(DEFAULT_ROLES);

  useEffect(() => {
    let active = true;

    adminRequest('/api/admin/roles')
      .then((payload) => {
        if (active && Array.isArray(payload?.roles)) {
          setRoles(normalizeRoles(payload.roles));
        }
      })
      .catch(() => {
        // Keep the built-in fallback labels; the people list still loads.
      });

    return () => {
      active = false;
    };
  }, []);

  const roleFilters = [
    { value: '', label: 'All' },
    ...roles.map((role) => ({
      value: role.key,
      label: roleLabel(role.key, roles),
    })),
  ];

  useEffect(() => {
    if (router.query.notice !== 'deleted') return;

    setNotice('The person has been deleted.');
    router.replace('/people', undefined, { shallow: true });
  }, [router, router.query.notice]);

  useEffect(() => {
    if (!router.isReady) return;

    const queryRole =
      typeof router.query.role === 'string' ? router.query.role : '';

    if (!queryRole) return;

    setFilters((current) =>
      current.role === queryRole ? current : { ...current, role: queryRole }
    );
    setPage(1);
  }, [router.isReady, router.query.role]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      const params = new URLSearchParams({
        page: String(page),
        limit: String(USER_PAGE_SIZE),
        sortBy,
      });

      if (filters.username) params.set('username', filters.username);
      if (filters.role) params.set('role', filters.role);

      try {
        const payload = await adminRequest(
          `/api/admin/users?${params.toString()}`,
          { signal: controller.signal }
        );

        if (!active) return;

        const nextTotalPages = Math.max(
          0,
          Number(payload?.totalPages) || 0
        );
        const maxPage = Math.max(1, nextTotalPages);

        if (page > maxPage) {
          setPage(maxPage);
          return;
        }

        setUsers(Array.isArray(payload?.users) ? payload.users : []);
        setTotalPages(nextTotalPages);
        setTotalResults(Math.max(0, Number(payload?.totalResults) || 0));
        setStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setError(
          requestError?.message ||
            'We could not load people. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [filters, page, reloadKey, router, sortBy]);

  const updateFilters = (patch) => {
    setNotice('');
    setPage(1);
    setFilters((current) => ({ ...current, ...patch }));
  };

  const clearFilters = () => {
    setNotice('');
    setPage(1);
    setFilters(DEFAULT_FILTERS);
    setUsernameDraft('');
    setSortBy(DEFAULT_SORT);
  };

  const columns = [
    {
      key: 'person',
      header: 'Person',
      cellClassName: 'align-middle',
      render: (user) => {
        const name = userDisplayName(user);
        const username = user.username || '';
        const email = user.email || '';
        const secondary = [];

        if (username && name !== username) secondary.push(`@${username}`);
        if (email) secondary.push(email);

        return (
          <div className="flex min-w-[220px] items-center gap-3">
            <UserAvatar user={user} />
            <div className="min-w-0">
              <Link
                href={`/people/${encodeURIComponent(user.id)}`}
                className="block truncate font-medium text-ink underline-offset-4 hover:underline"
              >
                {name}
              </Link>
              <p
                className="mt-0.5 truncate text-[13px] leading-[18px] text-ink-muted"
                title={secondary.join(' · ')}
              >
                {secondary.join(' · ') || '—'}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      key: 'role',
      header: 'Role',
      cellClassName: 'align-middle',
      render: (user) => <UserRoleBadge role={user.role} roles={roles} />,
    },
    {
      key: 'email',
      header: 'Email',
      cellClassName: 'align-middle',
      render: (user) => (
        <EmailVerificationBadge verified={Boolean(user.isEmailVerified)} />
      ),
    },
  ];

  return (
    <AdminShell
      admin={admin}
      title="People"
      description="Manage traveller, guide, lead guide and administrator accounts."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {hasPermission(admin, 'manageUsers') ? (
            <Button size="sm" onClick={() => router.push('/people/new')}>
              Add person
            </Button>
          ) : null}
          <Button
            variant="secondary"
            size="sm"
            loading={status === 'loading'}
            onClick={() => {
              setNotice('');
              setReloadKey((key) => key + 1);
            }}
          >
            Refresh
          </Button>
        </div>
      }
    >
      {notice ? (
        <InlineMessage tone="success" className="mb-4">
          {notice}
        </InlineMessage>
      ) : null}

      <div className="admin-panel p-5 sm:p-6">
        <div>
          <p className="mb-2 text-[13px] font-medium text-ink-soft">Role</p>
          <FilterChips
              label="Filter people by role"
              options={roleFilters}
            value={filters.role}
            onChange={(value) => updateFilters({ role: value })}
          />
        </div>

        <form
          className="mt-5 flex flex-wrap items-end gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            updateFilters({ username: usernameDraft.trim() });
          }}
        >
          <FormField
            id="people-username"
            label="Username"
            optional
            hint="Exact username match."
            className="w-full sm:w-[260px]"
          >
            {({ id, describedBy }) => (
              <input
                id={id}
                type="text"
                value={usernameDraft}
                onChange={(event) => setUsernameDraft(event.target.value)}
                className="admin-field"
                aria-describedby={describedBy}
                maxLength={30}
                autoComplete="off"
              />
            )}
          </FormField>

          <FormField
            id="people-sort"
            label="Sort"
            className="w-full sm:w-[220px]"
          >
            {({ id }) => (
              <select
                id={id}
                value={sortBy}
                onChange={(event) => {
                  setNotice('');
                  setPage(1);
                  setSortBy(event.target.value);
                }}
                className="admin-field"
              >
                {USER_SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            )}
          </FormField>

          <Button type="submit" variant="secondary">
            Search
          </Button>
          <Button type="button" variant="soft" onClick={clearFilters}>
            Clear filters
          </Button>
        </form>
      </div>

      <div className="mt-6">
        <DataTable
          caption="People"
          columns={columns}
          rows={users}
          loading={status === 'loading'}
          loadingLabel="Loading people…"
          error={status === 'error' ? error : ''}
          errorTitle="We could not load people."
          onRetry={() => {
            setNotice('');
            setReloadKey((key) => key + 1);
          }}
          empty={
            <EmptyState
              variant="inline"
              title="No people match these filters."
              description="Try another role or username."
              action={
                <Button variant="secondary" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          }
          minWidthClass="min-w-[760px]"
        />
      </div>

      {status === 'ready' ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-muted">
            <span className="tabular-nums">{totalResults}</span>{' '}
            {totalResults === 1 ? 'person' : 'people'}
          </p>
          {totalPages > 1 ? (
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={(nextPage) => {
                setNotice('');
                setPage(nextPage);
              }}
            />
          ) : null}
        </div>
      ) : null}
    </AdminShell>
  );
}
