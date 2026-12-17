import {
  CheckCircleIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
} from '@heroicons/react/24/outline';

const TONES = {
  success: {
    className: 'bg-accent-soft text-accent-dark',
    iconClassName: '',
    Icon: CheckCircleIcon,
  },
  error: {
    className: 'border border-danger-border bg-danger-panel text-ink-soft',
    iconClassName: 'text-danger',
    Icon: ExclamationTriangleIcon,
  },
  warning: {
    className: 'bg-warning-soft text-warning',
    iconClassName: '',
    Icon: ExclamationTriangleIcon,
  },
  info: {
    className: 'bg-surface-muted text-ink-soft',
    iconClassName: '',
    Icon: InformationCircleIcon,
  },
};

export default function InlineMessage({
  tone = 'info',
  className = '',
  children,
}) {
  const config = TONES[tone] || TONES.info;
  const { Icon } = config;

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-2 rounded-xl px-4 py-3 text-sm leading-[22px] ${config.className} ${className}`}
    >
      <Icon
        className={`mt-0.5 h-4 w-4 shrink-0 ${config.iconClassName}`}
        aria-hidden="true"
      />
      <div>{children}</div>
    </div>
  );
}
