// Global admin search helpers shared by the BFF and command palette.

export const SEARCH_MIN_QUERY_LENGTH = 2;
export const SEARCH_MAX_QUERY_LENGTH = 100;
export const SEARCH_FETCH_LIMIT = 100;
export const SEARCH_GROUP_LIMIT = 5;

export const SEARCH_GROUPS = Object.freeze([
  { type: 'user', label: 'People' },
  { type: 'booking', label: 'Bookings' },
  { type: 'review', label: 'Reviews' },
  { type: 'destination', label: 'Destinations' },
  { type: 'attraction', label: 'Attractions' },
  { type: 'tour', label: 'Tours' },
  { type: 'payment', label: 'Payments' },
  { type: 'payout', label: 'Payouts' },
  { type: 'support_ticket', label: 'Support tickets' },
  { type: 'notification', label: 'Notification outbox' },
  { type: 'notification_template', label: 'Notification templates' },
  { type: 'announcement', label: 'Announcements' },
  { type: 'promo_code', label: 'Promo codes' },
  { type: 'gift_card', label: 'Gift cards' },
  { type: 'reconciliation_run', label: 'Reconciliation runs' },
  { type: 'reconciliation_exception', label: 'Reconciliation exceptions' },
  { type: 'invoice', label: 'Invoices' },
  { type: 'role', label: 'Roles' },
  { type: 'export_job', label: 'Export jobs' },
  { type: 'webhook_event', label: 'Webhook events' },
  { type: 'report', label: 'Reports' },
  { type: 'report_view', label: 'Saved report views' },
  { type: 'job', label: 'Scheduled jobs' },
]);

const RESULT_PATHS = Object.freeze({
  user: '/people',
  booking: '/bookings',
  review: '/reviews',
  destination: '/content/destinations',
  attraction: '/content/attractions',
  tour: '/content/tours',
  payment: '/finance/payments',
  payout: '/finance/payouts',
  support_ticket: '/support',
  notification: '/communications/notifications',
  notification_template: '/communications/templates',
  announcement: '/communications/announcements',
  gift_card: '/finance/gift-cards',
  invoice: '/finance/invoices',
  export_job: '/operations/exports',
  webhook_event: '/operations/webhooks',
  job: '/operations/jobs',
});

function normalizeText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function collectSearchText(value, parts) {
  if (value === null || value === undefined) return;

  if (Array.isArray(value)) {
    for (const item of value) collectSearchText(item, parts);
    return;
  }

  if (value instanceof Date) {
    parts.push(value.toISOString());
    return;
  }

  if (typeof value === 'object') {
    if (value.id) parts.push(String(value.id));
    if (value._id) parts.push(String(value._id));

    for (const [key, child] of Object.entries(value)) {
      if (key === 'id' || key === '_id' || key === '__v') continue;
      collectSearchText(child, parts);
    }
    return;
  }

  if (typeof value === 'string' || typeof value === 'number') {
    parts.push(String(value));
  }
}

export function tokenizeSearchQuery(query) {
  return [
    ...new Set(
      normalizeText(query)
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean)
    ),
  ];
}

export function searchMatchesTerms(terms, values) {
  if (!Array.isArray(terms) || terms.length === 0) return false;

  const parts = [];
  for (const value of values || []) collectSearchText(value, parts);
  const haystack = parts.join(' ').toLowerCase();

  return terms.every((term) => haystack.includes(term));
}

export function searchMatchScore(query, title, values) {
  const terms = tokenizeSearchQuery(query);

  if (terms.length === 0) return 0;
  if (!searchMatchesTerms(terms, [title, ...(values || [])])) return 0;

  const normalizedQuery = normalizeText(query).toLowerCase();
  const normalizedTitle = normalizeText(title).toLowerCase();
  let score = 1;

  for (const term of terms) {
    if (normalizedTitle === term) score += 80;
    else if (normalizedTitle.startsWith(term)) score += 50;
    else if (normalizedTitle.includes(term)) score += 30;
  }

  if (normalizedQuery && normalizedTitle.includes(normalizedQuery)) {
    score += 20;
  }

  return score;
}

export function truncateSearchText(value, maxLength = 80) {
  const text = normalizeText(value);

  if (!text) return '';
  return text.length > maxLength
    ? `${text.slice(0, maxLength - 1)}…`
    : text;
}

export function searchResultHref(type, id) {
  const base = RESULT_PATHS[type];

  if (!base || !id) return null;
  return `${base}/${encodeURIComponent(String(id))}`;
}

export function validateSearchQuery(input = {}) {
  const errors = {};
  const value = {};
  const query = normalizeText(input?.q);

  if (query.length < SEARCH_MIN_QUERY_LENGTH) {
    errors.q = `Type at least ${SEARCH_MIN_QUERY_LENGTH} characters to search`;
  } else if (query.length > SEARCH_MAX_QUERY_LENGTH) {
    errors.q = `Search query must be ${SEARCH_MAX_QUERY_LENGTH} characters or fewer`;
  } else {
    value.q = query;
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}
