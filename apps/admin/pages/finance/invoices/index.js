import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import AdminShell from '../../../components/AdminShell';
import IssueInvoiceForm from '../../../components/invoices/IssueInvoiceForm';
import InvoiceList from '../../../components/invoices/InvoiceList';
import {
  Button,
  FilterChips,
  FormField,
  InlineMessage,
  Pagination,
} from '../../../components/ui';
import { adminRequest } from '../../../lib/admin-client';
import { requireAdminPage } from '../../../lib/admin-page';
import { hasPermission } from '../../../lib/permissions';
import {
  INVOICE_CURRENCIES,
  INVOICE_PAGE_SIZE,
  INVOICE_STATUSES,
  INVOICE_STATUS_LABELS,
  buildInvoiceListQuery,
  normalizeInvoice,
  validateInvoiceListQuery,
} from '../../../lib/invoices';

const STATUS_FILTERS = [
  { value: '', label: 'All' },
  ...INVOICE_STATUSES.map((status) => ({
    value: status,
    label: INVOICE_STATUS_LABELS[status],
  })),
];

const CURRENCY_FILTERS = [
  { value: '', label: 'All' },
  ...INVOICE_CURRENCIES.map((currency) => ({
    value: currency,
    label: currency,
  })),
];

export async function getServerSideProps(context) {
  return requireAdminPage(context);
}

