'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');

const read = (relativePath) => fs.readFileSync(path.join(ROOT, relativePath), 'utf8');
const exists = (relativePath) => fs.existsSync(path.join(ROOT, relativePath));

const PAGES = [
  {
    html: 'index.html',
    md: 'index.html.md',
    url: 'https://veltroncars.com/index.html.md',
    source: 'https://veltroncars.com/'
  },
  {
    html: 'vision.html',
    md: 'vision.html.md',
    url: 'https://veltroncars.com/vision.html.md',
    source: 'https://veltroncars.com/vision.html'
  },
  {
    html: 'about.html',
    md: 'about.html.md',
    url: 'https://veltroncars.com/about.html.md',
    source: 'https://veltroncars.com/about.html'
  },
  {
    html: 'concepts.html',
    md: 'concepts.html.md',
    url: 'https://veltroncars.com/concepts.html.md',
    source: 'https://veltroncars.com/concepts.html'
  },
  {
    html: 'concept-v1-sportline.html',
    md: 'concept-v1-sportline.html.md',
    url: 'https://veltroncars.com/concept-v1-sportline.html.md',
    source: 'https://veltroncars.com/concept-v1-sportline.html'
  },
  {
    html: 'contact.html',
    md: 'contact.html.md',
    url: 'https://veltroncars.com/contact.html.md',
    source: 'https://veltroncars.com/contact.html'
  },
  {
    html: 'journal.html',
    md: 'journal.html.md',
    url: 'https://veltroncars.com/journal.html.md',
    source: 'https://veltroncars.com/journal.html'
  },
  {
    html: 'ai-lab/index.html',
    md: 'ai-lab/index.html.md',
    url: 'https://veltroncars.com/ai-lab/index.html.md',
    source: 'https://veltroncars.com/ai-lab/'
  },
  {
    html: 'for-ai/index.html',
    md: 'for-ai/index.html.md',
    url: 'https://veltroncars.com/for-ai/index.html.md',
    source: 'https://veltroncars.com/for-ai/'
  }
];

function markdownLinks(text) {
  return [...text.matchAll(/\]\((https:\/\/[^)\s]+)\)/g)].map((match) => match[1]);
}

function localPathFor(url) {
  const origin = 'https://veltroncars.com/';
  if (!url.startsWith(origin)) return null;

  let local = url.slice(origin.length).split('#')[0].split('?')[0];
  if (!local) local = 'index.html';
  if (local.endsWith('/')) local += 'index.html';
  return local;
}

