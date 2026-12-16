import { useState } from 'react';
import { useRouter } from 'next/router';
import { accountRequest } from '../../lib/account-client';
import { AUTH_EVENT } from '../../lib/auth';
import FormMessage from './FormMessage';

export default function AccountDangerZone({ user }) {
  const router = useRouter();
  const [mode, setMode] = useState(null);
  const [acknowledged, setAcknowledged] = useState(false);
  const [confirmName, setConfirmName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const openMode = (nextMode) => {
    setMode(nextMode);
    setAcknowledged(false);
    setConfirmName('');
    setError('');
  };

  const handleDeactivate = async () => {
    if (!acknowledged || saving) return;

    setSaving(true);
    setError('');

    try {
      await accountRequest('/api/account/deactivate', { method: 'POST' });
      window.dispatchEvent(new Event(AUTH_EVENT));
      router.replace('/login?deactivated=1');
    } catch (requestError) {
      setError(requestError.message);
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (confirmName.trim() !== (user?.username || '') || saving) return;

    setSaving(true);
    setError('');

    try {
      await accountRequest('/api/account', { method: 'DELETE' });
      window.dispatchEvent(new Event(AUTH_EVENT));
      router.replace('/restore-account?deleted=1');
    } catch (requestError) {
      setError(requestError.message);
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[#ebe8e1] bg-[#fbfaf8] p-5">
        <p className="text-sm font-semibold text-ink">Deactivate account</p>
        <p className="mt-1.5 text-sm leading-6 text-ink-soft">
          Deactivating immediately signs you out and prevents sign-in. It is
          not reversible from this page, so use this only if you do not intend
          to use the account again.
        </p>

        {mode === 'deactivate' ? (
          <div className="mt-4 rounded-xl border border-[#f0d6d1] bg-white p-4">
            <label className="flex items-start gap-3 text-sm leading-6 text-ink-soft">
              <input
                type="checkbox"
                checked={acknowledged}
                onChange={(event) => setAcknowledged(event.target.checked)}
                className="mt-1 h-4 w-4 rounded border-[#cfc9bd] text-accent focus:ring-accent"
              />
              <span>
                I understand that this account will be deactivated and I will
                not be able to sign in again.
              </span>
            </label>
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleDeactivate}
                className="btn-dark bg-[#8f2d1e] hover:bg-[#7a2619]"
                disabled={!acknowledged || saving}
                aria-busy={saving}
              >
                {saving ? 'Deactivating…' : 'Confirm deactivation'}
              </button>
              <button
                type="button"
                onClick={() => openMode(null)}
                className="btn-outline"
                disabled={saving}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => openMode('deactivate')}
            className="btn-outline mt-4"
          >
            Deactivate account
          </button>
        )}
      </div>

      <div className="rounded-2xl border border-[#f0d6d1] bg-[#fdf8f6] p-5">
        <p className="text-sm font-semibold text-ink">Delete account</p>
        <p className="mt-1.5 text-sm leading-6 text-ink-soft">
          Deletion signs you out and moves your account into the deletion
          queue. You can request restoration by email; an administrator must
          approve it. Deleting does not refund or cancel any future bookings.
        </p>

        {mode === 'delete' ? (
          <div className="mt-4 rounded-xl border border-[#f0d6d1] bg-white p-4">
            <label htmlFor="delete-account-confirmation" className="label">
              Type your username to confirm
            </label>
            <input
              id="delete-account-confirmation"
              type="text"
              autoComplete="off"
              className="field"
              value={confirmName}
              onChange={(event) => setConfirmName(event.target.value)}
              aria-describedby="delete-account-hint"
            />
            <p id="delete-account-hint" className="mt-2 text-xs leading-5 text-ink-muted">
              Username: <span className="font-medium text-ink">{user?.username}</span>
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleDelete}
                className="btn-dark bg-[#8f2d1e] hover:bg-[#7a2619]"
                disabled={confirmName.trim() !== (user?.username || '') || saving}
                aria-busy={saving}
              >
                {saving ? 'Deleting…' : 'Confirm deletion'}
              </button>
              <button
                type="button"
                onClick={() => openMode(null)}
                className="btn-outline"
                disabled={saving}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => openMode('delete')}
            className="btn-outline mt-4 border-[#e3bdb5] text-[#8f2d1e] hover:bg-[#fdf3f0]"
          >
            Delete account
          </button>
        )}
      </div>

      <FormMessage error={error} success="" />
    </div>
  );
}
