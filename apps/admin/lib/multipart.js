// Minimal bounded multipart reader for admin Pages API routes.
//
// Next's JSON body parser does not understand multipart/form-data, so upload
// routes disable it and hand us the raw request stream. Node's built-in
// Response parses the multipart body without adding a runtime dependency.

export class MultipartError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = 'MultipartError';
    this.status = status;
  }
}

export async function readMultipartFormData(req, { maxBytes = 6 * 1024 * 1024 } = {}) {
  const contentType = req?.headers?.['content-type'] || '';

  if (!contentType.toLowerCase().startsWith('multipart/form-data')) {
    throw new MultipartError('Expected a multipart form upload', 415);
  }

  const declaredLength = Number(req?.headers?.['content-length']);

  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    throw new MultipartError('Upload is too large', 413);
  }

  const chunks = [];
  let total = 0;

  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buffer.length;

    if (total > maxBytes) {
      throw new MultipartError('Upload is too large', 413);
    }

    chunks.push(buffer);
  }

  try {
    return await new Response(Buffer.concat(chunks), {
      headers: { 'content-type': contentType },
    }).formData();
  } catch (error) {
    throw new MultipartError('Could not read the uploaded file', 400);
  }
}
