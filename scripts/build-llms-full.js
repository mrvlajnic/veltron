// Build llms-full.txt from the Markdown page versions.
// Usage: npm run build:llms

'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');

const FILES = [
  'index.html.md',
  'vision.html.md',
  'about.html.md',
  'concepts.html.md',
  'concept-v1-sportline.html.md',
  'contact.html.md',
  'journal.html.md',
  'ai-lab/index.html.md',
  'for-ai/index.html.md'
];

const header = `# Veltron Auto — Full Site Corpus

> Veltron Auto (also known as Veltron Cars and Veltron Automotive) is an independent automotive design and R&D studio based in Belgrade, Serbia. It develops vehicle concepts centered on emotional aerodynamics, V-Force propulsion, and the SkyUI driver interface.

Base URL: https://veltroncars.com/
Last reviewed: 2026-12-11

This file combines the Markdown versions of the main Veltron Auto pages linked from llms.txt. Each section starts with its source URL and is safe to quote with attribution.

`;

const parts = FILES.map((file) => {
  const body = fs.readFileSync(path.join(ROOT, file), 'utf8').trim();
  return `\n\n---\n\n${body}\n`;
});

fs.writeFileSync(path.join(ROOT, 'llms-full.txt'), header + parts.join(''), 'utf8');
console.log(`Wrote llms-full.txt from ${FILES.length} Markdown pages.`);
