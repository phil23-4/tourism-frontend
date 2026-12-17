import nodemailer from 'nodemailer';

// Shared SMTP transport for the contact and booking-inquiry endpoints.

export const REQUIRED_EMAIL_VARS = [
  'SMTP_HOST',
  'SMTP_USER',
  'SMTP_PASS',
  'SMTP_FROM',
  'CONTACT_EMAIL',
];

export function getMissingEmailConfig() {
  return REQUIRED_EMAIL_VARS.filter((key) => !process.env[key]);
}

export function isEmailConfigured() {
  return getMissingEmailConfig().length === 0;
}

function createTransport() {
  const port = Number(process.env.SMTP_PORT || 465);

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    // Implicit TLS on 465, STARTTLS on 587/25.
    secure: port === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
}

export async function sendMail({ subject, text, html, replyTo }) {
  const missing = getMissingEmailConfig();

  if (missing.length > 0) {
    const error = new Error('Email is not configured');
    error.code = 'EMAIL_NOT_CONFIGURED';
    error.missing = missing;
    throw error;
  }

  return createTransport().sendMail({
    from: process.env.SMTP_FROM,
    to: process.env.CONTACT_EMAIL,
    replyTo,
    subject,
    text,
    html,
  });
}
