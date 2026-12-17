import Image from 'next/image';
import { userInitials, userPhotoUrl } from '../../lib/users';

const SIZES = {
  sm: { className: 'h-9 w-9 text-xs', px: 36 },
  md: { className: 'h-10 w-10 text-[13px]', px: 40 },
  lg: { className: 'h-12 w-12 text-sm', px: 48 },
  xl: { className: 'h-16 w-16 text-lg', px: 64 },
};

export default function UserAvatar({
  user,
  size = 'md',
  className = '',
}) {
  const photo = userPhotoUrl(user);
  const config = SIZES[size] || SIZES.md;
  const classes = `shrink-0 rounded-full ${config.className} ${className}`;

  if (photo) {
    return (
      <Image
        src={photo}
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
      className={`flex items-center justify-center bg-ink font-semibold text-white ${classes}`}
    >
      {userInitials(user)}
    </span>
  );
}
