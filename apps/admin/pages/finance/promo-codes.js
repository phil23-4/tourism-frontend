import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import AdminShell from '../../components/AdminShell';
import PromoCodeForm from '../../components/promo-codes/PromoCodeForm';
import PromoCodeList from '../../components/promo-codes/PromoCodeList';
import {
  Button,
  ConfirmDialog,
  FilterChips,
  FormField,
  InlineMessage,
  Pagination,
} from '../../components/ui';
import { adminRequest } from '../../lib/admin-client';
import { requireAdminPage } from '../../lib/admin-page';
import { hasPermission } from '../../lib/permissions';
import {
  PROMO_CODE_PAGE_SIZE,
  PROMO_CURRENCIES,
  normalizePromoCode,
  promoCodeErrorMessage,
} from '../../lib/promo-codes';

const ACTIVE_FILTERS = [
  { value: '', label: 'All' },
  { value: 'true', label: 'Active' },
  { value: 'false', label: 'Inactive' },
];

const CURRENCY_FILTERS = [
  { value: '', label: 'All' },
  ...PROMO_CURRENCIES.map((currency) => ({
    value: currency,
    label: currency,
  })),
];

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

export default function PromoCodesPage({ admin }) {
  const router = useRouter();
  const canManage = hasPermission(admin, 'promotions.manage');
  const [activeFilter, setActiveFilter] = useState('');
  const [currencyFilter, setCurrencyFilter] = useState('');
  const [codeFilter, setCodeFilter] = useState('');
  const [codeDraft, setCodeDraft] = useState('');
  const [page, setPage] = useState(1);
  const [promoCodes, setPromoCodes] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalResults, setTotalResults] = useState(0);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [editor, setEditor] = useState(null);
  const [editLoadingId, setEditLoadingId] = useState(null);
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');
  const [deactivateTarget, setDeactivateTarget] = useState(null);
  const [deactivatePending, setDeactivatePending] = useState(false);
  const [deactivateError, setDeactivateError] = useState('');

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      const params = new URLSearchParams({
        page: String(page),
        limit: String(PROMO_CODE_PAGE_SIZE),
      });

      if (activeFilter) params.set('active', activeFilter);
      if (codeFilter) params.set('code', codeFilter);
      if (currencyFilter) params.set('currency', currencyFilter);

      try {
        const payload = await adminRequest(
          `/api/admin/promo-codes?${params.toString()}`,
          { signal: controller.signal }
        );

        if (!active) return;

        if (!Array.isArray(payload?.promoCodes)) {
          throw new Error(
            'The API returned an unexpected promotion code list response.'
          );
        }

        const nextTotalPages = Math.max(0, Number(payload?.totalPages) || 0);
        const maxPage = Math.max(1, nextTotalPages);

        if (page > maxPage) {
          setPage(maxPage);
          return;
        }

        setPromoCodes(payload.promoCodes.map(normalizePromoCode));
        setTotalPages(nextTotalPages);
        setTotalResults(Math.max(0, Number(payload?.totalResults) || 0));
        setStatus('ready');
      } catch (requestError) {
        if (!active || requestError?.name === 'AbortError') return;

        if (requestError?.status === 401) {
          await router.replace('/signin');
          return;
        }

        setError(
          requestError?.message ||
            'We could not load promotion codes. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [activeFilter, codeFilter, currencyFilter, page, reloadKey, router]);

  const filtered = Boolean(activeFilter || currencyFilter || codeFilter);

  const applyCodeFilter = (event) => {
    event.preventDefault();
    setPage(1);
    setCodeFilter(codeDraft.trim());
  };

  const clearFilters = () => {
    setPage(1);
    setActiveFilter('');
    setCurrencyFilter('');
    setCodeFilter('');
    setCodeDraft('');
  };

  const openCreate = () => {
    setNotice('');
    setActionError('');
    setEditor({ mode: 'create', promoCode: null });
  };

  const openEdit = async (promo) => {
    if (editLoadingId) return;

    setNotice('');
    setActionError('');
    setEditLoadingId(promo.id);

    try {
      const payload = await adminRequest(
        `/api/admin/promo-codes/${encodeURIComponent(promo.id)}`
      );

      if (!payload?.promoCode) {
        throw new Error(
          'The API returned an unexpected promotion code response.'
        );
      }

      setEditor({
        mode: 'edit',
        promoCode: normalizePromoCode(payload.promoCode),
      });
    } catch (requestError) {
      if (requestError?.status === 401) {
        setEditLoadingId(null);
        await router.replace('/signin');
        return;
      }

      setActionError(
        promoCodeErrorMessage(
          requestError?.errorCode,
          requestError?.message ||
            'We could not load that promotion code. Please try again.'
        )
      );
    } finally {
      setEditLoadingId(null);
    }
  };

  const handleSaved = (saved, mode) => {
    setEditor(null);
    setActionError('');
    setNotice(
      mode === 'create'
        ? `Promotion code “${saved?.code || 'code'}” created.`
        : `Promotion code “${saved?.code || 'code'}” updated.`
    );
    setReloadKey((key) => key + 1);
  };

  const openDeactivate = (promo) => {
    setNotice('');
    setDeactivateError('');
    setDeactivateTarget(promo);
  };

  const confirmDeactivate = async () => {
    if (!deactivateTarget || deactivatePending) return;

    setDeactivatePending(true);
    setDeactivateError('');

    try {
      const payload = await adminRequest(
        `/api/admin/promo-codes/${encodeURIComponent(
          deactivateTarget.id
        )}/deactivate`,
        { method: 'POST' }
      );

      const code = payload?.promoCode?.code || deactivateTarget.code;

      if (editor?.mode === 'edit' && editor.promoCode?.id === deactivateTarget.id) {
        setEditor(null);
      }

      setDeactivatePending(false);
      setDeactivateTarget(null);
      setNotice(`Promotion code “${code}” deactivated.`);
      setReloadKey((key) => key + 1);
    } catch (requestError) {
      if (requestError?.status === 401) {
        setDeactivatePending(false);
        await router.replace('/signin');
        return;
      }

      setDeactivatePending(false);
      setDeactivateError(
        promoCodeErrorMessage(
          requestError?.errorCode,
          requestError?.message ||
            'We could not deactivate that promotion code. Please try again.'
        )
      );
    }
  };

  const busy = Boolean(editLoadingId) || deactivatePending;

  return (
    <AdminShell
      admin={admin}
      title="Promotion codes"
      description="Create and manage percentage or fixed-amount discount codes, their validity, usage limits and tour scope."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            loading={status === 'loading'}
            onClick={() => setReloadKey((key) => key + 1)}
          >
            Refresh
          </Button>
          {canManage ? (
            <Button
              size="sm"
              onClick={openCreate}
              disabled={Boolean(editor) || busy}
            >
              New promo code
            </Button>
          ) : null}
        </div>
      }
    >
      {notice ? (
        <InlineMessage tone="success" className="mb-4">
          {notice}
        </InlineMessage>
      ) : null}
      {actionError ? (
        <InlineMessage tone="error" className="mb-4">
          {actionError}
        </InlineMessage>
      ) : null}

      <div className="space-y-6">
        {editor && canManage ? (
          <PromoCodeForm
            key={
              editor.mode === 'edit'
                ? `edit-${editor.promoCode?.id}`
                : 'create'
            }
            mode={editor.mode}
            promoCode={editor.promoCode}
            onSaved={handleSaved}
            onCancel={() => setEditor(null)}
          />
        ) : null}

        <section
          className="admin-panel p-5 sm:p-6"
          aria-label="Promotion code filters"
        >
          <div className="grid gap-5 lg:grid-cols-2">
            <div>
              <p className="mb-2 text-[13px] font-medium text-ink-soft">
                Active status
              </p>
              <FilterChips
                label="Filter promotion codes by active status"
                options={ACTIVE_FILTERS}
                value={activeFilter}
                onChange={(value) => {
                  setPage(1);
                  setActiveFilter(value);
                }}
              />
            </div>
            <div>
              <p className="mb-2 text-[13px] font-medium text-ink-soft">
                Currency
              </p>
              <FilterChips
                label="Filter promotion codes by currency"
                options={CURRENCY_FILTERS}
                value={currencyFilter}
                onChange={(value) => {
                  setPage(1);
                  setCurrencyFilter(value);
                }}
              />
            </div>
          </div>

          <form
            onSubmit={applyCodeFilter}
            className="mt-5 flex flex-wrap items-end gap-3"
          >
            <FormField
              id="promo-code-filter"
              label="Code contains"
              className="w-full sm:w-[260px]"
            >
              {({ id }) => (
                <input
                  id={id}
                  type="search"
                  value={codeDraft}
                  maxLength={50}
                  autoComplete="off"
                  placeholder="Search promotion codes"
                  onChange={(event) => setCodeDraft(event.target.value)}
                  className="admin-field font-mono uppercase"
                />
              )}
            </FormField>
            <Button type="submit" variant="soft">
              Search
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={clearFilters}
              disabled={!filtered && !codeDraft}
            >
              Clear filters
            </Button>
          </form>
        </section>

        <div>
          <PromoCodeList
            promoCodes={promoCodes}
            loading={status === 'loading'}
            error={status === 'error' ? error : ''}
            filtered={filtered}
            busy={busy}
            canManage={canManage}
            onRetry={() => setReloadKey((key) => key + 1)}
            onEdit={openEdit}
            onDeactivate={openDeactivate}
            onClearFilters={clearFilters}
          />
        </div>

        {status === 'ready' ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink-muted">
              <span className="tabular-nums">{totalResults}</span>{' '}
              {totalResults === 1 ? 'promotion code' : 'promotion codes'}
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
      </div>

      <ConfirmDialog
        open={Boolean(deactivateTarget)}
        onClose={() => {
          if (deactivatePending) return;
          setDeactivateTarget(null);
          setDeactivateError('');
        }}
        title={`Deactivate ${deactivateTarget?.code || 'this promotion code'}?`}
        description="Travellers will no longer be able to redeem this code. You can reactivate it later by editing the code and ticking Active."
        confirmLabel="Deactivate promotion code"
        pendingLabel="Deactivating promotion code…"
        tone="danger"
        pending={deactivatePending}
        error={deactivateError}
        onConfirm={confirmDeactivate}
      />
    </AdminShell>
  );
}
