import {
  CheckCircleIcon,
  ExclamationCircleIcon,
} from '@heroicons/react/24/outline';

export default function FormMessage({ error, success }) {
  if (!error && !success) return null;

  const isError = Boolean(error);
  const Icon = isError ? ExclamationCircleIcon : CheckCircleIcon;

  return (
    <div
      role={isError ? 'alert' : 'status'}
      aria-live="polite"
      className={`mt-5 flex items-start gap-2.5 rounded-xl px-3.5 py-3 text-sm ${
        isError
          ? 'bg-red-50 text-red-700'
          : 'bg-accent-soft text-accent-dark'
      }`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{error || success}</span>
    </div>
  );
}
