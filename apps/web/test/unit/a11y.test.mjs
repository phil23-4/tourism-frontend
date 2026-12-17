import test from 'node:test';
import assert from 'node:assert/strict';

import { auditHtml } from '../../lib/a11y.js';

const GOOD = `<!DOCTYPE html><html lang="en"><head>
  <title>Attractions | Visit Zimbabwe</title>
  <meta name="description" content="Browse attractions" />
</head><body>
  <a href="#main">Skip</a>
  <h1>Attractions</h1>
  <img src="/a.jpg" alt="Victoria Falls" />
  <a href="/tours"><img src="/b.jpg" alt="Tours" /></a>
  <button type="button" aria-label="Open menu"><svg></svg></button>
  <button type="button">Search</button>
</body></html>`;

test('auditHtml passes a clean page', () => {
  assert.deepEqual(auditHtml(GOOD), []);
});

test('auditHtml flags missing lang, title, description and h1', () => {
  const issues = auditHtml('<html><head></head><body><p>Hi</p></body></html>');
  assert.ok(issues.some((issue) => issue.includes('<html lang>')));
  assert.ok(issues.some((issue) => issue.includes('<title>')));
  assert.ok(issues.some((issue) => issue.includes('meta description')));
  assert.ok(issues.some((issue) => issue.includes('<h1>')));
});

test('auditHtml flags multiple h1 elements', () => {
  const issues = auditHtml(
    '<html lang="en"><head><title>t</title><meta name="description" content="d" /></head><body><h1>a</h1><h1>b</h1></body></html>'
  );
  assert.ok(issues.some((issue) => issue.includes('exactly one <h1>, found 2')));
});

test('auditHtml flags images without alt and dead links', () => {
  const issues = auditHtml(
    '<html lang="en"><head><title>t</title><meta name="description" content="d" /></head><body><h1>a</h1><img src="/x.jpg" /><a href="#">click</a></body></html>'
  );
  assert.ok(issues.some((issue) => issue.includes('without alt')));
  assert.ok(issues.some((issue) => issue.includes('href="#"')));
});

test('auditHtml flags zoom blocking viewports', () => {
  const issues = auditHtml(
    '<html lang="en"><head><title>t</title><meta name="description" content="d" /><meta name="viewport" content="width=device-width, user-scalable=no" /></head><body><h1>a</h1></body></html>'
  );
  assert.ok(issues.some((issue) => issue.includes('blocks zoom')));
});

test('auditHtml flags links and buttons without accessible names', () => {
  const issues = auditHtml(
    '<html lang="en"><head><title>t</title><meta name="description" content="d" /></head><body><h1>a</h1><a href="/x"><svg></svg></a><button type="button"><svg></svg></button></body></html>'
  );
  assert.ok(issues.some((issue) => issue.includes('link(s) without accessible text')));
  assert.ok(issues.some((issue) => issue.includes('button(s) without accessible text')));
});

test('auditHtml accepts sr-only text and image alt as link names', () => {
  const issues = auditHtml(
    '<html lang="en"><head><title>t</title><meta name="description" content="d" /></head><body><h1>a</h1><a href="/x"><span class="sr-only">Home</span><svg></svg></a><a href="/y"><img src="/i.jpg" alt="Tours" /></a></body></html>'
  );
  assert.deepEqual(issues, []);
});
