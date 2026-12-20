import { readMultipartFormData, MultipartError } from '../../../lib/multipart.js';
import { createServerSession } from '../../../lib/server-session.js';
import { sendAccountError } from '../../../lib/server-account.js';
import {
  allowMethods,
  requireSameOrigin,
  sendUnauthorized,
} from '../../../lib/server-bff.js';

export const config = {
  api: {
    bodyParser: false,
  },
};

const MAX_FILE_BYTES = 4 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
]);

function uploadError(res, message, status = 400) {
  return res.status(status).json({ ok: false, message });
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (!allowMethods(req, res, ['POST'])) return;
  if (!requireSameOrigin(req, res)) return;

  let form;

  try {
    form = await readMultipartFormData(req, { maxBytes: MAX_FILE_BYTES + 64 * 1024 });
  } catch (error) {
    if (error instanceof MultipartError) {
      return uploadError(res, error.message, error.status);
    }

    return uploadError(res, 'Could not read the uploaded photo');
  }

  const photo = form.get('photo');

  if (!photo || typeof photo === 'string') {
    return uploadError(res, 'Choose a photo to upload');
  }

  if (!ALLOWED_TYPES.has(photo.type)) {
    return uploadError(res, 'Upload a JPEG, PNG, GIF or WebP image', 415);
  }

  if (photo.size === 0) {
    return uploadError(res, 'The selected photo is empty');
  }

  if (photo.size > MAX_FILE_BYTES) {
    return uploadError(res, 'Photos must be 4 MB or smaller', 413);
  }

  const session = createServerSession(req, res);
  const createForm = () => {
    const outgoing = new FormData();
    outgoing.append('photo', photo, photo.name || 'profile.jpg');
    return outgoing;
  };

  try {
    let profile;

    try {
      const result = await session.request('/v1/profiles/me', {
        method: 'PATCH',
        body: createForm(),
      });

      if (!result.ok) return sendUnauthorized(res, result.errorCode);
      profile = result.data?.data || null;
    } catch (error) {
      // A user who saved no profile fields yet has no profile record to patch.
      if (error?.status !== 404) throw error;

      const created = await session.request('/v1/profiles', {
        method: 'POST',
        body: createForm(),
      });

      if (!created.ok) return sendUnauthorized(res, created.errorCode);
      profile = created.data?.newProfile || null;
    }

    if (!profile) {
      throw new Error('The API returned an unexpected profile response');
    }

    return res.status(200).json({ ok: true, profile });
  } catch (error) {
    return sendAccountError(
      res,
      error,
      'We could not upload your photo. Please try again.'
    );
  }
}