export default function InvoicesPage({ admin }) {
  const router = useRouter();
  const canManage = hasPermission(admin, 'invoices.manage');
  const [statusFilter, setStatusFilter] = useState('');
  const [currencyFilter, setCurrencyFilter] = useState('');
  const [bookingDraft, setBookingDraft] = useState('');
  const [userDraft, setUserDraft] = useState('');
  const [bookingFilter, setBookingFilter] = useState('');
  const [userFilter, setUserFilter] = useState('');
  const [filterErrors, setFilterErrors] = useState({ booking: '', user: '' });
  const [page, setPage] = useState(1);
  const [invoices, setInvoices] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalResults, setTotalResults] = useState(0);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [notice, setNotice] = useState('');
  const [issueBookingId, setIssueBookingId] = useState('');

  // The booking detail page links here with ?booking=<id>#issue-invoice so
  // the issue form can be prefilled without an extra lookup.
  useEffect(() => {
    if (!router.isReady) return;
    const queryBooking = router.query.booking;
    setIssueBookingId(typeof queryBooking === 'string' ? queryBooking : '');
  }, [router.isReady, router.query.booking]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setStatus('loading');
      setError('');

      const params = buildInvoiceListQuery({
        page,
        limit: INVOICE_PAGE_SIZE,
        status: statusFilter,
        currency: currencyFilter,
        booking: bookingFilter,
        user: userFilter,
      });

      try {
        const payload = await adminRequest(`/api/admin/invoices?${params}`, {
          signal: controller.signal,
        });

        if (!active) return;

        if (!Array.isArray(payload?.invoices)) {
          throw new Error('The API returned an unexpected invoice list response.');
        }

        const nextTotalPages = Math.max(0, Number(payload?.totalPages) || 0);
        const maxPage = Math.max(1, nextTotalPages);

        if (page > maxPage) {
          setPage(maxPage);
          return;
        }

        setInvoices(payload.invoices.map(normalizeInvoice));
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
            'We could not load invoices. Please try again.'
        );
        setStatus('error');
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [
    bookingFilter,
    currencyFilter,
    page,
    reloadKey,
    router,
    statusFilter,
    userFilter,
  ]);

  const filtered = Boolean(
    statusFilter || currencyFilter || bookingFilter || userFilter
  );
  const hasDraft = Boolean(bookingDraft || userDraft);

  const applyFilters = (event) => {
    event.preventDefault();

    const validation = validateInvoiceListQuery({
      booking: bookingDraft,
      user: userDraft,
    });
    const nextErrors = {
      booking: validation.errors.booking || '',
      user: validation.errors.user || '',
    };

    setFilterErrors(nextErrors);

    if (nextErrors.booking || nextErrors.user) return;

    setPage(1);
    setBookingFilter(validation.value.booking || '');
    setUserFilter(validation.value.user || '');
  };

  const clearFilters = () => {
    setPage(1);
    setStatusFilter('');
    setCurrencyFilter('');
    setBookingFilter('');
    setUserFilter('');
    setBookingDraft('');
    setUserDraft('');
    setFilterErrors({ booking: '', user: '' });
  };

  const handleCreated = (invoice) => {
    const label = invoice?.invoiceNumber || invoice?.id || '';
    setNotice(label ? `Invoice ${label} issued.` : 'Invoice issued.');
    setReloadKey((key) => key + 1);
  };

  return (
    <AdminShell
      admin={admin}
      title="Invoices"
      description="Issue invoices from bookings, review balances and credit notes, and void invoices that have not been paid or credited."
      actions={
        <Button
          variant="secondary"
          size="sm"
          loading={status === 'loading'}
          onClick={() => setReloadKey((key) => key + 1)}
        >
          Refresh
        </Button>
      }
    >
      {notice ? (
        <InlineMessage tone="success" className="mb-4">
          {notice}
        </InlineMessage>
      ) : null}

      <div className="space-y-6">
        {canManage ? (
          <IssueInvoiceForm
            initialBookingId={issueBookingId}
            onCreated={handleCreated}
            onUnauthorized={() => router.replace('/signin')}
          />
        ) : null}

        <section
          className="admin-panel p-5 sm:p-6"
          aria-label="Invoice filters"
        >
          <div className="grid gap-5 lg:grid-cols-2">
            <div>
              <p className="mb-2 text-[13px] font-medium text-ink-soft">
                Status
              </p>
              <FilterChips
                label="Filter invoices by status"
                options={STATUS_FILTERS}
                value={statusFilter}
                onChange={(value) => {
                  setPage(1);
                  setStatusFilter(value);
                }}
              />
            </div>
            <div>
              <p className="mb-2 text-[13px] font-medium text-ink-soft">
                Currency
              </p>
              <FilterChips
                label="Filter invoices by currency"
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
            onSubmit={applyFilters}
            className="mt-5 flex flex-wrap items-start gap-4"
          >
            <FormField
              id="invoice-filter-booking"
              label="Booking id"
              error={filterErrors.booking}
              className="w-full sm:w-[300px]"
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="text"
                  value={bookingDraft}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="24-character booking id"
                  onChange={(event) => {
                    setBookingDraft(event.target.value);
                    if (filterErrors.booking) {
                      setFilterErrors((current) => ({
                        ...current,
                        booking: '',
                      }));
                    }
                  }}
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                  className="admin-field font-mono"
                />
              )}
            </FormField>

            <FormField
              id="invoice-filter-user"
              label="User id"
              error={filterErrors.user}
              className="w-full sm:w-[300px]"
            >
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  type="text"
                  value={userDraft}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="24-character user id"
                  onChange={(event) => {
                    setUserDraft(event.target.value);
                    if (filterErrors.user) {
                      setFilterErrors((current) => ({
                        ...current,
                        user: '',
                      }));
                    }
                  }}
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                  className="admin-field font-mono"
                />
              )}
            </FormField>

            <div className="flex flex-wrap items-center gap-2 sm:mt-7">
              <Button type="submit" variant="soft">
                Apply filters
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={clearFilters}
                disabled={!filtered && !hasDraft}
              >
                Clear filters
              </Button>
            </div>
          </form>
        </section>

        <div>
          <InvoiceList
            invoices={invoices}
            loading={status === 'loading'}
            error={status === 'error' ? error : ''}
            filtered={filtered}
            onRetry={() => setReloadKey((key) => key + 1)}
            onClearFilters={clearFilters}
          />
        </div>

        {status === 'ready' ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink-muted">
              <span className="tabular-nums">{totalResults}</span>{' '}
              {totalResults === 1 ? 'invoice' : 'invoices'}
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
    </AdminShell>
  );
}
