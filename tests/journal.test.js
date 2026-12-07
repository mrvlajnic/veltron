'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const journal = fs.readFileSync(path.join(ROOT, 'journal.html'), 'utf8');

test('journal cards do not put article slugs into executable inline handlers', () => {
  assert.ok(!journal.includes('onclick="openArticle('), 'no inline onclick on journal cards');
  assert.ok(journal.includes('data-slug="${slug}"'), 'slug is stored in an escaped data attribute');
  assert.ok(journal.includes("card.getAttribute('data-slug')"), 'delegated listener reads the slug safely');
});

test('journal escapes and validates article metadata', () => {
  assert.ok(journal.includes('const slug = escapeHtml(article.slug'), 'slug is escaped');
  assert.ok(journal.includes('safeImageUrl(article.cover_image'), 'cover image URL is validated');
  assert.ok(journal.includes('.replace(/\'/g, "&#39;")'), 'escapeHtml also escapes apostrophes');
});

test('journal sanitizes article HTML before innerHTML', () => {
  assert.ok(journal.includes('function sanitizeArticleHtml'), 'sanitizer exists');
  assert.ok(journal.includes('innerHTML = sanitizeArticleHtml(bodyContent)'), 'sanitizer is applied');
  assert.ok(journal.includes('ALLOWED_ARTICLE_TAGS'), 'tag allowlist exists');
  assert.ok(journal.includes('ALLOWED_ARTICLE_ATTRS'), 'attribute allowlist exists');
});
