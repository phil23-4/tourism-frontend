// Validation and normalisation for the account BFF routes.
//
// Everything here is pure so the same rules can be covered by unit tests and
// reused by the profile page forms.

import { validateNewPassword } from './password.js';
import { isValidEmail, normalizeText } from './validation.js';

const LIMITS = Object.freeze({
  name: 80,
  phone: 40,
  social: 300,
});

export function validateAccountInput(input = {}) {
  const errors = {};
  const username = normalizeText(input.username);

  if (!username) {
    errors.username = 'Username is required';
  } else if (username.length < 3 || username.length > 30) {
    errors.username = 'Use between 3 and 30 characters for your username';
  }

  if (Object.prototype.hasOwnProperty.call(input, 'email')) {
    errors.email =
      'Use the verified email-change form to change your sign-in email';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value: { username },
  };
}

export function validateEmailChangeRequest(input = {}) {
  const errors = {};
  const newEmail = normalizeText(input.newEmail).toLowerCase();
  const currentPassword =
    typeof input.currentPassword === 'string' ? input.currentPassword : '';
  const mfaCode = normalizeText(input.mfaCode);
  const value = {};

  if (!newEmail) {
    errors.newEmail = 'Enter the new email address';
  } else if (newEmail.length > 254) {
    errors.newEmail = 'Email must be 254 characters or fewer';
  } else if (!isValidEmail(newEmail)) {
    errors.newEmail = 'Enter a valid email address';
  } else {
    value.newEmail = newEmail;
  }

  if (!currentPassword) {
    errors.currentPassword = 'Enter your current password';
  } else {
    value.currentPassword = currentPassword;
  }

  if (mfaCode.length > 64) {
    errors.mfaCode = 'Authentication codes must be 64 characters or fewer';
  } else if (mfaCode) {
    value.mfaCode = mfaCode;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value,
  };
}

function boundedText(value, key, label, limit, errors) {
  const text = normalizeText(value);

  if (!text) return undefined;

  if (text.length > limit) {
    errors[key] = `${label} must be ${limit} characters or fewer`;
    return undefined;
  }

  return text;
}

export function validateProfileInput(input = {}) {
  const errors = {};
  const value = {};
  const hasPersonal = Object.prototype.hasOwnProperty.call(input, 'personal_info');
  const hasContact = Object.prototype.hasOwnProperty.call(input, 'contact_details');
  const hasEmergency = Object.prototype.hasOwnProperty.call(
    input,
    'emergency_contacts'
  );

  if (hasPersonal) {
    const source =
      input.personal_info && typeof input.personal_info === 'object'
        ? input.personal_info
        : {};
    const personal = {};
    const firstName = boundedText(
      source.firstName,
      'firstName',
      'First name',
      LIMITS.name,
      errors
    );
    const lastName = boundedText(
      source.lastName,
      'lastName',
      'Last name',
      LIMITS.name,
      errors
    );

    if (firstName) personal.firstName = firstName;
    if (lastName) personal.lastName = lastName;

    if (source.age !== undefined && source.age !== null && source.age !== '') {
      const age = Number(source.age);

      if (!Number.isInteger(age) || age < 0 || age > 150) {
        errors.age = 'Enter an age between 0 and 150';
      } else {
        personal.age = age;
      }
    }

    value.personal_info = personal;
  }

  if (hasContact) {
    const source =
      input.contact_details && typeof input.contact_details === 'object'
        ? input.contact_details
        : {};
    const contact = {};

    const phoneSource =
      source.phone && typeof source.phone === 'object' ? source.phone : {};
    const phone = {};
    const mobile = boundedText(
      phoneSource.mobile,
      'mobile',
      'Mobile phone',
      LIMITS.phone,
      errors
    );
    const workPhone = boundedText(
      phoneSource.work,
      'workPhone',
      'Work phone',
      LIMITS.phone,
      errors
    );

    if (mobile) phone.mobile = mobile;
    if (workPhone) phone.work = workPhone;
    if (Object.keys(phone).length > 0) contact.phone = phone;

    const emailSource =
      source.email && typeof source.email === 'object' ? source.email : {};
    const emails = {};
    const personalEmail = normalizeText(emailSource.personal).toLowerCase();
    const workEmail = normalizeText(emailSource.work).toLowerCase();

    if (personalEmail) {
      if (!isValidEmail(personalEmail)) {
        errors.personalEmail = 'Enter a valid personal email address';
      } else {
        emails.personal = personalEmail;
      }
    }

    if (workEmail) {
      if (!isValidEmail(workEmail)) {
        errors.workEmail = 'Enter a valid work email address';
      } else {
        emails.work = workEmail;
      }
    }

    if (Object.keys(emails).length > 0) contact.email = emails;

    const socialSource =
      source.social_media && typeof source.social_media === 'object'
        ? source.social_media
        : {};
    const social = {};
    const x = boundedText(
      socialSource.x,
      'x',
      'X profile link',
      LIMITS.social,
      errors
    );
    const linkedin = boundedText(
      socialSource.linkedin,
      'linkedin',
      'LinkedIn profile link',
      LIMITS.social,
      errors
    );

    if (x) social.x = x;
    if (linkedin) social.linkedin = linkedin;
    if (Object.keys(social).length > 0) contact.social_media = social;

    value.contact_details = contact;
  }

  if (hasEmergency) {
    if (!Array.isArray(input.emergency_contacts)) {
      errors.emergency_contacts = 'Emergency contacts must be a list';
    } else if (input.emergency_contacts.length > 5) {
      errors.emergency_contacts = 'Add up to 5 emergency contacts';
    } else {
      value.emergency_contacts = input.emergency_contacts
        .map((entry) => {
          const source = entry && typeof entry === 'object' ? entry : {};
          const name = boundedText(
            source.name,
            'emergencyName',
            'Emergency contact name',
            LIMITS.name,
            errors
          );
          const relationship = boundedText(
            source.relationship,
            'emergencyRelationship',
            'Relationship',
            LIMITS.name,
            errors
          );
          const phone = boundedText(
            source.phone,
            'emergencyPhone',
            'Emergency contact phone',
            LIMITS.phone,
            errors
          );
          const notes = boundedText(
            source.notes,
            'emergencyNotes',
            'Emergency contact notes',
            500,
            errors
          );
          const contact = {};

          if (name) contact.name = name;
          if (relationship) contact.relationship = relationship;
          if (phone) contact.phone = phone;
          if (notes) contact.notes = notes;

          if (Object.keys(contact).length > 0 && !contact.name) {
            errors.emergencyName =
              'Enter a name for each emergency contact, or remove the blank entry';
          }

          return contact;
        })
        .filter((contact) => Object.keys(contact).length > 0);
    }
  }

  if (!hasPersonal && !hasContact && !hasEmergency) {
    errors.form = 'Nothing to update';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value,
  };
}

export function validatePasswordChange(input = {}) {
  const errors = {};
  const currentPassword =
    typeof input.currentPassword === 'string' ? input.currentPassword : '';
  const password = typeof input.password === 'string' ? input.password : '';

  if (!currentPassword) {
    errors.currentPassword = 'Enter your current password';
  }

  if (!password) {
    errors.password = 'Enter a new password';
  } else {
    const passwordResult = validateNewPassword(password);

    if (!passwordResult.valid) {
      errors.password = passwordResult.message.replace(
        /your password$/,
        'your new password'
      );
    } else if (password === currentPassword) {
      errors.password = 'Choose a password that is different from your current one';
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value: { currentPassword, password },
  };
}
