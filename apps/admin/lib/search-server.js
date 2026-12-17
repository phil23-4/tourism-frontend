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

export async function searchAdmin(session, input = {}) {
  const validation = validateSearchQuery(input);

  if (!validation.valid) throw validationError(validation.errors);

  const query = validation.value.q;
  const limit = SEARCH_FETCH_LIMIT;
  const fetch = (path, key) => loadList(session, path, key);
  const [
    users,
    bookings,
    reviews,
    destinations,
    attractions,
    tours,
    payments,
    payouts,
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
