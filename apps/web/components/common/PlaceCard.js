import Image from 'next/image';
import Link from 'next/link';
import SaveButton from './SaveButton';
import { wishlistItemFromHref } from '../../lib/saved';

function formatPrice(value) {
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0
    ? new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 0,
      }).format(amount)
    : null;
}

/**
 * The shared discovery card used across the homepage, listings and related
 * sections. Wander-style: edge-to-edge photo, floating pill badge, and all
 * decision data below the image rather than over it.
 */
export default function PlaceCard({
  href,
  image,
  title,
  badge,
  rating,
  reviews,
  meta,
  summary,
  price,
  priceSuffix = 'per person',
  aspect = 'aspect-[4/5]',
  priority = false,
  className = '',
}) {
  const formattedPrice = formatPrice(price);
  const wishlistItem = wishlistItemFromHref({
    href,
    title,
    subtitle: badge,
    image: image || null,
  });

  return (
    <div className={`group relative ${className}`}>
      <Link
        href={href}
        className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-4"
      >
        <div className={`relative overflow-hidden rounded-2xl bg-[#efede6] ${aspect}`}>
          <Image
            src={image || '/images/hero.svg'}
            alt={title}
            fill
            priority={priority}
            sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 30vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />
          <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-4">
            {badge ? <span className="badge-glass">{badge}</span> : <span />}
            {!wishlistItem ? (
              <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/30 bg-black/10 text-white backdrop-blur-md transition group-hover:bg-white group-hover:text-ink">
                <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
                  <path
                    d="M7 17 17 7M9 7h8v8"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            ) : null}
          </div>
        </div>

        <div className="mt-3.5 space-y-1.5">
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-[0.9375rem] font-medium leading-6 tracking-[-0.01em] text-ink">
              {title}
            </h3>
            {rating ? (
              <span className="flex shrink-0 items-center gap-1 pt-0.5 text-[0.8125rem] font-medium text-ink">
                <svg viewBox="0 0 20 20" className="h-3 w-3" fill="currentColor" aria-hidden="true">
                  <path d="M10 1.6l2.47 5.01 5.53.8-4 3.9.94 5.5L10 14.2l-4.94 2.6.94-5.5-4-3.9 5.53-.8L10 1.6z" />
                </svg>
                {Number(rating).toFixed(1)}
                {reviews ? (
                  <span className="font-normal text-ink-muted">({reviews})</span>
                ) : null}
              </span>
            ) : null}
          </div>

          {meta ? (
            <p className="text-[0.8125rem] leading-5 text-ink-muted">{meta}</p>
          ) : null}
          {summary ? (
            <p className="line-clamp-2 text-[0.8125rem] leading-5 text-ink-muted">{summary}</p>
          ) : null}

          {formattedPrice ? (
            <p className="pt-1 text-[0.8125rem] text-ink">
              <span className="font-semibold">{formattedPrice}</span>{' '}
              <span className="text-ink-muted">{priceSuffix}</span>
            </p>
          ) : null}
        </div>
      </Link>

      {wishlistItem ? <SaveButton item={wishlistItem} variant="icon" /> : null}
    </div>
  );
}
