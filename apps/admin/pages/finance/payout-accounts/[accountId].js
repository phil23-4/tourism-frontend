import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import AdminShell from '../../../components/AdminShell';
import RecordAuditTimeline from '../../../components/audit/RecordAuditTimeline';
import OnboardingLinkNotice from '../../../components/finance/OnboardingLinkNotice';
import PayoutAccountActions from '../../../components/finance/PayoutAccountActions';
import { PayoutAccountStatusBadge } from '../../../components/finance/FinanceBadges';
import UserAvatar from '../../../components/people/UserAvatar';
import {
  Badge,
  ErrorState,
  InlineMessage,
  Skeleton,
} from '../../../components/ui';
import { adminRequest } from '../../../lib/admin-client';
import { requireAdminPage } from '../../../lib/admin-page';
import {
  formatFinanceDateTime,
  payoutProviderLabel,
} from '../../../lib/finance';
import { userDisplayName } from '../../../lib/users';

function DetailItem({ label, children }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
        {label}
      </dt>
      <dd className="mt-1.5 text-sm leading-[22px] text-ink">
        {children || '—'}
      </dd>
    </div>
  );
}

function RequirementList({ label, values }) {
  const list = Array.isArray(values) ? values.filter(Boolean) : [];

  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
        {label}
      </dt>
      {list.length === 0 ? (
        <dd className="mt-1.5 text-sm leading-[22px] text-ink-muted">
          None
        </dd>
      ) : (
        <dd className="mt-1.5">
          <ul className="list-inside list-disc space-y-1 text-sm leading-[22px] text-ink">
            {list.map((item, index) => (
              <li key={`${item}-${index}`}>{item}</li>
            ))}
          </ul>
        </dd>
      )}
    </div>
  );
}

export async function getServerSideProps(context) {
  const guard = await requireAdminPage(context);

  if (guard.redirect) return guard;

  return {
    props: {
      ...guard.props,
      accountId: String(context.params.accountId),
    },
  };
}

