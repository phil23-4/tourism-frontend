// Server-side global admin search.
//
// The public API does not expose a cross-collection search endpoint, so this
// BFF fans out to the existing admin list endpoints, indexes the first 100
// records from each workspace, and ranks title matches above field matches.

import { AdminBffError, callAdminApi } from './admin-bff.js';
import {
  bookingStatusLabel,
  getBookingReference,
} from './bookings.js';
import {
  getPaymentReference,
  getPayoutReference,
  paymentProviderLabel,
  paymentStatusLabel,
  payoutProviderLabel,
  payoutStatusLabel,
} from './finance.js';
import {
  SEARCH_FETCH_LIMIT,
  SEARCH_GROUPS,
  SEARCH_GROUP_LIMIT,
  searchMatchScore,
  truncateSearchText,
  validateSearchQuery,
} from './search.js';
import {
  roleLabel,
  userDisplayName,
} from './users.js';
import {
  supportCategoryLabel,
  supportPriorityLabel,
  supportRequesterEmail,
  supportRequesterName,
  supportStatusLabel,
  supportTicketReference,
} from './support.js';
import {
  notificationChannelLabel,
  notificationStatusLabel,
  notificationTypeLabel,
} from './notification-outbox.js';
import {
  notificationTemplateChannelLabel,
  notificationTemplateStatusLabel,
} from './notification-templates.js';
import { announcementStatusLabel } from './announcements-admin.js';
import {
  promoCodeStatus,
  promoCodeStatusLabel,
} from './promo-codes.js';
import {
  giftCardRecipientLabel,
  giftCardStatusLabel,
} from './gift-cards.js';
import {
  exceptionCodeLabel,
  exceptionStatusLabel,
  normalizeReconciliationException,
  normalizeReconciliationRun,
  reconciliationProviderLabel,
  runStatusLabel,
} from './reconciliation.js';
import {
  invoiceStatusLabel,
  invoiceUserLabel,
  normalizeInvoice,
} from './invoices.js';
import {
  exportFormatLabel,
  exportKindLabel,
  exportStatusLabel,
  normalizeExportJob,
} from './exports.js';
import {
  normalizeWebhookEvent,
  webhookProviderLabel,
  webhookStatusLabel,
} from './webhooks.js';
import { jobStatusLabel } from './jobs.js';
import { reportLabel } from './reports.js';

function validationError(errors) {
  return new AdminBffError(
    Object.values(errors || {})[0] || 'Check the request and try again.',
    400,
    'VALIDATION_ERROR',
    errors
  );
}

function relationId(value) {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object') {
    return String(value.id || value._id || '');
  }
  return '';
}

function idSuffix(id) {
  return String(id || '')
    .slice(-8)
    .toUpperCase();
}

async function loadList(session, path, key) {
  try {
    const data = await callAdminApi(session, path);
    const pageData = data?.[key];

    if (!pageData || !Array.isArray(pageData.results)) return null;
    return pageData.results;
  } catch (error) {
    if (error?.status === 401) throw error;
    return null;
  }
}

async function loadArray(session, path, key) {
  try {
    const data = await callAdminApi(session, path);
    return Array.isArray(data?.[key]) ? data[key] : null;
  } catch (error) {
    if (error?.status === 401) throw error;
    return null;
  }
}

