export const COOKIE_CONSENT_KEY = 'visit-zimbabwe:cookie-choice';

export function getConsent() {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(COOKIE_CONSENT_KEY);
  } catch (error) {
    return null;
  }
}

export function setConsent(value) {
  try {
    window.localStorage.setItem(COOKIE_CONSENT_KEY, value);
    window.dispatchEvent(new Event('visit-zimbabwe:consent-changed'));
  } catch (error) {
    // Storage can be unavailable; the banner still dismisses for this page.
  }
}

export function analyticsAllowed() {
  if (typeof window === 'undefined') return true;
  return getConsent() === 'all';
}
