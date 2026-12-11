# AI discoverability and agent-readable content

**Last reviewed:** 2026-12-11

This document describes the machine-readable layer added to `veltroncars.com`.
It is separate from classic SEO: the HTML pages remain the canonical pages for
Google and Bing, while AI agents get a curated index and clean Markdown copies.

## Why this exists

The site is static HTML on GitHub Pages. It cannot detect AI user-agents or serve
different content per crawler. Instead of redirects or cloaking, the site publishes
the same information in formats that agents can read efficiently:

- `/llms.txt` — curated index for LLM agents.
- `/llms-full.txt` — all main pages in one Markdown corpus.
- `*.html.md` — a clean Markdown version of each main page.
- `/for-ai/` — a no-JavaScript page with verified facts, FAQ, and citation guidance.

Every main HTML page advertises its Markdown twin and the LLM guide:

```html
<link rel="alternate" type="text/markdown" href="https://veltroncars.com/vision.html.md" title="Markdown version">
<link rel="describedby" href="https://veltroncars.com/llms.txt" title="LLM site guide">
```

`rel="describedby"` and the Markdown alternate are the discovery relations from
the current llms.txt proposal (v2.1). `llms-full.txt` is a community convention,
not part of the core proposal.

## Current files

| File | Role |
|---|---|
| `llms.txt` | Curated index. One H1, blockquote summary, H2 sections with absolute links. |
| `llms-full.txt` | Generated corpus of all Markdown twins. |
| `for-ai/index.html` | Static, indexable facts page. No preloader, no chat widget, no JavaScript. |
| `for-ai/for-ai.css` | Scoped styles for the AI page. |
| `index.html.md` | Home Markdown twin. |
| `vision.html.md` | Vision Markdown twin. |
| `about.html.md` | Founder Markdown twin. |
| `concepts.html.md` | Concepts overview Markdown twin. |
| `concept-v1-sportline.html.md` | V1 SportLine Markdown twin. |
| `contact.html.md` | Contact Markdown twin. |
| `journal.html.md` | Legacy journal page Markdown twin. |
| `ai-lab/index.html.md` | AI Lab Markdown twin. |
| `for-ai/index.html.md` | AI page Markdown twin. |
| `scripts/build-llms-full.js` | Regenerates `llms-full.txt` from the twins. |
| `tests/ai-discovery.test.js` | Checks the whole layer on every `npm test`. |

`.nojekyll` is present so GitHub Pages serves the `.md` files as raw static files.

## Updating the content

1. Edit the HTML page as usual.
2. Update the matching `*.html.md` file with the same facts.
3. Run `npm run build:llms` to regenerate `llms-full.txt`.
4. Run `npm test`.
5. If the page was added or removed, update:
   - `llms.txt`
   - the `PAGES` list in `tests/ai-discovery.test.js`
   - `scripts/build-llms-full.js`
   - the page lists in `/for-ai/index.html` and `/for-ai/index.html.md`
6. Update `Last updated` in the changed Markdown files and the `dateModified` in
   `/for-ai/` JSON-LD.

Do not auto-scrape the HTML into Markdown. The twins are curated to remove
navigation, footers, preloader markup, and chat-widget noise.

## Verification

Local:

```powershell
npm test
npm run build:llms
```

After deployment:

```powershell
curl.exe -I https://veltroncars.com/llms.txt
curl.exe -I https://veltroncars.com/llms-full.txt
curl.exe -I https://veltroncars.com/vision.html.md
curl.exe -I https://veltroncars.com/for-ai/
curl.exe -I https://veltroncars.com/ai-lab/index.html.md
```

Expected: `200 OK` for each. `.txt` and `.md` files may be served as
`text/plain` or `text/markdown`; both are readable by agents.

Then:

- Validate the sitemap and robots file.
- Run the Rich Results Test on `/for-ai/`.
- Open `/for-ai/` with JavaScript disabled.
- Use Lighthouse's agentic-browsing audit, which looks for `llms.txt`.

## AI crawler policy

`robots.txt` keeps the whole public site crawlable, including AI crawlers. The
site is a public brand site and wants accurate citations. If the policy changes,
edit `robots.txt` explicitly; do not block `Googlebot`, which powers Search.

`llms.txt` is guidance, not access control. It does not grant or deny training
rights. Google has stated that Search and its generative AI features do not use
`llms.txt`; the file is useful for agents and developer tools, not a ranking lever.

## Optional: Cloudflare Markdown for Agents

If the domain is later proxied through Cloudflare on a plan that supports
**Markdown for Agents**, agents can request `Accept: text/markdown` and receive
converted Markdown for any HTML URL. That would complement, not replace, the
static twins. The current DNS runbook keeps GitHub Pages and Render on DNS-only,
so this is not active today.

## Optional: journal subdomain

The live journal at `journal.veltroncars.com` is served by Render. A dedicated
`journal.veltroncars.com/llms.txt` could be added later if the journal backend
exposes a stable public route for it.
