// Effective-permission helpers shared by the admin page guard, the navigation
// and action-level UI.
//
// The API's `GET /v1/users/me/permissions` response is the authority: it
// returns the granular `permissions` and the legacy `rights` a role actually
// grants. The page guard resolves it per request (never from a cookie) and the
// shell receives the merged values on the `admin` prop, so navigation and
// action buttons can follow the same rules the API enforces.

const EMPTY = Object.freeze([]);

function uniqueStrings(value) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((item) => typeof item === 'string' && item))].sort();
}

export function normalizeEffectivePermissions(payload) {
  const source = payload && typeof payload === 'object' ? payload : {};

  return {
    subjectId:
      source.subjectId === undefined || source.subjectId === null
        ? null
        : String(source.subjectId),
    role:
      source.role === undefined || source.role === null
        ? null
        : String(source.role),
    permissions: uniqueStrings(source.permissions),
    rights: uniqueStrings(source.rights),
  };
}

// A permission check never trusts an arbitrary claim: it only reads the
// effective lists returned by the API. When a caller has not resolved those
// lists yet (for example an old test fixture) the menu stays usable rather
// than hiding everything; the API still rejects unauthorised calls.
function hasResolvedPermissions(admin) {
  return Boolean(
    admin &&
      (Array.isArray(admin.permissions) || Array.isArray(admin.rights))
  );
}

export function hasPermission(admin, key) {
  if (!key) return true;
  if (!hasResolvedPermissions(admin)) return true;

  return (
    (Array.isArray(admin.permissions) && admin.permissions.includes(key)) ||
    (Array.isArray(admin.rights) && admin.rights.includes(key))
  );
}

export function canAny(admin, keys) {
  if (!Array.isArray(keys) || keys.length === 0) return true;
  return keys.some((key) => hasPermission(admin, key));
}

export const ADMIN_ROUTE_PERMISSIONS = Object.freeze([
  {
    prefix: '/bookings',
    anyOf: ['manageBookings', 'bookings.read'],
  },
  {
    prefix: '/reviews',
    anyOf: ['manageReviews', 'reviews.read'],
  },
  {
    prefix: '/people/new',
    anyOf: ['manageUsers'],
  },
  {
    prefix: '/people',
    anyOf: ['manageUsers', 'getUsers', 'manageUser', 'people.read'],
  },
  {
    prefix: '/content/destinations',
    anyOf: ['manageDestinations'],
  },
  {
    prefix: '/content/attractions',
    anyOf: ['manageAttractions'],
  },
  {
    prefix: '/content/tours',
    anyOf: ['manageTours'],
  },
  {
    prefix: '/media',
    anyOf: ['media.read'],
  },
  {
    prefix: '/finance/payments',
    anyOf: ['managePayments', 'payments.read'],
  },
  {
    prefix: '/finance/payouts/new',
    anyOf: ['managePayments'],
  },
  {
    prefix: '/finance/payouts',
    anyOf: ['managePayments', 'payouts.read'],
  },
  {
    prefix: '/finance/payout-accounts',
    anyOf: ['managePayments', 'payouts.read'],
  },
  {
    prefix: '/finance/ledger',
    anyOf: ['managePayments'],
  },
  {
    prefix: '/finance/promo-codes',
    anyOf: ['promotions.manage'],
  },
  {
    prefix: '/finance/gift-cards',
    anyOf: ['giftcards.manage'],
  },
  {
    prefix: '/finance/gift-card-exceptions',
    anyOf: ['giftcards.manage'],
  },
  {
    prefix: '/finance/deposit-schedules',
    anyOf: ['managePayments'],
  },
  {
    prefix: '/operations/approvals',
    anyOf: ['approvals.read'],
  },
  {
    prefix: '/operations/deletion-batches',
    anyOf: ['deletionBatches.read'],
  },
  {
    prefix: '/operations/bulk-operations',
    anyOf: ['operations.read'],
  },
  {
    prefix: '/operations/exports',
    anyOf: ['exports.read'],
  },
  {
    prefix: '/operations/jobs',
    anyOf: ['jobs.read'],
  },
  {
    prefix: '/operations/webhooks',
    anyOf: ['webhooks.read'],
  },
  {
    prefix: '/finance/invoices',
    anyOf: ['invoices.read'],
  },
  {
    prefix: '/finance/reconciliation',
    anyOf: ['reconciliation.read'],
  },
  {
    prefix: '/finance/accounting-exports',
    anyOf: ['accounting.read'],
  },
  {
    prefix: '/communications/notifications',
    anyOf: ['notifications.read'],
  },
  {
    prefix: '/communications/templates',
    anyOf: ['templates.read'],
  },
  {
    prefix: '/communications/announcements',
    anyOf: ['announcements.manage'],
  },
  {
    prefix: '/recovery/restore-requests',
    anyOf: ['manageUsers'],
  },
  {
    prefix: '/recovery/deleted',
    anyOf: ['manageUsers'],
  },
  {
    prefix: '/recovery/audit',
    anyOf: ['manageUsers', 'audit.read'],
  },
  {
    prefix: '/support',
    anyOf: ['support.read'],
  },
  {
    prefix: '/reports',
    anyOf: ['analytics.read'],
  },
  {
    prefix: '/roles',
    anyOf: ['roles.read'],
  },
  {
    prefix: '/settings',
    anyOf: [],
  },
  {
    prefix: '/',
    anyOf: [],
  },
]);

export function normalizeAdminPath(pathname) {
  let value = typeof pathname === 'string' ? pathname : '/';
  const queryIndex = value.search(/[?#]/);
  if (queryIndex !== -1) value = value.slice(0, queryIndex);
  if (!value.startsWith('/')) value = `/${value}`;
  value = value.replace(/\/+$/, '');
  return value || '/';
}

// Returns the list of either/or credentials required for an admin path. An
// empty list means any signed-in administrator may open it.
export function requiredPermissionsForPath(pathname) {
  const path = normalizeAdminPath(pathname);

  let match = null;
  let matchLength = -1;

  for (const route of ADMIN_ROUTE_PERMISSIONS) {
    const prefix = route.prefix;
    const matches =
      prefix === '/'
        ? path === '/'
        : path === prefix || path.startsWith(`${prefix}/`);

    if (matches && prefix.length > matchLength) {
      match = route;
      matchLength = prefix.length;
    }
  }

  return match ? [...match.anyOf] : [...EMPTY];
}

export function canAccessPath(admin, pathname) {
  return canAny(admin, requiredPermissionsForPath(pathname));
}
