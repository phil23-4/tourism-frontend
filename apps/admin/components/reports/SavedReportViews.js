import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  FormField,
  InlineMessage,
  Skeleton,
} from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  buildReportViewListQuery,
  formatReportDateTime,
  reportErrorMessage,
  reportParametersFromControls,
  summarizeReportParameters,
  validateReportParameters,
  validateReportViewName,
} from '../../lib/reports';

function viewMessage(error, fallback) {
  return reportErrorMessage(error?.errorCode, error?.message || fallback);
}

export default function SavedReportViews({
  report,
  controls,
  onRunReport,
}) {
  const router = useRouter();
  const [views, setViews] = useState([]);
  const [status, setStatus] = useState('loading');
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');

  const [name, setName] = useState('');
  const [makeDefault, setMakeDefault] = useState(false);
  const [saveCurrent, setSaveCurrent] = useState(true);
  const [createError, setCreateError] = useState('');
  const [creating, setCreating] = useState(false);

  const [pending, setPending] = useState(null);
  const [runPendingId, setRunPendingId] = useState(null);

  const [editingId, setEditingId] = useState(null);
  const [renameValue, setRenameValue] = useState('');
  const [renameError, setRenameError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletePending, setDeletePending] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setLoadError('');

      try {
        const query = buildReportViewListQuery(report.key);
        const payload = await adminRequest(
          `/api/admin/report-views${query ? `?${query}` : ''}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!Array.isArray(payload?.views)) {
          throw new Error(
            'The API returned an unexpected saved report view list response.'
          );
        }

        setViews(
          payload.views.filter(
            (view) => view && typeof view === 'object' && view.id
          )
        );
        setStatus('ready');
      } catch (error) {
        if (!active || error?.name === 'AbortError') return;

        if (error?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setLoadError(
          viewMessage(
            error,
            'We could not load saved report views. Please try again.'
          )
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [report.key, reloadKey, router]);

  const refresh = () => setReloadKey((key) => key + 1);

  const clearMessages = () => {
    setNotice('');
    setActionError('');
  };

  const handleCreate = async (event) => {
    event.preventDefault();

    if (creating) return;

    clearMessages();
    setCreateError('');

    const nameCheck = validateReportViewName(name);

    if (!nameCheck.valid) {
      setCreateError(nameCheck.error);
      return;
    }

    let parameters = {};

    if (saveCurrent) {
      const candidate = reportParametersFromControls(
        controls || {},
        report.key
      );
      const validation = validateReportParameters(candidate, {
        reportKey: report.key,
      });

      if (!validation.valid) {
        setCreateError(
          Object.values(validation.errors)[0] ||
            'Check the current report parameters and try again.'
        );
        return;
      }

      parameters = validation.value;
    }

    setCreating(true);

    try {
      const payload = await adminRequest('/api/admin/report-views', {
        method: 'POST',
        body: {
          reportKey: report.key,
          name: nameCheck.value,
          parameters,
          isDefault: makeDefault,
        },
      });

      if (!payload?.view) {
        throw new Error(
          'The API returned an unexpected saved report view response.'
        );
      }

      setCreating(false);
      setName('');
      setMakeDefault(false);
      setSaveCurrent(true);
      setNotice(`Saved view “${payload.view.name}” created.`);
      refresh();
    } catch (error) {
      setCreating(false);

      if (error?.status === 401) {
        await router.replace('/signin');
        return;
      }

      setCreateError(
        viewMessage(
          error,
          'We could not save that report view. Please try again.'
        )
      );
    }
  };

  const handleRunView = async (view) => {
    if (runPendingId || pending || deletePending) return;

    clearMessages();
    setRunPendingId(view.id);

    try {
      const payload = await adminRequest(
        `/api/admin/report-views/${encodeURIComponent(view.id)}/run`
      );

      if (!payload?.report || !payload?.view) {
        throw new Error(
          'The API returned an unexpected saved report view run response.'
        );
      }

      onRunReport?.(payload.report, payload.view);
      setViews((current) =>
        current.map((item) =>
          item.id === view.id ? { ...item, ...payload.view } : item
        )
      );
      setNotice(
        `Ran saved view “${payload.view.name || view.name || 'Untitled view'}”.`
      );

      if (payload.view.stale) {
        setActionError(reportErrorMessage('REPORT_VIEW_STALE'));
      }
    } catch (error) {
      if (error?.status === 401) {
        setRunPendingId(null);
        await router.replace('/signin');
        return;
      }

      setActionError(
        viewMessage(
          error,
          'We could not run that saved report view. Please try again.'
        )
      );

      if (error?.errorCode === 'REPORT_VIEW_STALE') {
        refresh();
      }
    } finally {
      setRunPendingId(null);
    }
  };

  const startRename = (view) => {
    clearMessages();
    setRenameError('');
    setEditingId(view.id);
    setRenameValue(view.name || '');
  };

  const cancelRename = () => {
    setEditingId(null);
    setRenameValue('');
    setRenameError('');
  };

  const handleRename = async (view) => {
    if (pending) return;

    const check = validateReportViewName(renameValue);

    if (!check.valid) {
      setRenameError(check.error);
      return;
    }

    if (check.value === view.name) {
      cancelRename();
      return;
    }

    setPending({ id: view.id, action: 'rename' });
    setRenameError('');
    clearMessages();

    try {
      const payload = await adminRequest(
        `/api/admin/report-views/${encodeURIComponent(view.id)}`,
        { method: 'PATCH', body: { name: check.value } }
      );

      if (!payload?.view) {
        throw new Error(
          'The API returned an unexpected saved report view response.'
        );
      }

      setEditingId(null);
      setRenameValue('');
      setNotice(`Saved view renamed to “${payload.view.name}”.`);
      refresh();
    } catch (error) {
      if (error?.status === 401) {
        setPending(null);
        await router.replace('/signin');
        return;
      }

      setRenameError(
        viewMessage(
          error,
          'We could not rename that saved report view. Please try again.'
        )
      );
    } finally {
      setPending(null);
    }
  };

  const handleToggleDefault = async (view) => {
    if (pending || deletePending) return;

    clearMessages();
    setPending({ id: view.id, action: 'default' });
    const nextDefault = !view.isDefault;

    try {
      const payload = await adminRequest(
        `/api/admin/report-views/${encodeURIComponent(view.id)}`,
        { method: 'PATCH', body: { isDefault: nextDefault } }
      );

      if (!payload?.view) {
        throw new Error(
          'The API returned an unexpected saved report view response.'
        );
      }

      setNotice(
        nextDefault
          ? `“${payload.view.name}” is now the default view for this report.`
          : `Removed the default marker from “${payload.view.name}”.`
      );
      refresh();
    } catch (error) {
      if (error?.status === 401) {
        setPending(null);
        await router.replace('/signin');
        return;
      }

      setActionError(
        viewMessage(
          error,
          'We could not change the default saved view. Please try again.'
        )
      );

      if (error?.errorCode === 'REPORT_VIEW_DEFAULT_CONFLICT') {
        refresh();
      }
    } finally {
      setPending(null);
    }
  };

  const handleUpdateParameters = async (view) => {
    if (pending || deletePending) return;

    clearMessages();

    const candidate = reportParametersFromControls(
      controls || {},
      report.key
    );
    const validation = validateReportParameters(candidate, {
      reportKey: report.key,
    });

    if (!validation.valid) {
      setActionError(
        Object.values(validation.errors)[0] ||
          'Check the current report parameters before updating this view.'
      );
      return;
    }

    setPending({ id: view.id, action: 'parameters' });

    try {
      const payload = await adminRequest(
        `/api/admin/report-views/${encodeURIComponent(view.id)}`,
        { method: 'PATCH', body: { parameters: validation.value } }
      );

      if (!payload?.view) {
        throw new Error(
          'The API returned an unexpected saved report view response.'
        );
      }

      setNotice(
        `Updated “${payload.view.name}” with the current parameters.`
      );
      refresh();
    } catch (error) {
      if (error?.status === 401) {
        setPending(null);
        await router.replace('/signin');
        return;
      }

      setActionError(
        viewMessage(
          error,
          'We could not update that saved report view. Please try again.'
        )
      );
    } finally {
      setPending(null);
    }
  };

  const openDelete = (view) => {
    clearMessages();
    setDeleteError('');
    setDeleteTarget(view);
  };

  const confirmDelete = async () => {
    if (!deleteTarget || deletePending) return;

    setDeletePending(true);
    setDeleteError('');

    try {
      await adminRequest(
        `/api/admin/report-views/${encodeURIComponent(deleteTarget.id)}`,
        { method: 'DELETE' }
      );
      const deletedName = deleteTarget.name || 'Untitled view';
      setDeletePending(false);
      setDeleteTarget(null);
      setEditingId((current) =>
        current === deleteTarget.id ? null : current
      );
      setNotice(`Deleted saved view “${deletedName}”.`);
      refresh();
    } catch (error) {
      setDeletePending(false);

      if (error?.status === 401) {
        await router.replace('/signin');
        return;
      }

      setDeleteError(
        viewMessage(
          error,
          'We could not delete that saved report view. Please try again.'
        )
      );
    }
  };

  const actionsDisabled =
    Boolean(pending) ||
    Boolean(runPendingId) ||
    Boolean(deletePending) ||
    creating;

  return (
    <section
      id="saved-views"
      aria-labelledby="saved-views-heading"
      className="scroll-mt-24 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="admin-eyebrow">Saved views</p>
          <h2
            id="saved-views-heading"
            className="mt-1 text-xl font-semibold"
          >
            Saved views for {report.label}
          </h2>
          <p className="mt-1 max-w-2xl text-[13px] leading-[20px] text-ink-muted">
            Views are private to your account. A view stores the parameter
            values you choose, not the report result.
          </p>
        </div>
        {status === 'ready' ? (
          <p className="text-[13px] text-ink-muted">
            {views.length} saved {views.length === 1 ? 'view' : 'views'}
          </p>
        ) : null}
      </div>

      {notice ? <InlineMessage tone="success">{notice}</InlineMessage> : null}
      {actionError ? (
        <InlineMessage tone="error">{actionError}</InlineMessage>
      ) : null}

      <form
        id="saved-view-create"
        noValidate
        onSubmit={handleCreate}
        aria-labelledby="saved-view-create-heading"
        className="admin-panel p-5 sm:p-6"
      >
        <h3
          id="saved-view-create-heading"
          className="text-base font-semibold"
        >
          Save the current parameters as a view
        </h3>
        <p className="mt-1 max-w-2xl text-[13px] leading-[20px] text-ink-muted">
          Use the parameter controls above, then save those values here so
          you can run them again later.
        </p>

        <div className="mt-4 grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <FormField
            id="saved-view-name"
            label="View name"
            hint="Up to 100 characters. Names must be unique for this report."
          >
            {({ id, describedBy, invalid }) => (
              <input
                id={id}
                type="text"
                className="admin-field"
                value={name}
                maxLength={100}
                autoComplete="off"
                placeholder="For example, Monthly revenue review"
                aria-describedby={describedBy}
                aria-invalid={invalid || undefined}
                onChange={(event) => setName(event.target.value)}
              />
            )}
          </FormField>
          <Button type="submit" loading={creating}>
            Save view
          </Button>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:gap-6">
          <label className="flex cursor-pointer items-start gap-2 text-sm text-ink-soft">
            <input
              id="saved-view-make-default"
              type="checkbox"
              checked={makeDefault}
              onChange={(event) => setMakeDefault(event.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-field text-ink focus:ring-2 focus:ring-ink/20"
            />
            <span>
              <span className="block font-medium text-ink-soft">
                Make default
              </span>
              <span className="block text-[12px] leading-[18px] text-ink-muted">
                Replaces the default marker on other views for this report.
              </span>
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-2 text-sm text-ink-soft">
            <input
              id="saved-view-save-current"
              type="checkbox"
              checked={saveCurrent}
              onChange={(event) => setSaveCurrent(event.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-field text-ink focus:ring-2 focus:ring-ink/20"
            />
            <span>
              <span className="block font-medium text-ink-soft">
                Save current parameters
              </span>
              <span className="block text-[12px] leading-[18px] text-ink-muted">
                Uses the parameter values above. Unchecked saves server
                defaults instead.
              </span>
            </span>
          </label>
        </div>

        {createError ? (
          <InlineMessage tone="error" className="mt-4">
            {createError}
          </InlineMessage>
        ) : null}
      </form>

      {status === 'loading' ? (
        <div
          role="status"
          aria-live="polite"
          className="admin-panel p-5"
        >
          <p className="sr-only">Loading saved report views…</p>
          <Skeleton className="h-4 w-40" />
          <Skeleton className="mt-4 h-4 w-full" />
          <Skeleton className="mt-2 h-4 w-2/3" />
        </div>
      ) : status === 'error' ? (
        <ErrorState
          title="We could not load saved report views."
          description={loadError}
          onRetry={refresh}
        />
      ) : views.length === 0 ? (
        <EmptyState
          variant="inline"
          title="No saved views for this report yet."
          description="Save the current parameters above to reuse them later, or run the report directly."
        />
      ) : (
        <ul aria-label="Saved report views" className="space-y-4">
          {views.map((view) => {
            const label = view.name || 'Untitled view';
            const pendingAction =
              pending?.id === view.id ? pending.action : '';

            return (
              <li key={view.id} className="admin-panel p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="flex flex-wrap items-center gap-2 text-base font-semibold text-ink">
                      <span className="break-words">{label}</span>
                      {view.isDefault ? (
                        <Badge tone="positive">Default</Badge>
                      ) : null}
                      {view.stale ? (
                        <Badge tone="warning">Stale</Badge>
                      ) : null}
                    </h3>
                    <p className="mt-1 text-[13px] leading-[20px] text-ink-soft">
                      {summarizeReportParameters(view.parameters)}
                    </p>
                    <p className="mt-1 text-[12px] text-ink-muted">
                      Updated{' '}
                      {formatReportDateTime(view.updatedAt) || '—'} · saved
                      against definition v
                      {view.definitionVersion ?? '—'}
                    </p>
                    {view.stale ? (
                      <p className="mt-2 max-w-2xl text-[13px] leading-[20px] text-warning">
                        This view was made with an older report definition.
                        Update it with the current parameters before running
                        it.
                      </p>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={runPendingId === view.id}
                      disabled={actionsDisabled || runPendingId === view.id}
                      onClick={() => handleRunView(view)}
                    >
                      Run
                    </Button>
                    <Button
                      size="sm"
                      variant="soft"
                      disabled={actionsDisabled}
                      onClick={() => startRename(view)}
                    >
                      Rename
                    </Button>
                    <Button
                      size="sm"
                      variant="soft"
                      loading={pendingAction === 'default'}
                      disabled={actionsDisabled}
                      onClick={() => handleToggleDefault(view)}
                    >
                      {view.isDefault ? 'Remove default' : 'Make default'}
                    </Button>
                    <Button
                      size="sm"
                      variant="soft"
                      loading={pendingAction === 'parameters'}
                      disabled={actionsDisabled}
                      onClick={() => handleUpdateParameters(view)}
                    >
                      Update with current parameters
                    </Button>
                    <Button
                      size="sm"
                      variant="danger-subtle"
                      disabled={actionsDisabled}
                      onClick={() => openDelete(view)}
                    >
                      Delete
                    </Button>
                  </div>
                </div>

                {editingId === view.id ? (
                  <form
                    noValidate
                    className="mt-3 rounded-xl border border-line-soft bg-surface-raised p-4"
                    onSubmit={(event) => {
                      event.preventDefault();
                      handleRename(view);
                    }}
                  >
                    <FormField
                      id={`saved-view-rename-${view.id}`}
                      label="View name"
                      error={renameError}
                    >
                      {({ id, describedBy, invalid }) => (
                        <input
                          id={id}
                          type="text"
                          className="admin-field"
                          value={renameValue}
                          maxLength={100}
                          autoComplete="off"
                          aria-describedby={describedBy}
                          aria-invalid={invalid || undefined}
                          onChange={(event) =>
                            setRenameValue(event.target.value)
                          }
                          autoFocus
                        />
                      )}
                    </FormField>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Button
                        type="submit"
                        size="sm"
                        loading={pendingAction === 'rename'}
                        disabled={Boolean(pending)}
                      >
                        Save name
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={pendingAction === 'rename'}
                        onClick={cancelRename}
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (deletePending) return;
          setDeleteTarget(null);
          setDeleteError('');
        }}
        title={
          deleteTarget
            ? `Delete “${deleteTarget.name || 'Untitled view'}”?`
            : 'Delete saved view?'
        }
        description="This permanently deletes the saved view. Report data is not affected."
        confirmLabel="Delete view"
        pendingLabel="Deleting view…"
        tone="danger"
        pending={deletePending}
        error={deleteError}
        onConfirm={confirmDelete}
      />
    </section>
  );
}
