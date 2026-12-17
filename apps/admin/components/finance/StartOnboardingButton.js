import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { Button, ConfirmDialog, FormField, InlineMessage } from '../ui';
import { adminRequest } from '../../lib/admin-client';
import { roleLabel } from '../../lib/users';

export default function StartOnboardingButton({ onStarted, size = 'sm' }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [recipient, setRecipient] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function loadOptions() {
      setLoading(true);
      setLoadError('');

      try {
        const payload = await adminRequest(
          '/api/admin/users/guide-options',
          { signal: controller.signal }
        );

        if (!active) return;
        setOptions(Array.isArray(payload?.guides) ? payload.guides : []);
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setLoadError(
          requestError?.message ||
            'We could not load guide options. Please try again.'
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadOptions();

    return () => {
      active = false;
      controller.abort();
    };
  }, [router]);

  const openDialog = () => {
    setError('');
    setOpen(true);
  };

  const closeDialog = () => {
    if (saving) return;
    setOpen(false);
    setError('');
  };

  const execute = async () => {
    if (saving) return;

    if (!recipient) {
      setError('Choose a person to onboard.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      const payload = await adminRequest(
        '/api/admin/payout-accounts/onboarding',
        { method: 'POST', body: { user: recipient } }
      );

      if (!payload?.onboardingUrl) {
        throw new Error(
          'The API did not return an onboarding link.'
        );
      }

      setSaving(false);
      setOpen(false);
      setRecipient('');
      onStarted?.(payload);
    } catch (requestError) {
      if (requestError?.status === 401) {
        setSaving(false);
        await router.replace('/signin');
        return;
      }

      setSaving(false);
      setError(
        requestError?.message ||
          'We could not start payout onboarding. Please try again.'
      );
    }
  };

  return (
    <>
      <Button size={size} onClick={openDialog}>
        Start onboarding
      </Button>

      <ConfirmDialog
        open={open}
        onClose={closeDialog}
        title="Start payout onboarding?"
        description="This creates or reuses a Stripe Connect Express account for the selected guide and generates a hosted onboarding link."
        confirmLabel="Start onboarding"
        pendingLabel="Starting onboarding…"
        tone="default"
        pending={saving}
        error={error}
        onConfirm={execute}
      >
        {loadError ? (
          <InlineMessage tone="error">{loadError}</InlineMessage>
        ) : null}
        <FormField
          id="start-onboarding-recipient"
          label="Person"
          hint={
            loading
              ? 'Loading guides…'
              : 'Choose the guide or lead guide to onboard.'
          }
        >
          {({ id, describedBy }) => (
            <select
              id={id}
              value={recipient}
              onChange={(event) => setRecipient(event.target.value)}
              className="admin-field"
              disabled={loading}
              aria-describedby={describedBy}
            >
              <option value="">Choose a person</option>
              {options.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name || option.username} ·{' '}
                  {roleLabel(option.role)}
                </option>
              ))}
            </select>
          )}
        </FormField>
      </ConfirmDialog>
    </>
  );
}
