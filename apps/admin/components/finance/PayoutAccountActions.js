import { useState } from 'react';
import { useRouter } from 'next/router';
import { useAdminCan } from '../AdminPermissionContext';
import { Button, InlineMessage } from '../ui';
import { adminRequest } from '../../lib/admin-client';

export default function PayoutAccountActions({
  account,
  onUpdated,
  onOnboardingLink,
  size = 'sm',
}) {
  const router = useRouter();
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const canManage = useAdminCan(['managePayments']);
  const canOnboard = ['pending', 'onboarding', 'restricted'].includes(
    account?.status
  );

  const createLink = async () => {
    if (busy) return;

    setBusy('link');
    setError('');

    try {
      const payload = await adminRequest(
        `/api/admin/payout-accounts/${encodeURIComponent(
          account.id
        )}/onboarding-link`,
        { method: 'POST' }
      );

      if (!payload?.onboardingUrl) {
        throw new Error(
          'The API did not return an onboarding link.'
        );
      }

      setBusy('');
      onOnboardingLink?.(payload);
    } catch (requestError) {
      if (requestError?.status === 401) {
        setBusy('');
        await router.replace('/signin');
        return;
      }

      setBusy('');
      setError(
        requestError?.message ||
          'We could not create an onboarding link. Please try again.'
      );
    }
  };

  const sync = async () => {
    if (busy) return;

    setBusy('sync');
    setError('');

    try {
      const payload = await adminRequest(
        `/api/admin/payout-accounts/${encodeURIComponent(
          account.id
        )}/sync`,
        { method: 'POST' }
      );

      if (!payload?.account) {
        throw new Error(
          'The API returned an unexpected payout account response.'
        );
      }

      setBusy('');
      onUpdated?.(payload.account);
    } catch (requestError) {
      if (requestError?.status === 401) {
        setBusy('');
        await router.replace('/signin');
        return;
      }

      setBusy('');
      setError(
        requestError?.message ||
          'We could not sync that payout account. Please try again.'
      );
    }
  };

  if (!canManage) {
    return (
      <p className="text-sm leading-[22px] text-ink-muted">
        Your role can view payout accounts but cannot change them.
      </p>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {canOnboard ? (
          <Button
            variant="secondary"
            size={size}
            loading={busy === 'link'}
            disabled={Boolean(busy) && busy !== 'link'}
            onClick={createLink}
          >
            Onboarding link
          </Button>
        ) : null}
        <Button
          variant="soft"
          size={size}
          loading={busy === 'sync'}
          disabled={Boolean(busy) && busy !== 'sync'}
          onClick={sync}
        >
          Sync
        </Button>
      </div>
      {error ? (
        <InlineMessage tone="error" className="mt-2">
          {error}
        </InlineMessage>
      ) : null}
    </div>
  );
}
