// Announcement inbox helpers shared by the account BFF routes and the inbox UI.
//
// The API owns delivery, cursor encoding and unread counts. The browser only
// needs to validate its own query string, apply an optimistic read and report
// the server's reconciled state back to the account navigation.

export const ANNOUNCEMENT_UNREAD_EVENT = 'visit-zimbabwe:announcements-unread';

export const ANNOUNCEMENT_PAGE_SIZE = 10;
export const ANNOUNCEMENT_MAX_LIMIT = 50;
export const ANNOUNCEMENT_CURSOR_MAX_LENGTH = 512;

function firstValue(value) {
  return Array.isArray(value) ? value[0] : value;
}

// Only forward the two query parameters the API accepts, in the shape it
// expects. An invalid cursor is rejected locally with the same problem the API
// would report, instead of making a doomed upstream request.
export function validateAnnouncementListQuery(query = {}) {
  const raw = query && typeof query === 'object' ? query : {};
  const errors = {};
  const value = {};

  const cursorValue = firstValue(raw.cursor);
  if (cursorValue !== undefined && cursorValue !== null) {
    if (typeof cursorValue !== 'string') {
      errors.cursor = 'Invalid inbox cursor.';
    } else {
      const cursor = cursorValue.trim();
      if (cursor.length > ANNOUNCEMENT_CURSOR_MAX_LENGTH) {
        errors.cursor = 'Invalid inbox cursor.';
      } else if (cursor) {
        value.cursor = cursor;
      }
    }
  }

  const limitValue = firstValue(raw.limit);
  if (limitValue !== undefined && limitValue !== null && limitValue !== '') {
    const limit = Number(limitValue);
    if (
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > ANNOUNCEMENT_MAX_LIMIT
    ) {
      errors.limit = `Limit must be between 1 and ${ANNOUNCEMENT_MAX_LIMIT}.`;
    } else {
      value.limit = limit;
    }
  }

  return { valid: Object.keys(errors).length === 0, errors, value };
}

export function filterAnnouncementQuery(value = {}) {
  const params = new URLSearchParams();
  if (value.cursor) params.set('cursor', value.cursor);
  if (value.limit !== undefined) params.set('limit', String(value.limit));
  const search = params.toString();
  return search ? `?${search}` : '';
}

// Optimistically stamp a delivery as read. Matching on either id keeps this
// safe if a caller only has the delivery id (the inbox list has both).
export function setAnnouncementReadAt(items = [], announcementId, readAt) {
  const stamp = readAt || new Date().toISOString();

  return items.map((item) => {
    if (!item) return item;
    if (item.announcementId !== announcementId && item.id !== announcementId) {
      return item;
    }
    return { ...item, readAt: stamp };
  });
}

// Replace an optimistic item with the delivery returned by the API so the
// server's readAt (and any other field) wins.
export function replaceAnnouncementDelivery(items = [], delivery) {
  if (!delivery || (!delivery.id && !delivery.announcementId)) return items;

  return items.map((item) => {
    if (!item) return item;
    if (item.id === delivery.id) return { ...item, ...delivery };
    if (
      delivery.announcementId &&
      item.announcementId === delivery.announcementId
    ) {
      return { ...item, ...delivery };
    }
    return item;
  });
}

function normaliseCount(unreadCount) {
  const value = Number(unreadCount);
  return Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0;
}

// Let the shared account navigation follow inbox reads without coupling the
// two components together.
export function notifyAnnouncementUnread(unreadCount) {
  if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') {
    return;
  }

  window.dispatchEvent(
    new CustomEvent(ANNOUNCEMENT_UNREAD_EVENT, {
      detail: { unreadCount: normaliseCount(unreadCount) },
    })
  );
}

export function readAnnouncementUnreadEvent(event) {
  return normaliseCount(event?.detail?.unreadCount);
}

export function formatAnnouncementDate(value, { time = false } = {}) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  try {
    return date.toLocaleString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      ...(time ? { hour: '2-digit', minute: '2-digit' } : {}),
    });
  } catch (error) {
    return '';
  }
}
