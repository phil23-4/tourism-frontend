import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import ProfileAvatar from './ProfileAvatar';
import FormMessage from './FormMessage';
import { accountRequest } from '../../lib/account-client';

const MAX_BYTES = 4 * 1024 * 1024;
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

export default function ProfilePhotoForm({ profile, name, onUpdated }) {
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!file) {
      setPreview('');
      return undefined;
    }

    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const handleFileChange = (event) => {
    const next = event.target.files?.[0] || null;
    setError('');
    setSuccess('');

    if (!next) {
      setFile(null);
      return;
    }

    if (!ACCEPTED_TYPES.includes(next.type)) {
      setError('Choose a JPEG, PNG, GIF or WebP image.');
      setFile(null);
      event.target.value = '';
      return;
    }

    if (next.size > MAX_BYTES) {
      setError('Choose a photo that is 4 MB or smaller.');
      setFile(null);
      event.target.value = '';
      return;
    }

    setFile(next);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    if (!file) {
      setError('Choose a photo first.');
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

    const body = new FormData();
    body.append('photo', file);

    try {
      const payload = await accountRequest('/api/account/photo', {
        method: 'POST',
        body,
      });

      if (payload?.profile) onUpdated?.(payload.profile);

      setFile(null);
      if (inputRef.current) inputRef.current.value = '';
      setSuccess('Your profile photo has been updated.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="flex flex-wrap items-center gap-5">
        {preview ? (
          <span className="relative inline-flex h-16 w-16 shrink-0 overflow-hidden rounded-full bg-ink-muted">
            <Image
              src={preview}
              alt="Selected profile photo preview"
              fill
              unoptimized
              sizes="64px"
              className="object-cover"
            />
          </span>
        ) : (
          <ProfileAvatar name={name} photoUrl={profile?.photo?.url || ''} size="lg" />
        )}

        <div className="min-w-0 flex-1">
          <label htmlFor="profile-photo" className="label">
            Choose a photo
          </label>
          <input
            ref={inputRef}
            id="profile-photo"
            name="photo"
            type="file"
            accept={ACCEPTED_TYPES.join(',')}
            onChange={handleFileChange}
            className="block w-full cursor-pointer rounded-xl border border-[#dedad2] bg-white text-sm text-ink-soft file:mr-4 file:cursor-pointer file:border-0 file:bg-[#f3f1eb] file:px-4 file:py-2.5 file:text-sm file:font-medium file:text-ink hover:file:bg-[#ece9e2]"
            aria-describedby="profile-photo-hint"
          />
          <p id="profile-photo-hint" className="mt-2 text-xs leading-5 text-ink-muted">
            JPEG, PNG, GIF or WebP, up to 4 MB. A new photo replaces the current
            one.
          </p>
        </div>

        <button
          type="submit"
          className="btn-dark self-end"
          disabled={saving || !file}
          aria-busy={saving}
        >
          {saving ? 'Uploading…' : 'Upload photo'}
        </button>
      </div>

      <FormMessage error={error} success={success} />
    </form>
  );
}
