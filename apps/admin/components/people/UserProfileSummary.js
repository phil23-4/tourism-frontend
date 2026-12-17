import { getUserProfile } from '../../lib/users';

function ProfileField({ label, children }) {
  const value =
    children === null || children === undefined || children === ''
      ? '—'
      : children;

  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-ink-muted">
        {label}
      </dt>
      <dd className="mt-1.5 text-sm leading-[22px] text-ink">
        {value}
      </dd>
    </div>
  );
}

export default function UserProfileSummary({ user }) {
  const profile = getUserProfile(user);

  if (!profile) {
    return (
      <p className="text-sm leading-[22px] text-ink-muted">
        No profile has been created for this person.
      </p>
    );
  }

  const info = profile.personal_info || {};
  const contact = profile.contact_details || {};
  const phone = contact.phone || {};
  const email = contact.email || {};
  const social = contact.social_media || {};
  const contacts = Array.isArray(profile.emergency_contacts)
    ? profile.emergency_contacts.filter(
        (contactEntry) =>
          contactEntry &&
          (contactEntry.name ||
            contactEntry.phone ||
            contactEntry.relationship ||
            contactEntry.notes)
      )
    : [];
  const name = [info.firstName, info.lastName]
    .filter((part) => typeof part === 'string' && part.trim())
    .join(' ');

  return (
    <div>
      <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <ProfileField label="Name">{name}</ProfileField>
        <ProfileField label="Age">
          {info.age === undefined || info.age === null || info.age === ''
            ? ''
            : info.age}
        </ProfileField>
        <ProfileField label="Mobile phone">{phone.mobile}</ProfileField>
        <ProfileField label="Work phone">{phone.work}</ProfileField>
        <ProfileField label="Personal email">{email.personal}</ProfileField>
        <ProfileField label="Work email">{email.work}</ProfileField>
        <ProfileField label="X">{social.x}</ProfileField>
        <ProfileField label="LinkedIn">{social.linkedin}</ProfileField>
      </dl>

      {contacts.length > 0 ? (
        <div className="mt-6 border-t border-line-soft pt-5">
          <h3 className="text-sm font-semibold text-ink">
            Emergency contacts
          </h3>
          <ul className="mt-3 space-y-3">
            {contacts.map((contactEntry, index) => (
              <li
                key={`${contactEntry.name || 'contact'}-${index}`}
                className="rounded-2xl border border-line-soft bg-surface-raised p-4"
              >
                <p className="text-sm font-medium text-ink">
                  {contactEntry.name || 'Unnamed contact'}
                  {contactEntry.relationship ? (
                    <span className="font-normal text-ink-muted">
                      {' '}
                      · {contactEntry.relationship}
                    </span>
                  ) : null}
                </p>
                {contactEntry.phone ? (
                  <p className="mt-1 text-[13px] leading-[18px] text-ink-soft">
                    {contactEntry.phone}
                  </p>
                ) : null}
                {contactEntry.notes ? (
                  <p className="mt-1 text-[13px] leading-[18px] text-ink-muted">
                    {contactEntry.notes}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
