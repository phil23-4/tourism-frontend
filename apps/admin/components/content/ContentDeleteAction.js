import { useState } from 'react';
import { useRouter } from 'next/router';
import { Button, ConfirmDialog, FormField } from '../ui';
import { adminRequest } from '../../lib/admin-client';

export default function ContentDeleteAction({
  entity,
  label,
  description,
  deleteUrl,
  onDeleted,
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const openDialog = () => {
    setReason('');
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

    setSaving(true);
    setError('');

    try {
      const query = reason.trim()
        ? `?reason=${encodeURIComponent(reason.trim())}`
        : '';
      const payload = await adminRequest(`${deleteUrl}${query}`, {
        method: 'DELETE',
      });

      setSaving(false);
      setOpen(false);
      onDeleted?.(payload);
    } catch (requestError) {
      if (requestError?.status === 401) {
        setSaving(false);
        await router.replace('/signin');
        return;
      }

      setSaving(false);
      setError(
        requestError?.message ||
          `We could not delete that ${entity}. Please try again.`
      );
    }
  };

  return (
    <>
      <Button
        variant="danger-subtle"
        size="md"
        className="w-full"
        onClick={openDialog}
      >
        {label || `Delete ${entity}`}
      </Button>

      <ConfirmDialog
        open={open}
        onClose={closeDialog}
        title={`Delete this ${entity}?`}
        description={description}
        confirmLabel={label || `Delete ${entity}`}
        pendingLabel={`Deleting ${entity}…`}
        tone="danger"
        pending={saving}
        error={error}
        onConfirm={execute}
      >
        <FormField
          id={`delete-${entity}-reason`}
          label="Deletion reason"
          optional
          hint="Stored on the deletion record."
        >
          {({ id, describedBy }) => (
            <textarea
              id={id}
              aria-describedby={describedBy}
              rows={3}
              maxLength={500}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              className="admin-field h-auto min-h-[112px] resize-y py-3"
              placeholder={`Why is this ${entity} being deleted?`}
            />
          )}
        </FormField>
      </ConfirmDialog>
    </>
  );
}
