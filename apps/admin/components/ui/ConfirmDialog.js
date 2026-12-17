import { useRef } from 'react';
import {
  Description,
  Dialog,
  DialogBackdrop,
  DialogPanel,
  DialogTitle,
} from '@headlessui/react';
import { XMarkIcon } from '@heroicons/react/24/outline';
import Button from './Button';
import InlineMessage from './InlineMessage';

const CONFIRM_VARIANTS = {
  default: 'primary',
  accent: 'accent',
  danger: 'danger',
};

export default function ConfirmDialog({
  open,
  onClose,
  title,
  description,
  children,
  confirmLabel = 'Confirm',
  pendingLabel,
  cancelLabel = 'Cancel',
  tone = 'default',
  pending = false,
  error = '',
  onConfirm,
}) {
  const cancelRef = useRef(null);

  const close = () => {
    if (pending) return;
    onClose?.();
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      initialFocus={cancelRef}
      className="relative z-[110]"
    >
      <DialogBackdrop
        transition
        className="fixed inset-0 bg-black/40 backdrop-blur-sm transition-opacity duration-200 data-[closed]:opacity-0"
      />

      <div className="fixed inset-0 flex items-end justify-center p-4 sm:items-center">
        <DialogPanel
          transition
          className="max-h-[calc(100vh-2rem)] w-full max-w-[480px] overflow-y-auto rounded-3xl border border-line-soft bg-paper p-6 shadow-soft transition duration-200 data-[closed]:translate-y-3 data-[closed]:opacity-0 sm:p-8"
        >
          <div className="flex items-start justify-between gap-4">
            <DialogTitle className="text-xl font-semibold text-ink">
              {title}
            </DialogTitle>
            <button
              type="button"
              onClick={close}
              disabled={pending}
              aria-label="Close dialog"
              className="-mr-1 -mt-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink disabled:pointer-events-none disabled:opacity-50"
            >
              <XMarkIcon className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {description ? (
            <Description className="mt-2 text-sm leading-[22px] text-ink-soft">
              {description}
            </Description>
          ) : null}

          {children ? <div className="mt-4">{children}</div> : null}

          {error ? (
            <div className="mt-4">
              <InlineMessage tone="error">{error}</InlineMessage>
            </div>
          ) : null}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
            <Button
              ref={cancelRef}
              variant="secondary"
              onClick={close}
              disabled={pending}
            >
              {cancelLabel}
            </Button>
            <Button
              variant={CONFIRM_VARIANTS[tone] || CONFIRM_VARIANTS.default}
              onClick={onConfirm}
              loading={pending}
            >
              {pending && pendingLabel ? pendingLabel : confirmLabel}
            </Button>
          </div>
        </DialogPanel>
      </div>
    </Dialog>
  );
}
