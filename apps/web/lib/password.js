// Mirror the API's password rule in one place so the browser, the BFF and the
// unit tests cannot drift apart.

export const PASSWORD_MIN_LENGTH = 8;

export function validateNewPassword(password) {
  if (typeof password !== 'string' || password.length === 0) {
    return { valid: false, message: 'Enter a password' };
  }

  if (password.length < PASSWORD_MIN_LENGTH) {
    return {
      valid: false,
      message: 'Use at least 8 characters for your password',
    };
  }

  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return {
      valid: false,
      message: 'Include at least one letter and one number',
    };
  }

  return { valid: true, message: '' };
}