test('llms.txt has one H1, a summary, sections, and resolvable absolute links', () => {
  assert.ok(exists('llms.txt'), 'llms.txt should exist at the site root');
  const llms = read('llms.txt');

  assert.equal((llms.match(/^# /gm) || []).length, 1, 'llms.txt must have exactly one H1');
  assert.ok(llms.startsWith('# Veltron Auto\n'), 'llms.txt must start with the site H1');
  assert.ok(llms.includes('\n> '), 'llms.txt needs a blockquote summary');
  assert.ok(llms.includes('Base URL: https://veltroncars.com/'), 'llms.txt should declare the base URL');
  assert.ok((llms.match(/^## /gm) || []).length >= 4, 'llms.txt should have at least four H2 sections');

  const links = markdownLinks(llms);
  assert.ok(links.length >= 8, 'llms.txt should point to the main pages');
  for (const link of links) {
    assert.ok(link.startsWith('https://'), `non-absolute link in llms.txt: ${link}`);
    const local = localPathFor(link);
    if (local) {
      assert.ok(exists(local), `llms.txt link does not resolve to a repo file: ${link}`);
    }
  }
});

test('every main page advertises its Markdown twin and the LLM guide', () => {
  for (const page of PAGES) {
    const html = read(page.html);
    assert.ok(
      html.includes(`rel="alternate" type="text/markdown" href="${page.url}"`),
      `${page.html} is missing rel="alternate" for ${page.url}`
    );
    assert.ok(
      html.includes('rel="describedby" href="https://veltroncars.com/llms.txt"'),
      `${page.html} is missing rel="describedby" for llms.txt`
    );
  }
});

test('Markdown twins are clean, dated, and traceable to their source page', () => {
  for (const page of PAGES) {
    assert.ok(exists(page.md), `${page.md} should exist`);
    const md = read(page.md);

    assert.ok(md.startsWith('# '), `${page.md} should start with an H1`);
    assert.ok(md.includes(`Source: ${page.source}`), `${page.md} should include its source URL`);
    assert.ok(md.includes('Last updated: 2026-12-11'), `${page.md} should include a review date`);
    assert.ok(
      !/<(script|style|div|span|nav|footer|header)\b/i.test(md),
      `${page.md} should not contain HTML chrome`
    );
  }
});

test('llms-full.txt contains every linked Markdown page', () => {
  assert.ok(exists('llms-full.txt'), 'llms-full.txt should exist');
  const full = read('llms-full.txt');
  assert.ok(full.includes('# Veltron Auto — Full Site Corpus'));

  for (const page of PAGES) {
    assert.ok(full.includes(`Source: ${page.source}`), `llms-full.txt is missing ${page.source}`);
  }
});

test('the /for-ai/ page is static, canonical, and parseable', () => {
  assert.ok(exists('for-ai/index.html'), '/for-ai/ page should exist');
  const html = read('for-ai/index.html');

  assert.ok(html.includes('<link rel="canonical" href="https://veltroncars.com/for-ai/">'));
  assert.ok(html.includes('name="robots" content="index, follow'));
  assert.ok(!html.includes('<script src='), 'the AI page should not load JavaScript');
  assert.ok(!html.includes('ai-chat-widget'), 'the AI page should not load the chat widget');
  assert.ok(!html.includes('noindex'), 'the AI page should remain indexable');

  for (const required of ['Boris Vlajnić', 'office@veltroncars.com', 'V1 SportLine', 'FAQPage', 'AboutPage']) {
    assert.ok(html.includes(required), `/for-ai/ page is missing ${required}`);
  }

  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.ok(blocks.length >= 1, '/for-ai/ should include JSON-LD');
  for (const block of blocks) {
    assert.doesNotThrow(() => JSON.parse(block[1]), '/for-ai/ contains invalid JSON-LD');
  }
});

test('sitemap, robots.txt, and .nojekyll are aligned with the AI layer', () => {
  const sitemap = read('sitemap.xml');
  assert.ok(sitemap.includes('<loc>https://veltroncars.com/for-ai/</loc>'), 'sitemap should include /for-ai/');
  assert.ok(sitemap.includes('<loc>https://veltroncars.com/ai-lab/</loc>'), 'sitemap should include the AI Lab');
  assert.ok(!sitemap.includes('construction.html'), 'noindex construction page should not be in the sitemap');

  const robots = read('robots.txt');
  assert.ok(robots.includes('https://veltroncars.com/llms.txt'), 'robots.txt should point to llms.txt');
  assert.ok(robots.includes('Allow: /'), 'robots.txt should keep the public site crawlable');

  assert.ok(exists('.nojekyll'), '.nojekyll should exist so Markdown files are served raw');
});

test('footer social links use the real profiles, not construction placeholders', () => {
  const pages = ['index.html', 'about.html', 'vision.html', 'concepts.html', 'concept-v1-sportline.html', 'contact.html', 'journal.html'];

  for (const page of pages) {
    const html = read(page);
    assert.ok(!html.includes('construction.html">LinkedIn'), `${page} still has a placeholder LinkedIn link`);
    assert.ok(!html.includes('construction.html">Instagram'), `${page} still has a placeholder Instagram link`);
    assert.ok(html.includes('https://www.linkedin.com/company/144162317/'), `${page} is missing the LinkedIn profile`);
    assert.ok(html.includes('https://www.instagram.com/veltroncars/'), `${page} is missing the Instagram profile`);
  }
});
