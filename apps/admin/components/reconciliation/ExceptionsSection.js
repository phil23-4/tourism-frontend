import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  EmptyState,
  FilterChips,
  FormField,
  InlineMessage,
  Money,
  Pagination,
} from '../ui';
import { adminRequest } from '../../lib/admin-client';
import {
  RECONCILIATION_EXCEPTION_CODES,
  RECONCILIATION_EXCEPTION_CODE_LABELS,
  RECONCILIATION_EXCEPTION_STATUSES,
  RECONCILIATION_EXCEPTION_STATUS_LABELS,
  RECONCILIATION_PAGE_SIZE,
  RECONCILIATION_PROVIDERS,
  RECONCILIATION_PROVIDER_LABELS,
  buildReconciliationExceptionListQuery,
  entryTypeLabel,
  exceptionCodeDescription,
  exceptionCodeLabel,
  exceptionStatusLabel,
  exceptionStatusTone,
  formatReconciliationDate,
  generateIdempotencyKey,
  isReconciliationObjectId,
  normalizeReconciliationException,
  reconciliationErrorMessage,
  reconciliationProviderLabel,
  reconciliationUserLabel,
  shouldRetainIdempotencyKey,
  validateReconciliationExceptionListQuery,
  validateReconciliationResolveInput,
} from '../../lib/reconciliation';

const STATUS_OPTIONS = [
  { value: '', label: 'All' },
  ...RECONCILIATION_EXCEPTION_STATUSES.map((status) => ({
    value: status,
    label: RECONCILIATION_EXCEPTION_STATUS_LABELS[status],
  })),
];

const PROVIDER_OPTIONS = [
  { value: '', label: 'All' },
  ...RECONCILIATION_PROVIDERS.map((provider) => ({
    value: provider,
    label: RECONCILIATION_PROVIDER_LABELS[provider],
  })),
];

const CODE_OPTIONS = [
  { value: '', label: 'All exception codes' },
  ...RECONCILIATION_EXCEPTION_CODES.map((code) => ({
    value: code,
    label: RECONCILIATION_EXCEPTION_CODE_LABELS[code],
  })),
];

function AmountCell({ exception }) {
  const currency = exception.currency || 'USD';
  const hasCurrency = Boolean(exception.currency);
  const expected = exception.expectedAmountMinor;
  const actual = exception.actualAmountMinor;

  return (
    <div className="min-w-[150px]">
      <p className="font-semibold text-ink">
        {hasCurrency ? (
          <Money amount={exception.amountMinor} currency={currency} minor />
        ) : (
          <span className="tabular-nums">{exception.amountMinor}</span>
        )}
      </p>
      <p className="mt-0.5 text-[12px] leading-[18px] text-ink-muted">
        {exception.currency || 'Currency not set'}
      </p>
      {expected !== null || actual !== null ? (
        <dl className="mt-1 space-y-0.5 text-[12px] leading-[18px] text-ink-soft">
          <div>
            <dt className="inline text-ink-muted">Expected: </dt>
            <dd className="inline">
              {expected === null ? (
                '—'
              ) : hasCurrency ? (
                <Money amount={expected} currency={currency} minor />
              ) : (
                expected
              )}
            </dd>
          </div>
          <div>
            <dt className="inline text-ink-muted">Actual: </dt>
            <dd className="inline">
              {actual === null ? (
                '—'
              ) : hasCurrency ? (
                <Money amount={actual} currency={currency} minor />
              ) : (
                actual
              )}
            </dd>
          </div>
        </dl>
      ) : null}
    </div>
  );
}

