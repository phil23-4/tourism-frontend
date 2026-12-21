import { useEffect, useId, useState } from 'react';
import { useRouter } from 'next/router';
import {
  Dialog,
  DialogBackdrop,
  DialogPanel,
  DialogTitle,
} from '@headlessui/react';
import { XMarkIcon } from '@heroicons/react/24/outline';
import MediaAssetCard from '../media/MediaAssetCard';
import {
  Button,
  EmptyState,
  ErrorState,
  Pagination,
} from '../ui';
import { adminRequest } from '../../lib/admin-client';
import { contentAssetId } from '../../lib/content-media';
import { mediaAssetDisplayName } from '../../lib/media';
import ContentThumbnail from './ContentThumbnail';

const PICKER_PAGE_SIZE = 12;

function assetName(asset) {
  return mediaAssetDisplayName(asset) || 'Media asset';
}

export default function ContentLibraryPicker({
  id,
  multiple = false,
  max = 1,
  selected = [],
  onChange,
  label = 'Choose from media library',
  hint = '',
  disabled = false,
}) {
  const router = useRouter();
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState([]);
  const [searchDraft, setSearchDraft] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [assets, setAssets] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!open) return undefined;

    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      const params = new URLSearchParams({
        page: String(page),
        limit: String(PICKER_PAGE_SIZE),
      });
      if (searchTerm) params.set('search', searchTerm);

      try {
        const payload = await adminRequest(
          `/api/admin/media?${params.toString()}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!Array.isArray(payload?.assets)) {
          throw new Error('The API returned an unexpected media list response.');
        }

        const nextTotalPages = Math.max(0, Number(payload?.totalPages) || 0);
        if (page > Math.max(1, nextTotalPages)) {
          setPage(Math.max(1, nextTotalPages));
          return;
        }

        setAssets(payload.assets);
        setTotalPages(nextTotalPages);
        setStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setError(
          requestError?.message ||
            'We could not load the media library. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [open, page, reloadKey, router, searchTerm]);

  const openPicker = () => {
    if (disabled) return;
    setPending(Array.isArray(selected) ? selected : []);
    setSearchDraft('');
    setSearchTerm('');
    setPage(1);
    setReloadKey((key) => key + 1);
    setOpen(true);
  };

  const closePicker = () => {
    setOpen(false);
  };

  const removeSelected = (asset) => {
    const idToRemove = contentAssetId(asset);
    onChange?.(
      (Array.isArray(selected) ? selected : []).filter(
        (entry) => contentAssetId(entry) !== idToRemove
      )
    );
  };

  const toggleAsset = (assetId) => {
    setPending((current) => {
      const existing = current.some(
        (asset) => contentAssetId(asset) === assetId
      );

      if (existing) {
        return current.filter((asset) => contentAssetId(asset) !== assetId);
      }

      const asset = assets.find((entry) => contentAssetId(entry) === assetId);
      if (!asset) return current;
      if (!multiple) return [asset];
      if (current.length >= max) return current;
      return [...current, asset];
    });
  };

  const applySelection = () => {
    onChange?.(pending);
    setOpen(false);
  };

  const handleSearch = (event) => {
    event.preventDefault();
    setPage(1);
    setSearchTerm(searchDraft.trim());
    setReloadKey((key) => key + 1);
  };

  const clearSearch = () => {
    setSearchDraft('');
    setPage(1);
    setSearchTerm('');
    setReloadKey((key) => key + 1);
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={openPicker}
          disabled={disabled}
          aria-haspopup="dialog"
          aria-expanded={open}
          data-content-library-picker={id}
        >
          {label}
        </Button>
        {selected.length ? (
          <span className="text-[13px] leading-[18px] text-ink-muted">
            {selected.length} selected from the library
          </span>
        ) : null}
      </div>
      {hint ? (
        <p className="mt-2 text-[13px] leading-[18px] text-ink-muted">{hint}</p>
      ) : null}

      {selected.length > 0 ? (
        <ul className="mt-3 flex flex-wrap gap-3" aria-label="Selected library assets">
          {selected.map((asset) => (
            <li
              key={contentAssetId(asset)}
              className="relative flex w-28 flex-col gap-1 rounded-xl border border-line-soft bg-surface-raised p-2"
            >
              <ContentThumbnail
                url={asset.url}
                size="md"
                className="!h-16 !w-full"
              />
              <span className="line-clamp-2 text-[11px] leading-[15px] text-ink-soft">
                {assetName(asset)}
              </span>
              <button
                type="button"
                onClick={() => removeSelected(asset)}
                className="absolute right-1 top-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-paper/90 text-ink-muted shadow hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/20"
                aria-label={`Remove ${assetName(asset)} from the library selection`}
              >
                <XMarkIcon className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <Dialog
        open={open}
        onClose={closePicker}
        className="relative z-[120]"
        aria-labelledby={titleId}
      >
        <DialogBackdrop
          transition
          className="fixed inset-0 bg-black/40 backdrop-blur-sm transition-opacity duration-200 data-[closed]:opacity-0"
        />

        <div className="fixed inset-0 flex items-start justify-center overflow-y-auto p-4 sm:p-6">
          <DialogPanel
            transition
            className="my-4 max-h-[calc(100vh-2rem)] w-full max-w-5xl overflow-y-auto rounded-3xl border border-line-soft bg-paper p-5 shadow-soft transition duration-200 data-[closed]:translate-y-3 data-[closed]:opacity-0 sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <DialogTitle
                  id={titleId}
                  className="text-xl font-semibold text-ink"
                >
                  Choose from media library
                </DialogTitle>
                <p className="mt-1 text-sm leading-[22px] text-ink-soft">
                  {multiple
                    ? `Select up to ${max} existing library ${
                        max === 1 ? 'image' : 'images'
                      }.`
                    : 'Select one existing library image.'}{' '}
                  Library images are attached after the record is saved.
                </p>
              </div>
              <button
                type="button"
                onClick={closePicker}
                aria-label="Close media library picker"
                className="-mr-1 -mt-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/20"
              >
                <XMarkIcon className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSearch} className="mt-4 flex flex-wrap items-end gap-2">
              <label htmlFor={`${id}-search`} className="sr-only">
                Search the media library
              </label>
              <input
                id={`${id}-search`}
                type="search"
                value={searchDraft}
                onChange={(event) => setSearchDraft(event.target.value)}
                placeholder="Search by filename, alt text or public ID"
                className="admin-field min-w-[220px] flex-1"
              />
              <Button type="submit" size="sm">
                Search
              </Button>
              {searchTerm ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={clearSearch}
                >
                  Clear search
                </Button>
              ) : null}
            </form>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[13px] leading-[18px] text-ink-muted">
                {pending.length} of {max} selected
                {searchTerm ? ` · search “${searchTerm}”` : ''}
              </p>
              {pending.length ? (
                <button
                  type="button"
                  onClick={() => setPending([])}
                  className="text-[13px] font-medium text-ink underline underline-offset-4"
                >
                  Clear selection
                </button>
              ) : null}
            </div>

            {status === 'loading' ? (
              <p
                role="status"
                aria-live="polite"
                className="mt-5 text-sm text-ink-muted"
              >
                Loading media library…
              </p>
            ) : null}

            {status === 'error' ? (
              <ErrorState
                className="mt-4"
                title="We could not load the media library."
                description={error}
                onRetry={() => setReloadKey((key) => key + 1)}
              />
            ) : null}

            {status === 'ready' && assets.length === 0 ? (
              <EmptyState
                variant="inline"
                className="mt-4"
                title="No media assets match this search."
                description="Try a different search term, or upload a new image from the Media library."
              />
            ) : null}

            {status === 'ready' && assets.length > 0 ? (
              <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {assets.map((asset) => {
                  const id = contentAssetId(asset);
                  const isSelected = pending.some(
                    (entry) => contentAssetId(entry) === id
                  );

                  return (
                    <MediaAssetCard
                      key={id}
                      asset={asset}
                      selected={isSelected}
                      onSelect={toggleAsset}
                    />
                  );
                })}
              </ul>
            ) : null}

            {status === 'ready' && totalPages > 1 ? (
              <Pagination
                className="mt-4"
                currentPage={page}
                totalPages={totalPages}
                onPageChange={setPage}
              />
            ) : null}

            <div className="mt-5 flex flex-wrap items-center justify-end gap-3 border-t border-line-soft pt-4">
              <Button type="button" variant="secondary" onClick={closePicker}>
                Cancel
              </Button>
              <Button type="button" onClick={applySelection}>
                Use selected
              </Button>
            </div>
          </DialogPanel>
        </div>
      </Dialog>
    </div>
  );
}