function rankItems(query, items) {
  const scored = items
    .map((item, index) => ({
      ...item,
      score: searchMatchScore(query, item.title, item.values),
      index,
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index);

  return {
    total: scored.length,
    results: scored
      .slice(0, SEARCH_GROUP_LIMIT)
      .map(({ values, score, index, ...item }) => item),
  };
}

function userItem(user) {
  return {
    id: user.id,
    type: 'user',
    title: userDisplayName(user) || 'Person',
    subtitle: [user.email, roleLabel(user.role)].filter(Boolean).join(' · '),
    values: [user.username, user.email, user.role, user.profile],
  };
}

function bookingItem(booking, userMap, tourMap) {
  const user =
    booking.user && typeof booking.user === 'object'
      ? booking.user
      : userMap.get(String(booking.user || ''));
  const tour =
    booking.tour && typeof booking.tour === 'object'
      ? booking.tour
      : tourMap.get(relationId(booking.tour));
  const traveller = user ? userDisplayName(user) : '';
  const tourName = tour?.name || '';
  const reference = getBookingReference(booking);

  return {
    id: booking.id,
    type: 'booking',
    title: `Booking ${reference || idSuffix(booking.id)}`,
    subtitle: [
      bookingStatusLabel(booking.status),
      traveller,
      tourName,
    ]
      .filter(Boolean)
      .join(' · '),
    values: [
      booking.id,
      reference,
      booking.status,
      booking.paymentStatus,
      booking.notes,
      traveller,
      tourName,
      booking.user,
      relationId(booking.tour),
    ],
  };
}

function reviewItem(review, userMap, tourMap, attractionMap) {
  const user =
    review.user && typeof review.user === 'object'
      ? review.user
      : userMap.get(relationId(review.user));
  const author = user ? userDisplayName(user) : '';
  const isTour = Boolean(review.tour);
  const target = isTour
    ? tourMap.get(relationId(review.tour))
    : attractionMap.get(relationId(review.attraction));
  const targetName = target
    ? target.name || target.attractionName || ''
    : '';
  const title =
    truncateSearchText(review.review, 70) ||
    `Review ${idSuffix(review.id)}`;

  return {
    id: review.id,
    type: 'review',
    title,
    subtitle: [
      targetName,
      review.rating ? `${review.rating}/5` : '',
      author,
    ]
      .filter(Boolean)
      .join(' · '),
    values: [
      review.id,
      review.review,
      review.rating,
      review.status,
      author,
      targetName,
      review.tour,
      review.attraction,
      review.user,
    ],
  };
}

function destinationItem(destination) {
  return {
    id: destination.id,
    type: 'destination',
    title: destination.name || 'Destination',
    subtitle: truncateSearchText(
      destination.summary ||
        destination.description ||
        destination.slug,
      90
    ),
    values: [
      destination.name,
      destination.slug,
      destination.summary,
      destination.description,
      destination.keywords,
    ],
  };
}

function attractionItem(attraction, destinationMap) {
  const destination =
    attraction.destination && typeof attraction.destination === 'object'
      ? attraction.destination
      : destinationMap.get(relationId(attraction.destination));
  const destinationName = destination?.name || '';

  return {
    id: attraction.id,
    type: 'attraction',
    title:
      attraction.attractionName ||
      attraction.altName ||
      'Attraction',
    subtitle:
      [attraction.category, destinationName]
        .filter(Boolean)
        .join(' · ') ||
      truncateSearchText(attraction.summary || attraction.slug, 90),
    values: [
      attraction.attractionName,
      attraction.altName,
      attraction.category,
      attraction.slug,
      attraction.summary,
      attraction.description,
      destinationName,
      relationId(attraction.destination),
    ],
  };
}

function tourItem(tour, attractionMap) {
  const attraction =
    tour.attraction && typeof tour.attraction === 'object'
      ? tour.attraction
      : attractionMap.get(relationId(tour.attraction));
  const attractionName =
    attraction?.attractionName || attraction?.name || '';

  return {
    id: tour.id,
    type: 'tour',
    title: tour.name || 'Tour',
    subtitle:
      [tour.category, tour.difficulty, attractionName]
        .filter(Boolean)
        .join(' · ') ||
      truncateSearchText(tour.summary || tour.slug, 90),
    values: [
      tour.name,
      tour.category,
      tour.difficulty,
      tour.slug,
      tour.summary,
      tour.description,
      attractionName,
      relationId(tour.attraction),
    ],
  };
}

function paymentItem(payment, userMap, tourMap) {
  const user =
    payment.user && typeof payment.user === 'object'
      ? payment.user
      : userMap.get(relationId(payment.user));
  const traveller = user ? userDisplayName(user) : '';
  const booking =
    payment.booking && typeof payment.booking === 'object'
      ? payment.booking
      : null;
  const tour = tourMap.get(relationId(booking?.tour));
  const tourName = tour?.name || '';
  const reference = getPaymentReference(payment);

  return {
    id: payment.id,
    type: 'payment',
    title: `Payment ${reference || idSuffix(payment.id)}`,
    subtitle: [
      traveller,
      paymentProviderLabel(payment.provider),
      paymentStatusLabel(payment.status),
    ]
      .filter(Boolean)
      .join(' · '),
    values: [
      payment.id,
      payment.reference,
      payment.provider,
      payment.method,
      payment.status,
      payment.providerPaymentId,
      payment.providerReference,
      payment.amountMinor,
      payment.currency,
      traveller,
      tourName,
      payment.user,
      relationId(booking?.tour),
      relationId(booking?.id || booking),
    ],
  };
}

function payoutItem(payout, userMap) {
  const recipient =
    payout.recipient && typeof payout.recipient === 'object'
      ? payout.recipient
      : userMap.get(relationId(payout.recipient));
  const recipientName = recipient ? userDisplayName(recipient) : '';
  const reference = getPayoutReference(payout);

  return {
    id: payout.id,
    type: 'payout',
    title: `Payout ${reference || idSuffix(payout.id)}`,
    subtitle: [
      recipientName,
      payoutProviderLabel(payout.provider),
      payoutStatusLabel(payout.status),
    ]
      .filter(Boolean)
      .join(' · '),
    values: [
      payout.id,
      payout.reference,
      payout.provider,
      payout.status,
      payout.providerTransferId,
      payout.referenceNote,
      payout.notes,
      payout.amountMinor,
      payout.currency,
      recipientName,
      payout.recipient,
      relationId(payout.booking),
    ],
  };
}


function supportTicketItem(ticket) {
  const id = relationId(ticket);
  const reference = supportTicketReference(ticket);
  const requester = supportRequesterName(ticket);
  const email = supportRequesterEmail(ticket);

  return {
    id,
    type: 'support_ticket',
    title:
      truncateSearchText(ticket.subject, 80) ||
      `Support ticket ${reference || idSuffix(id)}`,
    subtitle: [
      reference,
      requester,
      email,
      supportStatusLabel(ticket.status),
      supportCategoryLabel(ticket.category),
    ]
      .filter(Boolean)
      .join(' · '),
    values: [
      id,
      ticket.reference,
      ticket.subject,
      ticket.status,
      ticket.category,
      ticket.priority,
      ticket.source,
      requester,
      email,
      ticket.requester,
      ticket.user,
    ],
  };
}

function notificationItem(notification) {
  const id = relationId(notification);

  return {
    id,
    type: 'notification',
    title: `${notificationTypeLabel(notification.type) || 'Notification'} notification`,
    subtitle: [
      notification.recipient,
      notificationChannelLabel(notification.channel),
      notificationStatusLabel(notification.status),
    ]
      .filter(Boolean)
      .join(' · '),
    values: [
      id,
      notification.type,
      notification.recipient,
      notification.channel,
      notification.template,
      notification.status,
      notification.lastError,
      notification.user,
      notification.booking,
      notification.dedupeKey,
    ],
  };
}

function notificationTemplateItem(template) {
  const id = relationId(template);

  return {
    id,
    type: 'notification_template',
    title:
      truncateSearchText(template.subject, 80) ||
      template.key ||
      'Notification template',
    subtitle: [
      template.key,
      notificationTemplateChannelLabel(template.channel),
      template.locale,
      template.version ? `v${template.version}` : '',
      notificationTemplateStatusLabel(template.status),
    ]
      .filter(Boolean)
      .join(' · '),
    values: [
      id,
      template.key,
      template.subject,
      template.channel,
      template.locale,
      template.status,
      template.description,
      template.publishedAt,
    ],
  };
}

function announcementItem(announcement) {
  const id = relationId(announcement);

  return {
    id,
    type: 'announcement',
    title:
      truncateSearchText(announcement.title, 80) ||
      'Untitled announcement',
    subtitle: [
      announcementStatusLabel(announcement.status),
      truncateSearchText(announcement.body, 90),
    ]
      .filter(Boolean)
      .join(' · '),
    values: [
      id,
      announcement.title,
      announcement.body,
      announcement.status,
      announcement.audience,
      announcement.lastError,
    ],
  };
}

function promoCodeItem(promoCode) {
  const id = relationId(promoCode);
  const code = typeof promoCode.code === 'string' ? promoCode.code : '';
  const status = promoCodeStatus(promoCode);

  return {
    id,
    type: 'promo_code',
    title: `Promo code ${code || idSuffix(id)}`,
    subtitle: [
      promoCode.description,
      promoCodeStatusLabel(status),
    ]
      .filter(Boolean)
      .join(' · '),
    values: [
      id,
      code,
      promoCode.description,
      promoCode.discountType,
      promoCode.value,
      promoCode.currency,
      promoCode.appliesToTours,
      promoCode.active,
      status,
    ],
    href: '/finance/promo-codes',
  };
}

function giftCardItem(giftCard) {
  const id = relationId(giftCard);
  const code = typeof giftCard.code === 'string' ? giftCard.code : '';

  return {
    id,
    type: 'gift_card',
    title: `Gift card ${code || idSuffix(id)}`,
    subtitle: [
      giftCardRecipientLabel(giftCard),
      giftCardStatusLabel(giftCard.status),
      giftCard.currency,
    ]
      .filter(Boolean)
      .join(' · '),
    values: [
      id,
      code,
      giftCard.status,
      giftCard.currency,
      giftCard.recipientName,
      giftCard.recipientEmail,
      giftCard.purchaserName,
      giftCard.purchaserEmail,
      giftCard.balanceMinor,
      giftCard.initialAmountMinor,
    ],
  };
}

function reconciliationRunItem(raw) {
  const run = normalizeReconciliationRun(raw);
  const id = run.id || relationId(raw);
  const reportId = run.reportId || relationId(raw?.report);
  const href = reportId
    ? `/finance/reconciliation?tab=runs&report=${encodeURIComponent(reportId)}`
    : '/finance/reconciliation?tab=runs';

  return {
    id,
    type: 'reconciliation_run',
    title: `Reconciliation run ${idSuffix(id)}`,
    subtitle: [
      reconciliationProviderLabel(run.provider),
      runStatusLabel(run.status),
      run.periodStart && run.periodEnd ? 'Period covered' : '',
    ]
      .filter(Boolean)
      .join(' · '),
    values: [
      id,
      reportId,
      run.provider,
      run.status,
      run.periodStart,
      run.periodEnd,
      run.error,
      run.totals,
    ],
    href,
  };
}

function reconciliationExceptionItem(raw) {
  const exception = normalizeReconciliationException(raw);
  const id = exception.id || relationId(raw);
  const runId = exception.runId || relationId(raw?.run);
  const label =
    exceptionCodeLabel(exception.code) ||
    exception.description ||
    `Exception ${idSuffix(id)}`;
  const href = runId
    ? `/finance/reconciliation?tab=exceptions&run=${encodeURIComponent(runId)}`
    : '/finance/reconciliation?tab=exceptions';

  return {
    id,
    type: 'reconciliation_exception',
    title: truncateSearchText(`Reconciliation: ${label}`, 90),
    subtitle: [
      reconciliationProviderLabel(exception.provider),
      exceptionStatusLabel(exception.status),
      truncateSearchText(exception.description, 80),
    ]
      .filter(Boolean)
      .join(' · '),
    values: [
      id,
      exception.code,
      exception.type,
      exception.status,
      exception.description,
      exception.provider,
      exception.providerTransactionId,
      exception.paymentId,
      exception.refundId,
      exception.payoutId,
      runId,
      exception.reportId,
    ],
    href,
  };
}

function invoiceItem(raw) {
  const invoice = normalizeInvoice(raw);
  const id = invoice.id || relationId(raw);

  return {
    id,
    type: 'invoice',
    title: `Invoice ${invoice.invoiceNumber || idSuffix(id)}`,
    subtitle: [
      invoiceUserLabel(invoice),
      invoiceStatusLabel(invoice.status),
      invoice.currency,
    ]
      .filter(Boolean)
      .join(' · '),
    values: [
      id,
      invoice.invoiceNumber,
      invoice.status,
      invoice.currency,
      invoice.totalMinor,
      invoice.balanceMinor,
      invoice.billingName,
      invoice.billingEmail,
      invoice.user,
      invoice.booking,
    ],
  };
}

function roleItem(role) {
  const key = typeof role.key === 'string' ? role.key : '';
  const id = key || relationId(role);

  return {
    id,
    type: 'role',
    title: role.name || roleLabel(key),
    subtitle: [
      key,
      role.isSystem ? 'System role' : 'Custom role',
      role.description,
    ]
      .filter(Boolean)
      .join(' · '),
    values: [key, role.name, role.description, role.permissions, role.label],
    href: '/roles',
  };
}

function exportJobItem(raw) {
  const job = normalizeExportJob(raw);
  const id = job.id || relationId(raw);

  return {
    id,
    type: 'export_job',
    title: `Export ${exportKindLabel(job.kind)}`,
    subtitle: [
      exportStatusLabel(job.status),
      exportFormatLabel(job.format),
      job.fileName,
      job.error,
    ]
      .filter(Boolean)
      .join(' · '),
    values: [
      id,
      job.kind,
      job.format,
      job.status,
      job.fileName,
      job.error,
      job.requestedBy,
      job.requestId,
    ],
  };
}

function webhookEventItem(raw) {
  const event = normalizeWebhookEvent(raw);
  const id = event.id || relationId(raw);

  return {
    id,
    type: 'webhook_event',
    title: `Webhook ${event.type || 'event'}`,
    subtitle: [
      webhookProviderLabel(event.provider),
      webhookStatusLabel(event.status),
      event.eventId,
    ]
      .filter(Boolean)
      .join(' · '),
    values: [
      id,
      event.provider,
      event.eventId,
      event.type,
      event.status,
      event.attempts,
      event.error,
      event.payment,
    ],
  };
}

function reportItem(report) {
  const key = typeof report.key === 'string' ? report.key : '';

  return {
    id: key,
    type: 'report',
    title: report.label || reportLabel(key) || 'Report',
    subtitle: truncateSearchText(report.description, 100),
    values: [key, report.label, report.description, report.version],
    href: key ? `/reports?report=${encodeURIComponent(key)}` : '/reports',
  };
}

function reportViewItem(view) {
  const id = relationId(view);
  const reportKey = typeof view.reportKey === 'string' ? view.reportKey : '';
  const href = reportKey
    ? `/reports?report=${encodeURIComponent(reportKey)}`
    : '/reports';

  return {
    id,
    type: 'report_view',
    title: truncateSearchText(view.name, 80) || 'Saved report view',
    subtitle: [
      reportLabel(reportKey),
      view.isDefault ? 'Default view' : 'Saved view',
    ]
      .filter(Boolean)
      .join(' · '),
    values: [
      id,
      view.name,
      reportKey,
      view.parameters,
      view.definitionVersion,
      view.isDefault,
    ],
    href,
  };
}

function jobItem(job) {
  const name = typeof job.name === 'string' ? job.name : relationId(job);

  return {
    id: name,
    type: 'job',
    title: name || 'Scheduled job',
    subtitle: [
      job.description,
      jobStatusLabel(job.status),
    ]
      .filter(Boolean)
      .join(' · '),
    values: [
      name,
      job.description,
      job.status,
      job.lastError,
      job.expectedIntervalSeconds,
    ],
  };
}

export async function searchAdmin(session, input = {}) {
  const validation = validateSearchQuery(input);

  if (!validation.valid) throw validationError(validation.errors);

  const query = validation.value.q;
  const limit = SEARCH_FETCH_LIMIT;
  const fetch = (path, key) => loadList(session, path, key);
  const fetchArray = (path, key) => loadArray(session, path, key);
  const [
    users,
    bookings,
    reviews,
    destinations,
    attractions,
    tours,
    payments,
    payouts,
    supportTickets,
    notifications,
    notificationTemplates,
    announcements,
    promoCodes,
    giftCards,
    reconciliationRuns,
    reconciliationExceptions,
    invoices,
    roles,
    exports,
    webhooks,
    reports,
    reportViews,
    jobs,
  ] = await Promise.all([
    fetch(
      `/v1/users?page=1&limit=${limit}&sortBy=username:asc`,
      'users'
    ),
    fetch(
      `/v1/bookings?page=1&limit=${limit}&sortBy=createdAt:desc`,
      'bookings'
    ),
    fetch(
      `/v1/reviews?page=1&limit=${limit}&sortBy=-createdAt&includeHidden=true`,
      'review'
    ),
    fetch(
      `/v1/destinations?page=1&limit=${limit}&sortBy=name:asc`,
      'destinations'
    ),
    fetch(
      `/v1/attractions?page=1&limit=${limit}&sortBy=attractionName:asc`,
      'attractions'
    ),
    fetch(
      `/v1/tours?page=1&limit=${limit}&sortBy=name:asc`,
      'tour'
    ),
    fetch(
      `/v1/payments?page=1&limit=${limit}&sortBy=createdAt:desc`,
      'payments'
    ),
    fetch(
      `/v1/payouts?page=1&limit=${limit}&sortBy=createdAt:desc`,
      'payouts'
    ),
    fetch(
      `/v1/admin/support-tickets?page=1&limit=${limit}`,
      'tickets'
    ),
    fetch(
      `/v1/admin/notification-outbox?page=1&limit=${limit}`,
      'notifications'
    ),
    fetch(
      `/v1/admin/notification-templates?page=1&limit=${limit}`,
      'templates'
    ),
    fetch(
      `/v1/admin/announcements?page=1&limit=${limit}`,
      'announcements'
    ),
    fetch(
      `/v1/admin/promo-codes?page=1&limit=${limit}`,
      'promoCodes'
    ),
    fetch(
      `/v1/admin/gift-cards?page=1&limit=${limit}`,
      'giftCards'
    ),
    fetch(
      `/v1/admin/reconciliation/runs?page=1&limit=${limit}`,
      'runs'
    ),
    fetch(
      `/v1/admin/reconciliation/exceptions?page=1&limit=${limit}`,
      'exceptions'
    ),
    fetch(
      `/v1/admin/invoices?page=1&limit=${limit}`,
      'invoices'
    ),
    fetchArray('/v1/admin/roles', 'roles'),
    fetch(
      `/v1/admin/exports?page=1&limit=${limit}`,
      'exports'
    ),
    fetch(
      `/v1/admin/webhooks?page=1&limit=${limit}`,
      'webhookEvents'
    ),
    fetchArray('/v1/admin/reports', 'reports'),
    fetchArray('/v1/admin/report-views', 'views'),
    fetchArray('/v1/admin/jobs', 'jobs'),
  ]);

  if (
    [
      users,
      bookings,
      reviews,
      destinations,
      attractions,
      tours,
      payments,
      payouts,
      supportTickets,
      notifications,
      notificationTemplates,
      announcements,
      promoCodes,
      giftCards,
      reconciliationRuns,
      reconciliationExceptions,
      invoices,
      roles,
      exports,
      webhooks,
      reports,
      reportViews,
      jobs,
    ].every((result) => result === null)
  ) {
    throw new AdminBffError(
      'The search service is unavailable. Please try again.',
      502
    );
  }

  const userList = users || [];
  const destinationList = destinations || [];
  const attractionList = attractions || [];
  const tourList = tours || [];
  const userMap = new Map(
    userList.map((user) => [String(user.id), user])
  );
  const destinationMap = new Map(
    destinationList.map((destination) => [
      String(destination.id),
      destination,
    ])
  );
  const attractionMap = new Map(
    attractionList.map((attraction) => [
      String(attraction.id),
      attraction,
    ])
  );
  const tourMap = new Map(
    tourList.map((tour) => [String(tour.id), tour])
  );

  const itemsByType = {
    user: userList.map(userItem),
    booking: (bookings || []).map((booking) =>
      bookingItem(booking, userMap, tourMap)
    ),
    review: (reviews || []).map((review) =>
      reviewItem(review, userMap, tourMap, attractionMap)
    ),
    destination: destinationList.map(destinationItem),
    attraction: attractionList.map((attraction) =>
      attractionItem(attraction, destinationMap)
    ),
    tour: tourList.map((tour) => tourItem(tour, attractionMap)),
    payment: (payments || []).map((payment) =>
      paymentItem(payment, userMap, tourMap)
    ),
    payout: (payouts || []).map((payout) =>
      payoutItem(payout, userMap)
    ),
    support_ticket: (supportTickets || []).map(supportTicketItem),
    notification: (notifications || []).map(notificationItem),
    notification_template: (notificationTemplates || []).map(
      notificationTemplateItem
    ),
    announcement: (announcements || []).map(announcementItem),
    promo_code: (promoCodes || []).map(promoCodeItem),
    gift_card: (giftCards || []).map(giftCardItem),
    reconciliation_run: (reconciliationRuns || []).map(
      reconciliationRunItem
    ),
    reconciliation_exception: (reconciliationExceptions || []).map(
      reconciliationExceptionItem
    ),
    invoice: (invoices || []).map(invoiceItem),
    role: (roles || []).map(roleItem),
    export_job: (exports || []).map(exportJobItem),
    webhook_event: (webhooks || []).map(webhookEventItem),
    report: (reports || []).map(reportItem),
    report_view: (reportViews || []).map(reportViewItem),
    job: (jobs || []).map(jobItem),
  };

  const groups = SEARCH_GROUPS.map((group) => {
    const ranked = rankItems(query, itemsByType[group.type] || []);
    return {
      type: group.type,
      label: group.label,
      total: ranked.total,
      results: ranked.results,
    };
  }).filter((group) => group.results.length > 0);

  return {
    query,
    groups,
    totalResults: groups.reduce(
      (total, group) => total + group.total,
      0
    ),
  };
}
