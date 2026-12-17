import Image from 'next/image';
import { PhotoIcon } from '@heroicons/react/24/outline';

const SIZES = {
  sm: { className: 'h-10 w-10', px: 40, icon: 'h-5 w-5' },
  md: { className: 'h-12 w-12', px: 48, icon: 'h-5 w-5' },
  lg: { className: 'h-16 w-16', px: 64, icon: 'h-6 w-6' },
};

export default function ContentThumbnail({
  url,
  size = 'sm',
  className = '',
}) {
  const config = SIZES[size] || SIZES.sm;
  const classes = `shrink-0 rounded-xl ${config.className} ${className}`;

  if (url) {
    return (
      <Image
        src={url}
        alt=""
        width={config.px}
        height={config.px}
        className={`object-cover ${classes}`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`flex items-center justify-center bg-surface-media text-ink-muted ${classes}`}
    >
      <PhotoIcon className={config.icon} />
    </span>
  );
}
