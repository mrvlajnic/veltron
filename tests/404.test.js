'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, '404.html'), 'utf8');

test('404 page is branded, noindex, and uses root-relative assets', () => {
  assert.ok(html.includes('<title>404 — Page Not Found | Veltron Auto</title>'));
  assert.ok(html.includes('<meta name="robots" content="noindex, follow">'));

  for (const asset of ['/Assets/css/styles.css', '/Assets/css/404.css', '/script.js', '/Assets/img/favicon.ico']) {
    assert.ok(html.includes(asset), `404.html is missing root-relative asset ${asset}`);
  }

  assert.ok(!html.includes('href="Assets/'), '404.html must not use relative asset paths');
  assert.ok(!html.includes('src="script.js"'), '404.html must use a root-relative script path');
});

test('404 page has recovery links, navigation, and the broken car icon', () => {
  for (const link of ['/index.html', '/concepts.html', '/vision.html', '/about.html', '/contact.html', '/for-ai/']) {
    assert.ok(html.includes(`href="${link}"`), `404.html is missing recovery link ${link}`);
  }

  assert.ok(html.includes('id="hamburger"'), '404.html should keep the site navigation');
  assert.ok(html.includes('id="nav-links"'), '404.html should keep the site navigation list');
  assert.ok(html.includes('broken-car-title'), '404.html should include the accessible broken-car icon');
  assert.ok(html.includes('class="error-smoke"'), '404.html should include the smoke accent');
  assert.ok(html.includes('This road leads nowhere.'), '404.html should include the 404 headline');
});

test('404 page is not listed in the sitemap', () => {
  const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
  assert.ok(!sitemap.includes('404.html'), '404.html must not be in the sitemap');
});
