import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import MediaAttachForm from './MediaAttachForm';
import MediaEditForm from './MediaEditForm';
import MediaStatusBadge from './MediaStatusBadge';
import {
  Button,
  ConfirmDialog,
  ErrorState,
  InlineMessage,
  Skeleton,
} from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  formatMediaBytes,
  formatMediaDateTime,
  formatMediaDimensions,
  mediaAssetDisplayName,
  mediaAssetImageAlt,
  mediaCreatorLabel,
  mediaFieldLabel,
  mediaReferenceHref,
  mediaResourceTypeLabel,
} from '../../lib/media';

function MetadataItem({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-[12px] font-medium uppercase tracking-[0.08em] text-ink-muted">
        {label}
      </dt>
      <dd className="mt-1 break-words text-sm text-ink">
        {children === undefined || children === null || children === ''
          ? '—'
          : children}
      </dd>
    </div>
  );
}

function deleteErrorMessage(error) {
  const message =
    error?.message ||
    'We could not delete this media asset. Please try again.';

  if (error?.errorCode === 'MEDIA_ASSET_IN_USE' && !/detach/i.test(message)) {
    return `${message}. Detach every reference before deleting.`;
  }

  return message;
}

export default function MediaDetailPanel({
  assetId,
  canManage,
  onChanged,
  onDeleted,
  onClose,
  onUnauthorized,
}) {
  const [asset, setAsset] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [notice, setNotice] = useState('');
  const [detachTarget, setDetachTarget] = useState(null);
  const [detachPending, setDetachPending] = useState(false);
  const [detachError, setDetachError] = useState('');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePending, setDeletePending] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      try {
        const payload = await adminRequest(
          `/api/admin/media/${encodeURIComponent(assetId)}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!payload?.asset) {
          throw new Error(
            'The API returned an unexpected media asset response.'
          );
        }

        setAsset(payload.asset);
        setStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await onUnauthorized?.();
          return;
        }

        setError(
          requestError?.message ||
            'We could not load this media asset. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [assetId, reloadKey, onUnauthorized]);

  const refreshDetail = useCallback(
    () => setReloadKey((key) => key + 1),
    []
  );

  const handleSaved = (nextAsset) => {
    setNotice('Asset details updated.');
    if (nextAsset) setAsset(nextAsset);
    onChanged?.();
    refreshDetail();
  };

  const handleAttached = () => {
    setNotice('Asset attached.');
    onChanged?.();
    refreshDetail();
  };

  const openDetach = (reference) => {
    setNotice('');
    setDetachError('');
    setDetachTarget(reference);
  };

  const confirmDetach = async () => {
    if (!detachTarget || detachPending) return;

    setDetachPending(true);
    setDetachError('');

    try {
      const payload = await adminRequest(
        `/api/admin/media/${encodeURIComponent(assetId)}/references/${encodeURIComponent(detachTarget.id)}`,
        { method: 'DELETE' }
      );

      setDetachPending(false);
      setDetachTarget(null);
      setNotice('Reference detached.');
      if (payload?.asset) setAsset(payload.asset);
      onChanged?.();
      refreshDetail();
    } catch (requestError) {
      if (requestError?.status === 401) {
        setDetachPending(false);
        await onUnauthorized?.();
        return;
      }

      setDetachPending(false);
      setDetachError(
        requestError?.message ||
          'We could not detach that reference. Please try again.'
      );
    }
  };

  const openDelete = () => {
    setNotice('');
    setDeleteError('');
    setDeleteOpen(true);
  };

  const closeDelete = () => {
    if (deletePending) return;
    setDeleteOpen(false);
    setDeleteError('');
  };

  const confirmDelete = async () => {
    if (deletePending) return;

    setDeletePending(true);
    setDeleteError('');

    try {
      await adminRequest(`/api/admin/media/${encodeURIComponent(assetId)}`, {
        method: 'DELETE',
      });

      setDeletePending(false);
      setDeleteOpen(false);
      setNotice('');
      onDeleted?.(asset);
    } catch (requestError) {
      if (requestError?.status === 401) {
        setDeletePending(false);
        setDeleteOpen(false);
        await onUnauthorized?.();
        return;
      }

      setDeletePending(false);
      setDeleteError(deleteErrorMessage(requestError));
    }
  };

  const references = Array.isArray(asset?.references) ? asset.references : [];
  const isDeleted = asset?.status === 'deleted' || Boolean(asset?.deletedAt);
  const dimensions = formatMediaDimensions(asset?.width, asset?.height);
  const size = formatMediaBytes(asset?.bytes);
  const tags = Array.isArray(asset?.tags) ? asset.tags : [];
  const detailHeadingId = 'media-detail-heading';

  return (
    <section
      className="admin-panel p-5 sm:p-6"
      aria-labelledby={detailHeadingId}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id={detailHeadingId} className="text-lg font-semibold">
            Asset detail
          </h2>
          <p className="mt-1 text-[13px] text-ink-muted">
            Selecting an asset shows its metadata, references and edit
            controls.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={onClose}>
          Close detail
        </Button>
      </div>

      {status === 'loading' ? (
        <div className="mt-5" role="status" aria-live="polite">
          <p className="sr-only">Loading asset detail…</p>
          <Skeleton className="h-4 w-48" />
          <Skeleton className="mt-4 h-44 w-full" />
          <Skeleton className="mt-3 h-4 w-2/3" />
        </div>
      ) : status === 'error' ? (
        <ErrorState
          className="mt-5"
          title="We could not load this media asset."
          description={error}
          onRetry={refreshDetail}
        />
      ) : asset ? (
        <>
          {notice ? (
            <InlineMessage tone="success" className="mt-4">
              {notice}
            </InlineMessage>
          ) : null}

          {asset.status === 'orphaned' ? (
            <InlineMessage tone="info" className="mt-4">
              This asset is orphaned: no record references it yet. Attach it
              to a record, or delete it.
            </InlineMessage>
          ) : null}

          {isDeleted ? (
            <InlineMessage tone="warning" className="mt-4">
              This asset is marked as deleted and can no longer be edited or
              attached.
            </InlineMessage>
          ) : null}

          <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
            <div>
              <div className="overflow-hidden rounded-2xl bg-surface-media">
                {asset.url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={asset.url}
                    alt={mediaAssetImageAlt(asset)}
                    className="max-h-[360px] w-full object-contain"
                  />
                ) : (
                  <div className="flex h-56 items-center justify-center text-sm text-ink-muted">
                    No preview available
                  </div>
                )}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <MediaStatusBadge status={asset.status} />
                <span className="text-[13px] text-ink-muted">
                  {references.length}{' '}
                  {references.length === 1 ? 'reference' : 'references'}
                </span>
              </div>
            </div>

            <dl className="grid gap-4 sm:grid-cols-2">
              <MetadataItem label="Name">
                {mediaAssetDisplayName(asset)}
              </MetadataItem>
              <MetadataItem label="Folder">{asset.folder}</MetadataItem>
              <MetadataItem label="Public id">
                <span className="font-mono text-[12px]">
                  {asset.publicId}
                </span>
              </MetadataItem>
              <MetadataItem label="Format">{asset.format}</MetadataItem>
              <MetadataItem label="Dimensions">{dimensions}</MetadataItem>
              <MetadataItem label="Size">{size}</MetadataItem>
              <MetadataItem label="Uploaded by">
                {mediaCreatorLabel(asset.uploadedBy)}
              </MetadataItem>
              <MetadataItem label="Uploaded">
                {formatMediaDateTime(asset.createdAt)}
              </MetadataItem>
              <MetadataItem label="Updated">
                {formatMediaDateTime(asset.updatedAt)}
              </MetadataItem>
              <MetadataItem label="Orphaned">
                {formatMediaDateTime(asset.orphanedAt)}
              </MetadataItem>
              {asset.deletedAt ? (
                <MetadataItem label="Deleted">
                  {formatMediaDateTime(asset.deletedAt)}
                </MetadataItem>
              ) : null}

              <div className="min-w-0 sm:col-span-2">
                <dt className="text-[12px] font-medium uppercase tracking-[0.08em] text-ink-muted">
                  Alt text
                </dt>
                <dd className="mt-1 break-words text-sm text-ink">
                  {asset.altText || 'No alt text'}
                </dd>
              </div>

              <div className="min-w-0 sm:col-span-2">
                <dt className="text-[12px] font-medium uppercase tracking-[0.08em] text-ink-muted">
                  Tags
                </dt>
                <dd className="mt-1">
                  {tags.length > 0 ? (
                    <span className="flex flex-wrap gap-1.5">
                      {tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-surface-muted px-2 py-1 text-[11px] font-medium text-ink-soft"
                        >
                          {tag}
                        </span>
                      ))}
                    </span>
                  ) : (
                    <span className="text-sm text-ink">No tags</span>
                  )}
                </dd>
              </div>

              <div className="min-w-0 sm:col-span-2">
                <dt className="text-[12px] font-medium uppercase tracking-[0.08em] text-ink-muted">
                  URL
                </dt>
                <dd className="mt-1 break-all text-[13px]">
                  {asset.url ? (
                    <a
                      href={asset.url}
                      target="_blank"
                      rel="noreferrer"
                      className="underline underline-offset-4"
                    >
                      {asset.url}
                    </a>
                  ) : (
                    <span className="text-sm text-ink">—</span>
                  )}
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-8">
            <h3 className="text-base font-semibold">References</h3>

            {references.length === 0 ? (
              <p className="mt-2 text-sm text-ink-muted">
                No record references this asset.
              </p>
            ) : (
              <ul className="mt-3 space-y-3">
                {references.map((reference) => {
                  const href = mediaReferenceHref(reference);
                  const referenceKey =
                    reference.id ||
                    `${reference.resourceType}-${reference.resourceId}-${reference.field}`;

                  return (
                    <li
                      key={referenceKey}
                      className="rounded-2xl border border-line-soft bg-paper p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-ink">
                            {mediaResourceTypeLabel(reference.resourceType)} ·{' '}
                            {mediaFieldLabel(reference.field)}
                          </p>
                          <p className="mt-1 break-all font-mono text-[12px] text-ink-muted">
                            {String(reference.resourceId || '')}
                          </p>
                          <p className="mt-2 text-[13px] text-ink-muted">
                            Created by{' '}
                            <span className="text-ink-soft">
                              {mediaCreatorLabel(reference.createdBy)}
                            </span>{' '}
                            ·{' '}
                            <span className="text-ink-soft">
                              {formatMediaDateTime(reference.createdAt) ||
                                'unknown date'}
                            </span>
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {href ? (
                            <Link
                              href={href}
                              className="text-[13px] font-medium text-ink underline underline-offset-4"
                            >
                              Open record
                            </Link>
                          ) : null}
                          {canManage && !isDeleted ? (
                            <Button
                              variant="danger-subtle"
                              size="sm"
                              onClick={() => openDetach(reference)}
                            >
                              Detach
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {canManage ? (
            isDeleted ? null : (
              <>
                <div className="mt-8 grid gap-6 xl:grid-cols-2">
                  <MediaEditForm
                    asset={asset}
                    onSaved={handleSaved}
                    onUnauthorized={onUnauthorized}
                  />
                  <MediaAttachForm
                    assetId={asset.id}
                    onAttached={handleAttached}
                    onUnauthorized={onUnauthorized}
                  />
                </div>

                <div className="mt-8 rounded-2xl border border-danger-border bg-danger-panel p-5">
                  <h3 className="text-base font-semibold">Delete asset</h3>
                  <p className="mt-1 text-sm leading-[22px] text-ink-soft">
                    Deleting removes the image from the media library.
                    Assets that are still referenced cannot be deleted —
                    detach every reference first.
                  </p>
                  <Button
                    variant="danger"
                    size="sm"
                    className="mt-3"
                    onClick={openDelete}
                  >
                    Delete asset
                  </Button>
                </div>
              </>
            )
          ) : (
            <InlineMessage tone="info" className="mt-6">
              You can view this asset but need media.manage to edit, attach,
              detach or delete it.
            </InlineMessage>
          )}

          <ConfirmDialog
            open={Boolean(detachTarget)}
            onClose={() => {
              if (detachPending) return;
              setDetachTarget(null);
              setDetachError('');
            }}
            title="Detach this reference?"
            description={
              detachTarget
                ? `This removes the reference from the ${mediaResourceTypeLabel(
                    detachTarget.resourceType
                  )} ${mediaFieldLabel(detachTarget.field)} (${detachTarget.resourceId}). The image file stays in the media library and becomes orphaned if no other record uses it.`
                : ''
            }
            confirmLabel="Detach reference"
            pendingLabel="Detaching…"
            tone="danger"
            pending={detachPending}
            error={detachError}
            onConfirm={confirmDetach}
          />

          <ConfirmDialog
            open={deleteOpen}
            onClose={closeDelete}
            title={`Delete “${mediaAssetDisplayName(asset)}”?`}
            description="This permanently removes the image from the media library. Assets still attached to a record cannot be deleted."
            confirmLabel="Delete asset"
            pendingLabel="Deleting…"
            tone="danger"
            pending={deletePending}
            error={deleteError}
            onConfirm={confirmDelete}
          />
        </>
      ) : null}
    </section>
  );
}
