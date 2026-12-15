import test from 'node:test';
import assert from 'node:assert/strict';

import {
  absoluteUrl,
  buildRobots,
  buildSitemap,
  escapeXml,
  summarize,
} from '../../lib/seo.js';

const SITE = 'https://example.com';

test('absoluteUrl joins paths and leaves absolute URLs alone', () => {
  assert.equal(absoluteUrl('/attractions', SITE), 'https://example.com/attractions');
  assert.equal(absoluteUrl('tours', SITE), 'https://example.com/tours');
  assert.equal(absoluteUrl('', SITE), SITE);
  assert.equal(absoluteUrl('https://cdn.example.net/a.jpg', SITE), 'https://cdn.example.net/a.jpg');
});

test('summarize strips markup and truncates', () => {
  assert.equal(summarize('<p>Hello <b>world</b></p>'), 'Hello world');
  assert.equal(summarize('  a   b  '), 'a b');
  assert.equal(summarize('abcdef', 4), 'abc…');
  assert.equal(summarize(null), '');
});

test('escapeXml neutralises the five XML entities', () => {
  assert.equal(escapeXml(`<a href="x">Tom & Jerry's</a>`),
    '&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&apos;s&lt;/a&gt;');
});

test('buildSitemap includes static, attraction and tour URLs', () => {
  const xml = buildSitemap({
    siteUrl: SITE,
    attractions: [{ slug: 'victoria-falls', updatedAt: '2026-12-01T10:00:00.000Z' }],
    tours: [{ slug: 'zambezi-sunset-cruise' }],
  });

  assert.match(xml, /^<\?xml version="1.0" encoding="UTF-8"\?>/);
  assert.match(xml, /<urlset xmlns="http:\/\/www.sitemaps.org\/schemas\/sitemap\/0.9">/);
  assert.ok(xml.includes('<loc>https://example.com/attractions</loc>'));
  assert.ok(xml.includes('<loc>https://example.com/attractions/victoria-falls</loc>'));
  assert.ok(xml.includes('<loc>https://example.com/tours/zambezi-sunset-cruise</loc>'));
  assert.ok(xml.includes('<lastmod>2026-12-01</lastmod>'));
  assert.ok(!xml.includes('/login'));
});

test('buildSitemap ignores records without a slug and escapes values', () => {
  const xml = buildSitemap({
    siteUrl: SITE,
    attractions: [{ slug: 'a&b' }, { name: 'missing slug' }],
    tours: [],
  });

  assert.ok(xml.includes('/attractions/a&amp;b'));
  assert.ok(!xml.includes('undefined'));
});

test('buildRobots disallows private routes and advertises the sitemap', () => {
  const robots = buildRobots({ siteUrl: SITE });

  assert.match(robots, /User-agent: \*/);
  assert.match(robots, /Disallow: \/api\//);
  assert.match(robots, /Disallow: \/login/);
  assert.match(robots, /Disallow: \/profile/);
  assert.match(robots, /Disallow: \/admin\//);
  assert.match(robots, /Disallow: \/saved/);
  assert.match(robots, /Sitemap: https:\/\/example.com\/sitemap\.xml/);
});
