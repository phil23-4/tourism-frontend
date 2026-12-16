import { useEffect, useRef, useState } from 'react';
import { accountRequest } from '../../lib/account-client';
import FormMessage from './FormMessage';

const EMPTY_CONTACT = {
  name: '',
  relationship: '',
  phone: '',
  notes: '',
};

function rowsFromProfile(profile) {
  const contacts = Array.isArray(profile?.emergency_contacts)
    ? profile.emergency_contacts
    : [];

  return contacts.map((contact, index) => ({
    key: `saved-${index}`,
    name: contact.name || '',
    relationship: contact.relationship || '',
    phone: contact.phone || '',
    notes: contact.notes || '',
  }));
}

function isBlank(contact) {
  return !contact.name && !contact.relationship && !contact.phone && !contact.notes;
}

export default function EmergencyContactsForm({ profile, onUpdated }) {
  const nextKey = useRef(1);
  const [rows, setRows] = useState(() => rowsFromProfile(profile));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    setRows(rowsFromProfile(profile));
  }, [profile]);

  const updateRow = (index, field, value) => {
    setRows((current) =>
      current.map((row, rowIndex) =>
        rowIndex === index ? { ...row, [field]: value } : row
      )
    );
    setError('');
    setSuccess('');
  };

  const addRow = () => {
    if (rows.length >= 5) return;
    setRows((current) => [
      ...current,
      { ...EMPTY_CONTACT, key: `new-${nextKey.current++}` },
    ]);
    setError('');
    setSuccess('');
  };

  const removeRow = (index) => {
    setRows((current) => current.filter((_, rowIndex) => rowIndex !== index));
    setError('');
    setSuccess('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    const contacts = rows
      .filter((row) => !isBlank(row))
      .map((row) => ({
        name: row.name,
        relationship: row.relationship,
        phone: row.phone,
        notes: row.notes,
      }));

    if (contacts.some((contact) => !contact.name.trim())) {
      setError('Add a name for each emergency contact, or remove the blank entry.');
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const payload = await accountRequest('/api/account/profile', {
        method: 'PATCH',
        body: { emergency_contacts: contacts },
      });

      if (payload?.profile) {
        onUpdated?.(payload.profile);
        setRows(rowsFromProfile(payload.profile));
      }

      setSuccess('Your emergency contacts have been saved.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="space-y-5">
        {rows.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[#dedad2] bg-[#fbfaf8] px-4 py-5 text-sm leading-6 text-ink-muted">
            No emergency contacts saved. Add someone we can contact if there is
            an emergency during a trip.
          </p>
        ) : null}

        {rows.map((row, index) => (
          <fieldset
            key={row.key}
            className="rounded-2xl border border-[#ebe8e1] bg-[#fbfaf8] p-4 sm:p-5"
          >
            <legend className="px-1 text-sm font-semibold text-ink">
              Emergency contact {index + 1}
            </legend>

            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor={`emergency-name-${row.key}`} className="label">
                  Name
                </label>
                <input
                  id={`emergency-name-${row.key}`}
                  type="text"
                  autoComplete="off"
                  maxLength={80}
                  className="field"
                  value={row.name}
                  onChange={(event) => updateRow(index, 'name', event.target.value)}
                />
              </div>

              <div>
                <label htmlFor={`emergency-relationship-${row.key}`} className="label">
                  Relationship
                </label>
                <input
                  id={`emergency-relationship-${row.key}`}
                  type="text"
                  autoComplete="off"
                  maxLength={80}
                  placeholder="e.g. Partner, parent, friend"
                  className="field"
                  value={row.relationship}
                  onChange={(event) =>
                    updateRow(index, 'relationship', event.target.value)
                  }
                />
              </div>

              <div>
                <label htmlFor={`emergency-phone-${row.key}`} className="label">
                  Phone
                </label>
                <input
                  id={`emergency-phone-${row.key}`}
                  type="tel"
                  autoComplete="off"
                  maxLength={40}
                  className="field"
                  value={row.phone}
                  onChange={(event) => updateRow(index, 'phone', event.target.value)}
                />
              </div>

              <div>
                <label htmlFor={`emergency-notes-${row.key}`} className="label">
                  Notes
                </label>
                <input
                  id={`emergency-notes-${row.key}`}
                  type="text"
                  autoComplete="off"
                  maxLength={500}
                  placeholder="Optional, e.g. speaks Shona"
                  className="field"
                  value={row.notes}
                  onChange={(event) => updateRow(index, 'notes', event.target.value)}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => removeRow(index)}
              className="mt-4 text-sm font-medium text-red-700 underline-offset-4 hover:underline"
            >
              Remove contact
            </button>
          </fieldset>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={addRow}
          className="btn-outline"
          disabled={rows.length >= 5}
        >
          Add emergency contact
        </button>
      </div>

      <p className="mt-4 text-xs leading-5 text-ink-muted">
        These details stay private and are shown only to you. Add up to five
        contacts.
      </p>

      <div className="mt-6">
        <button type="submit" className="btn-dark" disabled={saving} aria-busy={saving}>
          {saving ? 'Saving…' : 'Save emergency contacts'}
        </button>
      </div>

      <FormMessage error={error} success={success} />
    </form>
  );
}
