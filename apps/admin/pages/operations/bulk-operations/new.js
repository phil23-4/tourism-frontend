import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import AdminShell from '../../../components/AdminShell';
import BulkOperationSchemaFields from '../../../components/operations/BulkOperationSchemaFields';
import {
  Button,
  EmptyState,
  ErrorState,
  FormField,
  InlineMessage,
  Skeleton,
} from '../../../components/ui';
import { adminRequest } from '../../../lib/admin-client';
import { requireAdminPage } from '../../../lib/admin-page';
import { hasPermission } from '../../../lib/permissions';
import {
  approvalRequirementLabel,
  bulkOperationActionLabel,
  initialSchemaValue,
  schemaHasFields,
  serializeSchemaValue,
  validateBulkOperationCreateInput,
  validateSchemaValue,
} from '../../../lib/bulk-operations';
import { resourceTypeLabel } from '../../../lib/recovery';

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

function smallText(value) {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : '—';
}

export default function NewBulkOperationPage({ admin }) {
  const router = useRouter();
  const canCreate = hasPermission(admin, 'operations.create');
  const [actions, setActions] = useState([]);
  const [loadStatus, setLoadStatus] = useState('loading');
  const [loadError, setLoadError] = useState('');
  const [loadKey, setLoadKey] = useState(0);
  const [selectedKey, setSelectedKey] = useState('');
  const [selection, setSelection] = useState({});
  const [options, setOptions] = useState({});
  const [reason, setReason] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [banner, setBanner] = useState('');
  const [busy, setBusy] = useState('');
  const [preview, setPreview] = useState(null);

  const selectedAction = useMemo(
    () => actions.find((action) => action.key === selectedKey) || null,
    [actions, selectedKey]
  );

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setLoadStatus('loading');
      setLoadError('');

      try {
        const payload = await adminRequest(
          '/api/admin/bulk-operations/actions',
          { signal: controller.signal }
        );

        if (!active) return;

        if (!Array.isArray(payload?.actions)) {
          throw new Error(
            'The API returned an unexpected bulk action catalogue response.'
          );
        }

        setActions(payload.actions);
        setLoadStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setLoadError(
          requestError?.message ||
            'We could not load the bulk action catalogue. Please try again.'
        );
        setLoadStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [loadKey, router]);

  const resetActionState = (action) => {
    setSelection(
      action ? initialSchemaValue(action.selectionSchema) : {}
    );
    setOptions(
      action ? initialSchemaValue(action.optionsSchema) : {}
    );
    setFieldErrors({});
    setBanner('');
    setPreview(null);
  };

  const selectAction = (nextKey) => {
    setSelectedKey(nextKey);
    resetActionState(actions.find((action) => action.key === nextKey) || null);
  };

  const updateSelection = (next) => {
    setSelection(next);
    setPreview(null);
    setBanner('');
  };

  const updateOptions = (next) => {
    setOptions(next);
    setPreview(null);
    setBanner('');
  };

  const run = async (isDryRun) => {
    if (busy || !selectedAction) return;

    const selectionSchema = selectedAction.selectionSchema;
    const optionsSchema = selectedAction.optionsSchema;
    const schemaErrors = {
      ...validateSchemaValue(selectionSchema, selection, 'selection'),
      ...validateSchemaValue(optionsSchema, options, 'options'),
    };
    const baseValidation = validateBulkOperationCreateInput({
      action: selectedAction.key,
      selection: selection,
      options: options,
      reason,
      dryRun: isDryRun,
    });
    const nextErrors = { ...baseValidation.errors, ...schemaErrors };

    if (Object.keys(nextErrors).length) {
      setFieldErrors(nextErrors);
      setPreview(null);
      setBanner('Check the highlighted fields and try again.');
      return;
    }

    setFieldErrors({});
    setBanner('');
    setBusy(isDryRun ? 'preview' : 'create');

    try {
      const payload = await adminRequest('/api/admin/bulk-operations', {
        method: 'POST',
        body: {
          ...baseValidation.value,
          selection: serializeSchemaValue(selectionSchema, selection),
          options: serializeSchemaValue(optionsSchema, options),
        },
      });

      if (isDryRun) {
        if (!payload?.preview) {
          throw new Error(
            'The API returned an unexpected dry-run preview response.'
          );
        }
        setPreview(payload.preview);
      } else {
        if (!payload?.operation?.id) {
          throw new Error(
            'The API returned an unexpected bulk operation response.'
          );
        }
        await router.push(
          `/operations/bulk-operations/${encodeURIComponent(
            payload.operation.id
          )}?created=1`
        );
      }
    } catch (requestError) {
      if (requestError?.status === 401) {
        await router.replace('/signin');
        return;
      }

      setBanner(
        requestError?.message ||
          'We could not start that bulk operation. Please try again.'
      );
    } finally {
      setBusy('');
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    run(false);
  };

  const totalForApproval = selectedAction
    ? selectedAction.requiresApproval === true
      ? selectedAction.requiredApprovals
      : null
    : null;

  return (
    <AdminShell
      admin={admin}
      title="New bulk operation"
      description="Choose a registered bulk action, fill its schema-driven selection and preview or submit it."
    >
      <Link
        href="/operations/bulk-operations"
        className="inline-flex items-center gap-2 text-sm font-medium text-ink underline underline-offset-4"
      >
        <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
        Back to bulk operations
      </Link>

      {!canCreate ? (
        <InlineMessage tone="info" className="mt-4">
          Your role can inspect the bulk action catalogue but cannot start
          operations. The{' '}
          <code className="font-mono text-[12px]">operations.create</code>{' '}
          permission is required.
        </InlineMessage>
      ) : null}

      {loadStatus === 'loading' ? (
        <div role="status" aria-live="polite" className="mt-6 space-y-4">
          <p className="sr-only">Loading bulk action catalogue…</p>
          <div className="admin-panel p-5 sm:p-6">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="mt-4 h-5 w-64 max-w-full" />
            <Skeleton className="mt-4 h-11 w-full max-w-lg" />
            <Skeleton className="mt-5 h-4 w-60 max-w-full" />
          </div>
        </div>
      ) : null}

      {loadStatus === 'error' ? (
        <div className="mt-6">
          <ErrorState
            title="We could not load the bulk action catalogue."
            description={loadError}
            onRetry={() => setLoadKey((key) => key + 1)}
          />
        </div>
      ) : null}

      {loadStatus === 'ready' && actions.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No bulk actions are available."
            description="The API returned no registered actions for your permissions."
          />
        </div>
      ) : null}

      {loadStatus === 'ready' && actions.length > 0 ? (
        <div className="mt-6 space-y-6">
          <section className="admin-panel p-5 sm:p-6" aria-label="Choose a bulk action">
            <FormField
              id="bulk-operation-action"
              label="Bulk action"
              error={fieldErrors.action}
              hint={`${actions.length} registered ${actions.length === 1 ? 'action is' : 'actions are'} available for your permissions.`}
            >
              {({ id, describedBy, invalid }) => (
                <select
                  id={id}
                  value={selectedKey}
                  onChange={(event) => selectAction(event.target.value)}
                  className="admin-field max-w-xl"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                  disabled={Boolean(busy)}
                >
                  <option value="">Choose an action…</option>
                  {actions.map((action) => (
                    <option key={action.key} value={action.key}>
                      {action.label} ({action.key})
                    </option>
                  ))}
                </select>
              )}
            </FormField>

            {selectedAction ? (
              <div className="mt-5 rounded-2xl border border-line-soft bg-surface-raised p-4 sm:p-5">
                <h2 className="text-base font-semibold text-ink">
                  {selectedAction.label}
                </h2>
                <p className="mt-1 break-all font-mono text-[11px] leading-[16px] text-ink-muted">
                  {selectedAction.key}
                </p>
                {selectedAction.description ? (
                  <p className="mt-2 text-sm leading-[22px] text-ink-soft">
                    {selectedAction.description}
                  </p>
                ) : null}

                <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
                      Resource type
                    </dt>
                    <dd className="mt-1.5 text-sm leading-[22px] text-ink">
                      {resourceTypeLabel(selectedAction.resourceType)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
                      Approval
                    </dt>
                    <dd className="mt-1.5 text-sm leading-[22px] text-ink">
                      {approvalRequirementLabel(
                        selectedAction.requiresApproval
                      )}
                      {totalForApproval
                        ? ` (${totalForApproval} required)`
                        : ''}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
                      Max items
                    </dt>
                    <dd className="mt-1.5 text-sm leading-[22px] text-ink tabular-nums">
                      {smallText(selectedAction.maxItems)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
                      Preview
                    </dt>
                    <dd className="mt-1.5 text-sm leading-[22px] text-ink">
                      {selectedAction.supportsDryRun
                        ? 'Dry run supported'
                        : 'Preview not supported'}
                    </dd>
                  </div>
                </dl>

                {selectedAction.permissions.length ? (
                  <p className="mt-4 text-[13px] leading-[18px] text-ink-muted">
                    Action permissions:{' '}
                    {selectedAction.permissions.join(', ')}
                  </p>
                ) : null}
              </div>
            ) : null}
          </section>

          {selectedAction ? (
            <form onSubmit={handleSubmit} noValidate className="space-y-6">
              <section className="admin-panel p-5 sm:p-6" aria-label="Bulk action selection">
                <h2 className="text-lg font-semibold text-ink">Selection</h2>
                <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
                  Fields are generated from the action&apos;s selection schema.
                  The API resolves these targets when you preview or start the
                  operation.
                </p>
                <div className="mt-4 space-y-4">
                  {schemaHasFields(selectedAction.selectionSchema) ? (
                    <BulkOperationSchemaFields
                      schema={selectedAction.selectionSchema}
                      value={selection}
                      onChange={updateSelection}
                      errors={fieldErrors}
                      pathPrefix="selection"
                      disabled={Boolean(busy)}
                    />
                  ) : (
                    <p className="text-sm leading-[22px] text-ink-muted">
                      This action takes no selection fields.
                    </p>
                  )}
                </div>
              </section>

              <section className="admin-panel p-5 sm:p-6" aria-label="Bulk action options">
                <h2 className="text-lg font-semibold text-ink">Options</h2>
                <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
                  Optional behaviour described by the action&apos;s options
                  schema.
                </p>
                <div className="mt-4 space-y-4">
                  {schemaHasFields(selectedAction.optionsSchema) ? (
                    <BulkOperationSchemaFields
                      schema={selectedAction.optionsSchema}
                      value={options}
                      onChange={updateOptions}
                      errors={fieldErrors}
                      pathPrefix="options"
                      disabled={Boolean(busy)}
                    />
                  ) : (
                    <p className="text-sm leading-[22px] text-ink-muted">
                      This action has no predefined options.
                    </p>
                  )}
                </div>
              </section>

              <section className="admin-panel p-5 sm:p-6" aria-label="Reason and submission">
                <div>
                  <FormField
                    id="bulk-operation-reason"
                    label="Reason"
                    optional
                    error={fieldErrors.reason}
                    hint="Optional context for the approver and audit trail (up to 1000 characters)."
                  >
                    {({ id, describedBy, invalid }) => (
                      <textarea
                        id={id}
                        rows={3}
                        maxLength={1000}
                        value={reason}
                        onChange={(event) => {
                          setReason(event.target.value);
                          setFieldErrors((current) => ({
                            ...current,
                            reason: undefined,
                          }));
                          setPreview(null);
                          setBanner('');
                        }}
                        disabled={Boolean(busy)}
                        className="admin-field h-auto min-h-[112px] resize-y py-3"
                        aria-invalid={invalid || undefined}
                        aria-describedby={describedBy}
                      />
                    )}
                  </FormField>
                </div>

                {banner ? (
                  <InlineMessage tone="error" className="mt-4">
                    {banner}
                  </InlineMessage>
                ) : null}

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  {selectedAction.supportsDryRun ? (
                    <Button
                      type="button"
                      variant="secondary"
                      loading={busy === 'preview'}
                      disabled={Boolean(busy)}
                      onClick={() => run(true)}
                    >
                      Preview targets
                    </Button>
                  ) : null}
                  <Button
                    type="submit"
                    loading={busy === 'create'}
                    disabled={Boolean(busy) || !selectedAction}
                  >
                    {selectedAction.requiresApproval === true
                      ? 'Submit for approval'
                      : 'Start operation'}
                  </Button>
                </div>
              </section>

              {preview ? (
                <section
                  className="admin-panel p-5 sm:p-6"
                  aria-labelledby="bulk-preview-heading"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2
                        id="bulk-preview-heading"
                        className="text-lg font-semibold text-ink"
                      >
                        Dry-run preview
                      </h2>
                      <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
                        Nothing has been queued yet. Review the resolved targets
                        and adjust the selection before starting the operation.
                      </p>
                    </div>
                    <InlineMessage tone="info">
                      {preview.itemCount}{' '}
                      {preview.itemCount === 1 ? 'item' : 'items'} would be
                      targeted.
                    </InlineMessage>
                  </div>

                  <dl className="mt-4 grid gap-4 sm:grid-cols-3">
                    <div>
                      <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
                        Action
                      </dt>
                      <dd className="mt-1.5 text-sm leading-[22px] text-ink">
                        {bulkOperationActionLabel(preview.action)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
                        Resource type
                      </dt>
                      <dd className="mt-1.5 text-sm leading-[22px] text-ink">
                        {resourceTypeLabel(preview.resourceType)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
                        Approval
                      </dt>
                      <dd className="mt-1.5 text-sm leading-[22px] text-ink">
                        {preview.requiresApproval
                          ? `Required (${selectedAction.requiredApprovals} ${
                              selectedAction.requiredApprovals === 1
                                ? 'approval'
                                : 'approvals'
                            })`
                          : 'No approval required'}
                      </dd>
                    </div>
                  </dl>

                  {Array.isArray(preview.items) && preview.items.length ? (
                    <div className="mt-4">
                      <h3 className="text-sm font-semibold text-ink">
                        Resolved targets
                      </h3>
                      <ul className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {preview.items.slice(0, 100).map((item, index) => (
                          <li
                            key={`${item.resourceType}-${item.resourceId}-${index}`}
                            className="rounded-xl border border-line-soft bg-surface-raised px-3 py-2"
                          >
                            <span className="block text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
                              {resourceTypeLabel(item.resourceType)}
                            </span>
                            <span className="mt-1 block break-all font-mono text-[12px] leading-[18px] text-ink">
                              {item.resourceId}
                            </span>
                          </li>
                        ))}
                      </ul>
                      {preview.items.length > 100 ? (
                        <p className="mt-2 text-[13px] leading-[18px] text-ink-muted">
                          Showing the first 100 of {preview.items.length}{' '}
                          resolved targets.
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </section>
              ) : null}
            </form>
          ) : null}
        </div>
      ) : null}
    </AdminShell>
  );
}
