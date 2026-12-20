import MediaStatusBadge from './MediaStatusBadge';
import {
  formatMediaBytes,
  formatMediaDimensions,
  mediaAssetDisplayName,
  mediaAssetImageAlt,
} from '../../lib/media';

export default function MediaAssetCard({
  asset,
  selected = false,
  onSelect,
}) {
  const dimensions = formatMediaDimensions(asset.width, asset.height);
  const size = formatMediaBytes(asset.bytes);
  const referenceCount = Number(asset.referenceCount) || 0;

  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect?.(asset.id)}
        aria-pressed={selected}
        className={`flex h-full w-full flex-col rounded-2xl border bg-paper p-3 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
          selected
            ? 'border-ink shadow-soft'
            : 'border-line-soft hover:border-line-strong'
        }`}
      >
        <span className="block aspect-[4/3] w-full overflow-hidden rounded-xl bg-surface-media">
          {asset.url ? (
            // The API hosts media on its CDN; a plain image keeps that simple.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={asset.url}
              alt={mediaAssetImageAlt(asset)}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-[13px] text-ink-muted">
              No preview
            </span>
          )}
        </span>

        <span className="mt-3 flex w-full items-start justify-between gap-2">
          <span className="min-w-0 break-words text-sm font-medium text-ink">
            {mediaAssetDisplayName(asset)}
          </span>
          <MediaStatusBadge status={asset.status} />
        </span>

        <span className="mt-1 block text-[13px] leading-[18px] text-ink-muted">
          {asset.altText || 'No alt text'}
        </span>

        {Array.isArray(asset.tags) && asset.tags.length > 0 ? (
          <span className="mt-2 flex flex-wrap gap-1.5">
            {asset.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-surface-muted px-2 py-1 text-[11px] font-medium text-ink-soft"
              >
                {tag}
              </span>
            ))}
          </span>
        ) : null}

        <span className="mt-3 flex w-full flex-wrap items-center gap-x-3 gap-y-1 text-[12px] leading-[16px] text-ink-muted">
          {dimensions ? <span>{dimensions}</span> : null}
          {size ? <span>{size}</span> : null}
          <span>
            {referenceCount}{' '}
            {referenceCount === 1 ? 'reference' : 'references'}
          </span>
        </span>
      </button>
    </li>
  );
}