export default function PayoutAccountDetailPage({ admin, accountId }) {
  const router = useRouter();
  const [account, setAccount] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [onboardingLink, setOnboardingLink] = useState(null);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      try {
        const payload = await adminRequest(
          `/api/admin/payout-accounts/${encodeURIComponent(accountId)}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!payload?.account) {
          throw new Error(
            'The API returned an unexpected payout account response.'
          );
        }

        setAccount(payload.account);
        setStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setError(
          requestError?.message ||
            'We could not load that payout account. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [accountId, reloadKey, router]);

  if (status === 'loading') {
    return (
      <AdminShell
        admin={admin}
        title="Payout account"
        description="Stripe Connect onboarding state and account capabilities."
      >
        <div role="status" aria-live="polite" className="space-y-4">
          <p className="sr-only">Loading payout account…</p>
          <div className="admin-panel p-6 sm:p-8">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="mt-4 h-8 w-64 max-w-full" />
            <Skeleton className="mt-6 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-2/3" />
          </div>
        </div>
      </AdminShell>
    );
  }

  if (status === 'error' || !account) {
    return (
      <AdminShell
        admin={admin}
        title="Payout account"
        description="Stripe Connect onboarding state and account capabilities."
      >
        <ErrorState
          title="We could not load that payout account."
          description={
            error ||
            'The payout account may have been removed. Return to the payout accounts list to try again.'
          }
          onRetry={() => setReloadKey((key) => key + 1)}
        >
          <Link
            href="/finance/payout-accounts"
            className="text-sm font-medium text-ink underline underline-offset-4"
          >
            Back to payout accounts
          </Link>
        </ErrorState>
      </AdminShell>
    );
  }

  const handleUpdated = (updated) => {
    setAccount((current) => ({
      ...current,
      ...updated,
      user:
        updated?.user && typeof updated.user === 'object'
          ? updated.user
          : current?.user,
    }));
    setNotice('The payout account has been synced.');
  };

  const person =
    account.user && typeof account.user === 'object' ? account.user : null;

  return (
    <AdminShell
      admin={admin}
      title="Payout account"
      description="Stripe Connect onboarding state and account capabilities."
    >
      <Link
        href="/finance/payout-accounts"
        className="inline-flex items-center gap-2 text-sm font-medium text-ink underline underline-offset-4"
      >
        <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
        Back to payout accounts
      </Link>

      {notice ? (
        <InlineMessage tone="success" className="mt-4">
          {notice}
        </InlineMessage>
      ) : null}
      <OnboardingLinkNotice link={onboardingLink} />

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6 xl:order-1">
          <section className="admin-panel p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex min-w-0 items-center gap-4">
                <UserAvatar user={person} size="lg" />
                <div className="min-w-0">
                  <p className="admin-eyebrow">Payout account</p>
                  <h2 className="mt-1 break-all text-xl sm:text-2xl">
                    {person ? (
                      <Link
                        href={`/people/${encodeURIComponent(person.id)}`}
                        className="underline-offset-4 hover:underline"
                      >
                        {userDisplayName(person)}
                      </Link>
                    ) : (
                      'Person unavailable'
                    )}
                  </h2>
                  <p className="mt-1 break-all text-sm leading-[22px] text-ink-soft">
                    {person?.email || '—'}
                  </p>
                  <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
                    {payoutProviderLabel(account.provider)}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <PayoutAccountStatusBadge status={account.status} />
                <Badge
                  tone={account.chargesEnabled ? 'positive' : 'neutral'}
                >
                  {account.chargesEnabled ? 'Charges on' : 'Charges off'}
                </Badge>
                <Badge
                  tone={account.payoutsEnabled ? 'positive' : 'neutral'}
                >
                  {account.payoutsEnabled ? 'Payouts on' : 'Payouts off'}
                </Badge>
              </div>
            </div>
          </section>

          <section className="admin-panel p-5 sm:p-6">
            <h2 className="text-lg font-semibold">Account details</h2>
            <dl className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <DetailItem label="Account ID">
                <span className="break-all">{account.id}</span>
              </DetailItem>
              <DetailItem label="Stripe account ID">
                <span className="break-all">
                  {account.providerAccountId}
                </span>
              </DetailItem>
              <DetailItem label="Country">{account.country}</DetailItem>
              <DetailItem label="Onboarding complete">
                {account.onboardingComplete ? 'Yes' : 'No'}
              </DetailItem>
              <DetailItem label="Details submitted">
                {account.detailsSubmitted ? 'Yes' : 'No'}
              </DetailItem>
              <DetailItem label="Last synced">
                {formatFinanceDateTime(account.lastSyncedAt)}
              </DetailItem>
              {account.disabledReason ? (
                <div className="sm:col-span-2 lg:col-span-3">
                  <DetailItem label="Disabled reason">
                    {account.disabledReason}
                  </DetailItem>
                </div>
              ) : null}
            </dl>
          </section>

          <section className="admin-panel p-5 sm:p-6">
            <h2 className="text-lg font-semibold">Requirements</h2>
            <dl className="mt-5 grid gap-5 sm:grid-cols-2">
              <RequirementList
                label="Currently due"
                values={account.requirementsDue}
              />
              <RequirementList
                label="Past due"
                values={account.requirementsPastDue}
              />
            </dl>
          </section>
        </div>

        <aside className="order-first space-y-4 xl:order-2">
          <section className="admin-panel p-5">
            <h2 className="text-base font-semibold">Account actions</h2>
            <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
              Generate a fresh hosted onboarding link or pull the latest
              account state from Stripe.
            </p>
            <div className="mt-4">
              <PayoutAccountActions
                account={account}
                onUpdated={handleUpdated}
                onOnboardingLink={(payload) => {
                  setOnboardingLink(payload);
                  setNotice('');
                }}
                size="md"
              />
            </div>
          </section>
        </aside>
      </div>

      <div className="mt-6">
        <RecordAuditTimeline
          resourceType="payout_account"
          resourceId={account.id}
        />
      </div>
    </AdminShell>
  );
}