export default function ExceptionsSection({
  canManage = false,
  externalReloadKey = 0,
  presetRun = '',
  presetNonce = 0,
  onUnauthorized,
}) {
  const [statusFilter, setStatusFilter] = useState('');
  const [codeFilter, setCodeFilter] = useState('');
  const [provider, setProvider] = useState('');
  const [runDraft, setRunDraft] = useState('');
  const [runFilter, setRunFilter] = useState('');
  const [filterErrors, setFilterErrors] = useState({});
  const [page, setPage] = useState(1);
  const [exceptions, setExceptions] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalResults, setTotalResults] = useState(0);
  const [loadState, setLoadState] = useState('loading');
  const [loadError, setLoadError] = useState('');
  const [localReload, setLocalReload] = useState(0);
  const [notice, setNotice] = useState('');
  const [selectedException, setSelectedException] = useState(null);
  const [resolutionText, setResolutionText] = useState('');
  const [dialogError, setDialogError] = useState('');
  const [resolving, setResolving] = useState(false);
  const idempotencyKeyRef = useRef('');

  useEffect(() => {
    setNotice('');
  }, [externalReloadKey]);

  useEffect(() => {
    if (!presetRun || !isReconciliationObjectId(presetRun)) return;

    setRunDraft(presetRun);
    setRunFilter(presetRun);
    setFilterErrors({});
    setPage(1);
  }, [presetNonce, presetRun]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setLoadState('loading');
      setLoadError('');

      const params = buildReconciliationExceptionListQuery({
        provider,
        status: statusFilter,
        code: codeFilter,
        run: runFilter,
        page,
        limit: RECONCILIATION_PAGE_SIZE,
      });

      try {
        const payload = await adminRequest(
          `/api/admin/reconciliation/exceptions?${params}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!Array.isArray(payload?.exceptions)) {
          throw new Error(
            'The API returned an unexpected reconciliation exception list response.'
          );
        }

        const nextTotalPages = Math.max(
          0,
          Number(payload?.totalPages) || 0
        );

        if (page > Math.max(1, nextTotalPages)) {
          setPage(Math.max(1, nextTotalPages));
          return;
        }

        setExceptions(payload.exceptions.map(normalizeReconciliationException));
        setTotalPages(nextTotalPages);
        setTotalResults(Math.max(0, Number(payload?.totalResults) || 0));
        setLoadState('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          onUnauthorized?.();
          return;
        }

        setLoadError(
          requestError?.message ||
            'We could not load reconciliation exceptions. Please try again.'
        );
        setLoadState('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [
    codeFilter,
    externalReloadKey,
    localReload,
    onUnauthorized,
    page,
    provider,
    runFilter,
    statusFilter,
  ]);

  const applyRunFilter = (event) => {
    event.preventDefault();

    const validation = validateReconciliationExceptionListQuery({
      run: runDraft,
    });
    const nextErrors = { run: validation.errors.run || '' };

    setFilterErrors(nextErrors);

    if (nextErrors.run) return;

    setPage(1);
    setRunFilter(validation.value.run || '');
  };

  const clearFilters = () => {
    setPage(1);
    setStatusFilter('');
    setCodeFilter('');
    setProvider('');
    setRunDraft('');
    setRunFilter('');
    setFilterErrors({});
  };

  const openResolveDialog = (exception) => {
    idempotencyKeyRef.current = '';
    setResolutionText('');
    setDialogError('');
    setSelectedException(exception);
  };

  const closeResolveDialog = () => {
    if (resolving) return;
    setSelectedException(null);
    setDialogError('');
  };

  const confirmResolve = async () => {
    if (resolving || !selectedException) return;

    const validation = validateReconciliationResolveInput({
      resolution: resolutionText,
    });

    if (!validation.valid) {
      setDialogError(validation.errors.resolution);
      return;
    }

    setResolving(true);
    setDialogError('');

    let key = idempotencyKeyRef.current;

    if (!key) {
      key = generateIdempotencyKey();
      idempotencyKeyRef.current = key;
    }

    try {
      const payload = await adminRequest(
        `/api/admin/reconciliation/exceptions/${encodeURIComponent(selectedException.id)}/resolve`,
        {
          method: 'POST',
          body: validation.value,
          headers: { 'Idempotency-Key': key },
        }
      );

      if (!payload?.exception) {
        throw new Error(
          'The API returned an unexpected reconciliation exception response.'
        );
      }

      const exception = normalizeReconciliationException(payload.exception);

      if (!exception.id) {
        throw new Error(
          'The API returned an unexpected reconciliation exception response.'
        );
      }

      idempotencyKeyRef.current = '';
      setSelectedException(null);
      setNotice(
        `Exception ${exceptionCodeLabel(exception.code)} resolved.`
      );
      setLocalReload((current) => current + 1);
    } catch (requestError) {
      if (requestError?.status === 401) {
        onUnauthorized?.();
        return;
      }

      if (!shouldRetainIdempotencyKey(requestError)) {
        idempotencyKeyRef.current = '';
      }

      setDialogError(
        reconciliationErrorMessage(
          requestError?.errorCode,
          requestError?.message ||
            'We could not resolve that reconciliation exception. Please try again.'
        )
      );
    } finally {
      setResolving(false);
    }
  };

  const filtered = Boolean(
    statusFilter || codeFilter || provider || runFilter || runDraft.trim()
  );

  const columns = [
    {
      key: 'exception',
      header: 'Exception',
      cellClassName: 'align-top',
      render: (exception) => (
        <div className="min-w-[230px] max-w-[320px]">
          <p className="text-[13px] leading-[20px] text-ink">
            {exception.description || '—'}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge tone="neutral">{exceptionCodeLabel(exception.code)}</Badge>
            <span className="text-[12px] text-ink-muted">
              {entryTypeLabel(exception.type)}
            </span>
          </div>
          <p
            className="mt-1 text-[12px] leading-[18px] text-ink-muted"
            title={exceptionCodeDescription(exception.code)}
          >
            {exceptionCodeDescription(exception.code)}
          </p>
          <p className="mt-1 break-all font-mono text-[11px] leading-[16px] text-ink-muted">
            {exception.providerTransactionId || 'No provider transaction id'}
          </p>
          <p className="mt-1 text-[12px] text-ink-muted">
            {reconciliationProviderLabel(exception.provider)}
          </p>
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      cellClassName: 'align-top',
      render: (exception) => <AmountCell exception={exception} />,
    },
    {
      key: 'status',
      header: 'Status',
      cellClassName: 'align-top',
      render: (exception) => (
        <div className="min-w-[190px] max-w-[260px]">
          <Badge tone={exceptionStatusTone(exception.status)}>
            {exceptionStatusLabel(exception.status)}
          </Badge>
          {exception.resolution ? (
            <>
              <p className="mt-2 text-[12px] leading-[18px] text-ink-muted">
                Resolution
              </p>
              <p className="break-words text-[13px] leading-[20px] text-ink-soft">
                {exception.resolution}
              </p>
            </>
          ) : null}
          {exception.resolvedAt || exception.resolvedBy ? (
            <p className="mt-1 text-[12px] leading-[18px] text-ink-muted">
              {reconciliationUserLabel(exception.resolvedBy) || '—'}
              {exception.resolvedAt
                ? ` · ${formatReconciliationDate(exception.resolvedAt)}`
                : ''}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: 'run',
      header: 'Run',
      cellClassName: 'align-top',
      render: (exception) => (
        <div className="min-w-[150px] max-w-[210px]">
          {exception.runId ? (
            <Link
              href={`/finance/reconciliation?tab=exceptions&run=${encodeURIComponent(exception.runId)}`}
              onClick={(event) => {
                event.preventDefault();
                setRunDraft(exception.runId);
                setRunFilter(exception.runId);
                setFilterErrors({});
                setPage(1);
              }}
              className="break-all font-mono text-[11px] font-medium text-ink underline underline-offset-4"
            >
              {exception.runId}
            </Link>
          ) : (
            <span className="text-ink-muted">—</span>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      cellClassName: 'align-top',
      render: (exception) =>
        exception.status === 'open' && canManage ? (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => openResolveDialog(exception)}
          >
            Resolve
          </Button>
        ) : (
          <span className="text-[13px] text-ink-muted">—</span>
        ),
    },
  ];

  return (
    <section
      className="admin-panel p-5 sm:p-6"
      aria-labelledby="reconciliation-exceptions-heading"
    >
      <div>
        <p className="admin-eyebrow">Differences</p>
        <h2
          id="reconciliation-exceptions-heading"
          className="mt-1 text-lg font-semibold"
        >
          Reconciliation exceptions
        </h2>
        <p className="mt-1 max-w-2xl text-[13px] leading-[18px] text-ink-muted">
          Mismatches found by reconciliation runs. Resolve an open exception
          with a note explaining how it was handled.
        </p>
      </div>

      {notice ? (
        <InlineMessage tone="success" className="mt-4">
          {notice}
        </InlineMessage>
      ) : null}

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <div>
          <p className="mb-2 text-[13px] font-medium text-ink-soft">Status</p>
          <FilterChips
            label="Filter exceptions by status"
            options={STATUS_OPTIONS}
            value={statusFilter}
            onChange={(value) => {
              setPage(1);
              setStatusFilter(value);
            }}
          />
        </div>
        <div>
          <p className="mb-2 text-[13px] font-medium text-ink-soft">
            Provider
          </p>
          <FilterChips
            label="Filter exceptions by provider"
            options={PROVIDER_OPTIONS}
            value={provider}
            onChange={(value) => {
              setPage(1);
              setProvider(value);
            }}
          />
        </div>
        <FormField id="reconciliation-exceptions-code" label="Code">
          {({ id }) => (
            <select
              id={id}
              className="admin-field"
              value={codeFilter}
              onChange={(event) => {
                setPage(1);
                setCodeFilter(event.target.value);
              }}
            >
              {CODE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          )}
        </FormField>
      </div>

      <form
        onSubmit={applyRunFilter}
        className="mt-5 flex flex-wrap items-start gap-4"
      >
        <FormField
          id="reconciliation-exceptions-run-filter"
          label="Run id"
          error={filterErrors.run}
          hint="Show exceptions for one reconciliation run."
          className="w-full sm:w-[330px]"
        >
          {({ id, describedBy, invalid }) => (
            <input
              id={id}
              type="text"
              value={runDraft}
              autoComplete="off"
              spellCheck={false}
              placeholder="24-character run id"
              onChange={(event) => {
                setRunDraft(event.target.value);
                if (filterErrors.run) setFilterErrors({ run: '' });
              }}
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
              className="admin-field font-mono"
            />
          )}
        </FormField>

        <div className="flex flex-wrap items-center gap-2 sm:mt-7">
          <Button type="submit" variant="soft">
            Apply run filter
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={clearFilters}
            disabled={!filtered}
          >
            Clear filters
          </Button>
        </div>
      </form>

      <div className="mt-5">
        <DataTable
          caption="Reconciliation exceptions"
          columns={columns}
          rows={exceptions}
          rowKey={(exception) => exception.id}
          loading={loadState === 'loading'}
          loadingLabel="Loading reconciliation exceptions…"
          loadingRows={4}
          error={loadState === 'error' ? loadError : ''}
          errorTitle="We could not load reconciliation exceptions."
          onRetry={() => setLocalReload((key) => key + 1)}
          minWidthClass="min-w-[1120px]"
          empty={
            <EmptyState
              variant="inline"
              title={
                filtered
                  ? 'No reconciliation exceptions match these filters'
                  : 'No reconciliation exceptions'
              }
              description={
                filtered
                  ? 'Clear the filters or try another status, code, provider or run id.'
                  : 'Run reconciliation on a settlement report to compare it with local records.'
              }
            />
          }
        />
      </div>

      {loadState === 'ready' ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-muted">
            <span className="tabular-nums">{totalResults}</span>{' '}
            {totalResults === 1 ? 'exception' : 'exceptions'}
          </p>
          {totalPages > 1 ? (
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={(nextPage) => setPage(nextPage)}
            />
          ) : null}
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(selectedException)}
        onClose={closeResolveDialog}
        title="Resolve exception"
        description="Record how this exception was handled. The note is stored on the exception and cannot be edited afterwards."
        confirmLabel="Resolve exception"
        pendingLabel="Saving…"
        pending={resolving}
        error={dialogError}
        onConfirm={confirmResolve}
      >
        <FormField
          id="reconciliation-exception-resolution"
          label="Resolution note"
          hint="Up to 1000 characters."
        >
          {({ id, describedBy, invalid }) => (
            <textarea
              id={id}
              rows={5}
              value={resolutionText}
              maxLength={1000}
              onChange={(event) => {
                idempotencyKeyRef.current = '';
                setResolutionText(event.target.value);
                if (dialogError) setDialogError('');
              }}
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
              placeholder="Explain the cause and how this exception was resolved."
              className="admin-field"
            />
          )}
        </FormField>
        <p className="mt-2 text-[12px] text-ink-muted">
          <span className="tabular-nums">{resolutionText.length}</span>/1000
          characters
        </p>
      </ConfirmDialog>
    </section>
  );
}
