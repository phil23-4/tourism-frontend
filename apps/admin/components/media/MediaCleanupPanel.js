import { useState } from 'react';
import { Button, ConfirmDialog, InlineMessage } from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  formatMediaBytes,
  formatMediaDateTime,
  formatMediaDimensions,
  mediaAssetDisplayName,
} from '../../lib/media';

function Stat({ label, value }) {
  return (
    <div className="rounded-xl bg-surface-muted px-4 py-3">
      <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-ink-muted">
        {label}
      </p>
      <p className="mt-1 text-lg font-semibold tabular-nums text-ink">
        {value}
      </p>
    </div>
  );
}

export default function MediaCleanupPanel({ onChanged, onUnauthorized }) {
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [previewing, setPreviewing] = useState(false);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmError, setConfirmError] = useState('');

  const requestCleanup = async (dryRun) => {
    const payload = await adminRequest('/api/admin/media/cleanup', {
      method: 'POST',
      body: { dryRun },
    });

    if (!payload?.cleanup) {
      throw new Error('The API returned an unexpected media cleanup response.');
    }

    return payload.cleanup;
  };

  const runPreview = async () => {
    if (previewing || running) return;

    setPreviewing(true);
    setError('');

    try {
      const cleanup = await requestCleanup(true);
      setPreview(cleanup);
      setResult(null);
    } catch (requestError) {
      if (requestError?.status === 401) {
        await onUnauthorized?.();
        return;
      }

      setError(
        requestError?.message ||
          'We could not preview orphaned media. Please try again.'
      );
    } finally {
      setPreviewing(false);
    }
  };

  const openConfirm = () => {
    setConfirmError('');
    setConfirmOpen(true);
  };

  const closeConfirm = () => {
    if (running) return;
    setConfirmOpen(false);
    setConfirmError('');
  };

  const confirmCleanup = async () => {
    if (running) return;

    setRunning(true);
    setConfirmError('');

    try {
      const cleanup = await requestCleanup(false);
      setResult(cleanup);
      setPreview(null);
      setConfirmOpen(false);
      onChanged?.();
    } catch (requestError) {
      if (requestError?.status === 401) {
        setConfirmOpen(false);
        await onUnauthorized?.();
        return;
      }

      setConfirmError(
        requestError?.message ||
          'We could not clean up orphaned media. Please try again.'
      );
    } finally {
      setRunning(false);
    }
  };

  const shown = result || preview;
  const candidates = Array.isArray(shown?.candidates) ? shown.candidates : [];
  const failures = Array.isArray(shown?.failures) ? shown.failures : [];
  const previewCount = preview?.candidates?.length || 0;

  return (
    <section
      className="admin-panel p-5 sm:p-6"
      aria-labelledby="media-cleanup-heading"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="media-cleanup-heading" className="text-lg font-semibold">
            Orphan cleanup
          </h2>
          <p className="mt-1 max-w-2xl text-[13px] leading-[18px] text-ink-muted">
            Preview unreferenced assets older than the grace period before
            permanently deleting them. Cleanup needs the media.cleanup
            permission.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            loading={previewing}
            disabled={running}
            onClick={runPreview}
          >
            Preview orphans
          </Button>
          <Button
            variant="danger"
            size="sm"
            disabled={
              !preview || previewCount === 0 || previewing || running
            }
            onClick={openConfirm}
          >
            Delete orphans
          </Button>
        </div>
      </div>

      {error ? (
        <InlineMessage tone="error" className="mt-4">
          {error}
        </InlineMessage>
      ) : null}

      {shown ? (
        <div className="mt-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Scanned" value={shown.scanned} />
            <Stat label="Grace period" value={`${shown.graceHours} hours`} />
            <Stat label="Candidates" value={candidates.length} />
          </div>

          {result && !result.dryRun ? (
            <InlineMessage
              tone={result.deletedCount > 0 ? 'success' : 'info'}
            >
              Cleanup finished: {result.deletedCount}{' '}
              {result.deletedCount === 1 ? 'asset' : 'assets'} deleted.
              {failures.length > 0
                ? ` ${failures.length} ${
                    failures.length === 1 ? 'failure' : 'failures'
                  }.`
                : ''}
            </InlineMessage>
          ) : null}

          {candidates.length === 0 ? (
            <p className="text-sm text-ink-muted">
              No orphaned assets are older than the grace period.
            </p>
          ) : (
            <div>
              <h3 className="text-sm font-semibold">Candidates</h3>
              <ul className="mt-2 space-y-2">
                {candidates.map((candidate) => {
                  const dimensions = formatMediaDimensions(
                    candidate.width,
                    candidate.height
                  );
                  const size = formatMediaBytes(candidate.bytes);

                  return (
                    <li
                      key={candidate.id || candidate.publicId}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line-soft bg-paper px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="break-words text-sm font-medium text-ink">
                          {mediaAssetDisplayName(candidate)}
                        </p>
                        <p className="mt-1 break-all font-mono text-[12px] text-ink-muted">
                          {candidate.publicId}
                        </p>
                        <p className="mt-1 text-[13px] text-ink-muted">
                          Orphaned{' '}
                          {formatMediaDateTime(candidate.orphanedAt) ||
                            'unknown'}
                        </p>
                      </div>
                      <span className="text-[13px] text-ink-muted">
                        {[dimensions, size].filter(Boolean).join(' · ') || '—'}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {failures.length > 0 ? (
            <div>
              <h3 className="text-sm font-semibold text-danger">Failures</h3>
              <ul className="mt-2 space-y-1 text-[13px]">
                {failures.map((failure, index) => (
                  <li
                    key={`${failure.assetId || 'failure'}-${index}`}
                    className="break-words text-ink-soft"
                  >
                    <span className="font-mono text-[12px]">
                      {failure.publicId || failure.assetId}
                    </span>{' '}
                    — {failure.error || 'Unknown error'}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}

      <ConfirmDialog
        open={confirmOpen}
        onClose={closeConfirm}
        title={`Delete ${previewCount} orphaned ${
          previewCount === 1 ? 'asset' : 'assets'
        }?`}
        description={
          preview
            ? `Assets that have been unreferenced for more than ${preview.graceHours} hours will be permanently removed. This cannot be undone.`
            : 'Orphaned assets will be permanently removed. This cannot be undone.'
        }
        confirmLabel="Delete orphans"
        pendingLabel="Cleaning up…"
        tone="danger"
        pending={running}
        error={confirmError}
        onConfirm={confirmCleanup}
      />
    </section>
  );
}
