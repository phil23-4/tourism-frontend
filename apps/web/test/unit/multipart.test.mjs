import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';

import { MultipartError, readMultipartFormData } from '../../lib/multipart.js';

async function makeRequest(form, { maxBytes } = {}) {
  const webRequest = new Request('http://localhost/upload', {
    method: 'POST',
    body: form,
  });
  const contentType = webRequest.headers.get('content-type');
  const buffer = Buffer.from(await webRequest.arrayBuffer());
  const req = Readable.from([buffer]);
  req.method = 'POST';
  req.headers = {
    'content-type': contentType,
    'content-length': String(buffer.length),
  };

  return readMultipartFormData(req, { maxBytes });
}

test('readMultipartFormData returns parsed fields and files', async () => {
  const form = new FormData();
  form.append('name', 'Tendai');
  form.append('photo', new Blob(['image-bytes'], { type: 'image/png' }), 'me.png');

  const parsed = await makeRequest(form);
  const photo = parsed.get('photo');

  assert.equal(parsed.get('name'), 'Tendai');
  assert.equal(photo.name, 'me.png');
  assert.equal(photo.type, 'image/png');
  assert.equal(await photo.text(), 'image-bytes');
});

test('readMultipartFormData rejects oversized and non-multipart requests', async () => {
  const form = new FormData();
  form.append('photo', new Blob(['0123456789'], { type: 'image/png' }), 'me.png');

  await assert.rejects(
    () => makeRequest(form, { maxBytes: 20 }),
    (error) => error instanceof MultipartError && error.status === 413
  );

  const req = Readable.from([Buffer.from('{}')]);
  req.headers = { 'content-type': 'application/json' };

  await assert.rejects(
    () => readMultipartFormData(req),
    (error) => error instanceof MultipartError && error.status === 415
  );
});
