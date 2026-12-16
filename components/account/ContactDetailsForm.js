import { useEffect, useState } from 'react';
import { accountRequest } from '../../lib/account-client';
import FormMessage from './FormMessage';

function valuesFromProfile(profile) {
  const contact = profile?.contact_details || {};

  return {
    mobile: contact.phone?.mobile || '',
    workPhone: contact.phone?.work || '',
    personalEmail: contact.email?.personal || '',
    workEmail: contact.email?.work || '',
    x: contact.social_media?.x || '',
    linkedin: contact.social_media?.linkedin || '',
  };
}

export default function ContactDetailsForm({ profile, onUpdated }) {
  const [values, setValues] = useState(() => valuesFromProfile(profile));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    setValues(valuesFromProfile(profile));
  }, [profile]);

  const updateValue = (field, value) => {
    setValues((current) => ({ ...current, [field]: value }));
    setError('');
    setSuccess('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const payload = await accountRequest('/api/account/profile', {
        method: 'PATCH',
        body: {
          contact_details: {
            phone: {
              mobile: values.mobile,
              work: values.workPhone,
            },
            email: {
              personal: values.personalEmail,
              work: values.workEmail,
            },
            social_media: {
              x: values.x,
              linkedin: values.linkedin,
            },
          },
        },
      });

      if (payload?.profile) {
        onUpdated?.(payload.profile);
      }

      setSuccess('Your contact details have been saved.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="space-y-8">
        <fieldset>
          <legend className="text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-ink-muted">
            Phone
          </legend>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="contact-mobile" className="label">
                Mobile phone
              </label>
              <input
                id="contact-mobile"
                name="mobile"
                type="tel"
                autoComplete="tel"
                maxLength={40}
                className="field"
                value={values.mobile}
                onChange={(event) => updateValue('mobile', event.target.value)}
              />
            </div>

            <div>
              <label htmlFor="contact-work-phone" className="label">
                Work phone
              </label>
              <input
                id="contact-work-phone"
                name="workPhone"
                type="tel"
                autoComplete="off"
                maxLength={40}
                className="field"
                value={values.workPhone}
                onChange={(event) => updateValue('workPhone', event.target.value)}
              />
            </div>
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-ink-muted">
            Contact email
          </legend>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="contact-personal-email" className="label">
                Personal email
              </label>
              <input
                id="contact-personal-email"
                name="personalEmail"
                type="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                className="field"
                value={values.personalEmail}
                onChange={(event) => updateValue('personalEmail', event.target.value)}
              />
            </div>

            <div>
              <label htmlFor="contact-work-email" className="label">
                Work email
              </label>
              <input
                id="contact-work-email"
                name="workEmail"
                type="email"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                className="field"
                value={values.workEmail}
                onChange={(event) => updateValue('workEmail', event.target.value)}
              />
            </div>
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-ink-muted">
            Social profiles
          </legend>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="contact-x" className="label">
                X profile link
              </label>
              <input
                id="contact-x"
                name="x"
                type="url"
                inputMode="url"
                autoComplete="off"
                placeholder="https://x.com/your-handle"
                maxLength={300}
                className="field"
                value={values.x}
                onChange={(event) => updateValue('x', event.target.value)}
              />
            </div>

            <div>
              <label htmlFor="contact-linkedin" className="label">
                LinkedIn profile link
              </label>
              <input
                id="contact-linkedin"
                name="linkedin"
                type="url"
                inputMode="url"
                autoComplete="off"
                placeholder="https://www.linkedin.com/in/your-name"
                maxLength={300}
                className="field"
                value={values.linkedin}
                onChange={(event) => updateValue('linkedin', event.target.value)}
              />
            </div>
          </div>
        </fieldset>
      </div>

      <p className="mt-4 text-xs leading-5 text-ink-muted">
        These details are private to your account and are not shown publicly.
      </p>

      <div className="mt-6">
        <button type="submit" className="btn-dark" disabled={saving} aria-busy={saving}>
          {saving ? 'Saving…' : 'Save contact details'}
        </button>
      </div>

      <FormMessage error={error} success={success} />
    </form>
  );
}
