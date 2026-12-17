import { useEffect, useState } from 'react';
import Image from 'next/image';

const OPTIMIZED_IMAGE_HOSTS = [
  'res.cloudinary.com',
  'images.unsplash.com',
  'ui-avatars.com',
];

function canUseImage(url) {
  if (!url) return false;
  if (url.startsWith('/')) return true;

  try {
    return OPTIMIZED_IMAGE_HOSTS.includes(new URL(url).hostname);
  } catch (error) {
    return false;
  }
}

function initialsFor(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) return 'V';

  return parts
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase();
}

const SIZES = {
  sm: 'h-9 w-9 text-xs',
  md: 'h-12 w-12 text-sm',
  lg: 'h-16 w-16 text-lg',
};

export default function ProfileAvatar({ name, photoUrl, size = 'md' }) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setFailed(false);
    setLoaded(false);
  }, [photoUrl]);

  const showImage = !failed && canUseImage(photoUrl);

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-ink font-semibold text-white ${SIZES[size] || SIZES.md}`}
      aria-hidden="true"
    >
      <span className="font-semibold uppercase">{initialsFor(name)}</span>

      {showImage ? (
        <Image
          src={photoUrl}
          alt=""
          fill
          loading="eager"
          sizes="96px"
          className={`object-cover transition-opacity duration-200 ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
        />
      ) : null}
    </span>
  );
}
