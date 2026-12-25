// Mirror the API's password rule in one place so the browser, the BFF and the
// unit tests cannot drift apart.

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_BYTES = 72;

function passwordByteLength(password) {
  return new TextEncoder().encode(password).length;
}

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

  if (passwordByteLength(password) > PASSWORD_MAX_BYTES) {
    return {
      valid: false,
      message: `Use ${PASSWORD_MAX_BYTES} bytes or fewer for your password`,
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
