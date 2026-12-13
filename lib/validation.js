// Validation and sanitisation for the public contact endpoint.
//
// Everything the endpoint accepts is untrusted: it is interpolated into an
// outbound email, so the input has to be length-bounded, CRLF-stripped (header
// injection) and HTML-escaped (markup injection) before nodemailer sees it.

export const CONTACT_LIMITS = Object.freeze({
  name: 100,
  email: 254,
  subject: 150,
  message: 5000,
});

// Local part, then one or more domain labels ending in a >=2 char TLD.
// Rejects consecutive dots, leading/trailing dots and dotless domains.
const EMAIL_PATTERN = /^[^\s@]+@(?:[^\s@.]+[.])+[^\s@.]{2,}$/;
const HTML_ESCAPES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function normalizeText(value) {
  return typeof value === 'string' ? value.replace(/\r\n?/g, '\n').trim() : '';
}

// Collapse line breaks so the value cannot start a new mail header.
export function stripHeaderBreaks(value) {
  return normalizeText(value).replace(/[\r\n]+/g, ' ').trim();
}

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => HTML_ESCAPES[character]);
}

export function isValidEmail(value) {
  const email = normalizeText(value);
  return email.length > 0 && email.length <= CONTACT_LIMITS.email && EMAIL_PATTERN.test(email);
}

export function validateContactInput(input = {}) {
  const errors = {};

  const name = stripHeaderBreaks(input.name);
  const email = normalizeText(input.email).toLowerCase();
  const subject = stripHeaderBreaks(input.subject);
  const message = normalizeText(input.message);

  if (!name) {
    errors.name = 'Name is required';
  } else if (name.length > CONTACT_LIMITS.name) {
    errors.name = `Name must be ${CONTACT_LIMITS.name} characters or fewer`;
  }

  if (!email) {
    errors.email = 'Email is required';
  } else if (!isValidEmail(email)) {
    errors.email = 'Enter a valid email address';
  }

  if (!subject) {
    errors.subject = 'Subject is required';
  } else if (subject.length > CONTACT_LIMITS.subject) {
    errors.subject = `Subject must be ${CONTACT_LIMITS.subject} characters or fewer`;
  }

  if (!message) {
    errors.message = 'Message is required';
  } else if (message.length < 10) {
    errors.message = 'Message must be at least 10 characters';
  } else if (message.length > CONTACT_LIMITS.message) {
    errors.message = `Message must be ${CONTACT_LIMITS.message} characters or fewer`;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value: { name, email, subject, message },
  };
}

// Bots fill hidden fields; humans never see them.
export function isHoneypotFilled(body = {}) {
  return Boolean(normalizeText(body.company) || normalizeText(body.website));
}

// --- Newsletter -------------------------------------------------------------

export function validateNewsletterInput(input = {}) {
  const errors = {};
  const email = normalizeText(input.email).toLowerCase();

  if (!email) {
    errors.email = 'Email is required';
  } else if (!isValidEmail(email)) {
    errors.email = 'Enter a valid email address';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value: { email },
  };
}

// --- Tour booking inquiry ---------------------------------------------------

export const BOOKING_LIMITS = Object.freeze({
  name: 100,
  message: 1000,
  tourName: 150,
  tourUrl: 500,
  guestsMax: 30,
});

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function validateBookingInquiry(input = {}) {
  const errors = {};

  const name = stripHeaderBreaks(input.name);
  const email = normalizeText(input.email).toLowerCase();
  const guests = Number(input.guests);
  const startDate = normalizeText(input.startDate);
  const message = normalizeText(input.message);
  const tourName = stripHeaderBreaks(input.tourName);
  const tourSlug = stripHeaderBreaks(input.tourSlug);
  const tourUrl = normalizeText(input.tourUrl);

  if (!name) {
    errors.name = 'Name is required';
  } else if (name.length > BOOKING_LIMITS.name) {
    errors.name = `Name must be ${BOOKING_LIMITS.name} characters or fewer`;
  }

  if (!email) {
    errors.email = 'Email is required';
  } else if (!isValidEmail(email)) {
    errors.email = 'Enter a valid email address';
  }

  if (!Number.isInteger(guests) || guests < 1 || guests > BOOKING_LIMITS.guestsMax) {
    errors.guests = `Enter between 1 and ${BOOKING_LIMITS.guestsMax} visitors`;
  }

  if (!tourName) {
    errors.tourName = 'Tour is required';
  } else if (tourName.length > BOOKING_LIMITS.tourName) {
    errors.tourName = 'Tour name is too long';
  }

  if (startDate) {
    const parsed = new Date(`${startDate}T00:00:00Z`);

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(startDate) ||
      Number.isNaN(parsed.getTime()) ||
      parsed.toISOString().slice(0, 10) !== startDate
    ) {
      errors.startDate = 'Enter a valid date';
    } else if (startDate < todayIso()) {
      errors.startDate = 'Choose today or a future date';
    }
  }

  if (message.length > BOOKING_LIMITS.message) {
    errors.message = `Message must be ${BOOKING_LIMITS.message} characters or fewer`;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value: { name, email, guests, startDate, message, tourName, tourSlug, tourUrl },
  };
}
