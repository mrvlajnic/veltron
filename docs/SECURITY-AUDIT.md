# Security & console audit — veltroncars.com

**Date:** 2026-12-07
**Scope:** the static site in this repo, the AI Lab Express app in `server/`, the live
`https://veltroncars.com` deployment, and the live AI Lab API. The contact/journal/admin
backend lives in the separate `mrvlajnic/veltron-backend` repo and is only covered where this
site consumes its responses.
**Method:** served the repo locally (`python -m http.server` on 3000 and 5173), started the
Express app on 5000, loaded every page in Chrome via DevTools, exercised the chat widget,
AI Lab chat, and journal reader, then checked live headers, CORS, DNS/TLS, dependencies, and
tracked files for secrets.

## Summary

| # | Severity | Finding | Status |
|---|---|---|---|
| 1 | **High** | Stored DOM XSS in `journal.html` via journal API fields (`slug`, `cover_image`, article HTML) | **Fixed** (client hardening) |
| 2 | **High** | `body-parser` 1.20.8 and `qs` 6.16.0 have known DoS CVEs; parse happens before rate limiting | **Fixed** (`npm audit fix`) |
| 3 | Medium | No HSTS/CSP/X-Frame-Options/Referrer-Policy/Permissions-Policy on GitHub Pages | Remaining (hosting limitation) |
| 4 | Medium | Local-dev CORS mismatch: README uses port 3000, backend only allows 5000/5173 | **Fixed** |
| 5 | Medium | Rate-limit trust-proxy and AI cost-abuse exposure need verification/hardening | Standalone hardened; verify production |
| 6 | Low | `VeltronV1.html` missing title + favicon → only live console error | **Fixed** |
| 7 | Low | Journal reader has an empty `src` → hidden broken image | **Fixed** |
| 8 | Low | `X-Powered-By: Express` on the standalone API | **Fixed** |
| 9 | Low | GitHub Pages sends `Access-Control-Allow-Origin: *`; Render API sends `Allow-Credentials: true` | Informational |
| 10 | Low | Contact form fields have no `maxlength`; backend limits unknown | **Fixed** |
| 11 | Note | GTM runs on all pages except AI Lab; no cookie consent UI | Compliance consideration |

**Console errors:** the live site is clean on all pages (the `/VeltronV1.html` favicon 404 is fixed in
this commit). The local site is clean on `http://localhost:3000` and `http://localhost:5173`; the
only local 404 is `/api/journal`, which the standalone server does not implement (the union backend
does). Local chat 503 is expected without an OpenRouter key.

## Fixes applied on 2026-12-07

- `npm audit fix`: `body-parser` 1.20.9, `qs` 6.16.2, `npm audit` reports 0 vulnerabilities.
- `journal.html`: escaped `slug`, `title`, and `cover_image`; replaced inline `onclick` with
  delegated listeners and keyboard support; added an allowlist sanitizer for article HTML;
  validated image/link URLs; removed the empty reader `src`.
- `server/ai-lab-app.js`: added port-3000 and `127.0.0.1` dev origins; always sends
  `Vary: Origin`; disabled `X-Powered-By`.
- `server/ai-lab-server.js`: sets `trust proxy` to 1 for the Render proxy.
- `contact.html`: added `maxlength` to name (100), email (254), and message (5000).
- `VeltronV1.html`: real `<head>`, title, description, favicon, stylesheet, and a link back.
- `sitemap.xml`: added concepts, V1 SportLine, construction, and pitch deck.
- `tests/journal.test.js` plus CORS coverage; suite is now **70/70**.
- Verified in Chrome: malicious journal slug no longer executes, sanitizer strips event handlers,
  scripts, `javascript:` links, iframes and SVG, and normal article formatting still renders.

---

## 1. Stored DOM XSS in `journal.html` (High)

`journal.html` renders data from `GET /api/journal` into the page. Three sinks are unsafe:

### 1a. `slug` injected into an inline `onclick`

`journal.html:202-203`

```js
journalGrid.innerHTML = filtered.map(article => `
    <div class="journal-item-card" onclick="openArticle('${article.slug}')">
```

A slug containing `');...//` breaks out of the string. Confirmed in the browser with a
benign payload `x');window.__xss=1;//`, which executed `window.__xss = 1` when the card was
clicked.

### 1b. `cover_image` injected into an attribute

`journal.html:205`

```html
<img src="${article.cover_image || 'Assets/img/Render2.webp'}" alt="${escapeHtml(article.title)}" ...>
```

`cover_image` is not escaped. Confirmed rendering:

```html
<img src="x" onerror="window.__xss=2" ...>
```

### 1c. Article HTML rendered with `innerHTML`

`journal.html:261-263`

```js
let bodyContent = article.content || '';
bodyContent = bodyContent.replace(/\/uploads\//g, `${API_BASE}/uploads/`);
document.getElementById('reader-content').innerHTML = bodyContent;
```

Confirmed: an article whose `content` is `<img src=x onerror="window.__xss=4">` executed the
handler when opened.

### Why it matters

`https://veltroncars.com/journal.html` is still live and listed in `sitemap.xml`. The fields are
server-controlled, so this is not exploitable by an anonymous visitor on its own — but any
compromise of the journal admin/API, any contributor who can post HTML, or any missing
server-side sanitization turns it into stored XSS on the main domain. The site has no CSP, so
there is no second line of defense.

### Fix (applied)

`journal.html` now escapes article metadata, uses `data-slug` plus delegated click/keyboard
handlers, validates link/image URLs, and sanitizes article HTML with an allowlist before it
reaches `innerHTML`. Verified in Chrome with malicious slug/cover/content payloads: no handler
executed, event attributes were stripped, and normal formatting still rendered.
- Add a CSP once the hosting allows headers (see #3).

---

## 2. Vulnerable dependencies (High)

`npm audit` originally reported 2 advisories in production dependencies:

```
body-parser <1.20.9   High    GHSA-27r3-jxmh-p828 (CVSS 7.5)
qs 6.7.0–6.16.0       Moderate GHSA-6pq8-jhm2-2vcw (CVSS 5.3)
```

Installed at the time: `express@4.22.3`, `body-parser@1.20.8`, `qs@6.16.0`.
The body-parser advisory ("DoS via trailing bytes after a compressed request body") is
relevant here: `app.use(express.json({ limit: '256kb' }))` runs **before** the router and thus
before the per-IP rate limiter. A compressed malformed body reaches the vulnerable parser
without consuming the 10 req/min budget.

**Applied:** `npm audit fix` updated `body-parser` to 1.20.9 and `qs` to 6.16.2;
`npm audit` now reports **0 vulnerabilities**. The backend still needs a redeploy for the
production service to pick this up.

---

## 3. Missing security headers on GitHub Pages (Medium)

Live response headers for `https://veltroncars.com/` and `/ai-lab/`:

| Header | Present |
|---|---|
| `Strict-Transport-Security` | **No** |
| `Content-Security-Policy` | **No** |
| `X-Frame-Options` / `frame-ancestors` | **No** |
| `X-Content-Type-Options` | **No** |
| `Referrer-Policy` | **No** |
| `Permissions-Policy` | **No** |
| `Access-Control-Allow-Origin` | `*` (GitHub Pages default) |

GitHub Pages does not support custom response headers. Consequences: no HSTS on first visit,
the site can be framed (clickjacking), MIME sniffing is possible, referrer data can leak, and
the journal XSS has no CSP mitigation. HTTPS and the `www` → apex redirect themselves work.

**Fix options:**

- After the Cloudflare migration, proxy `@`/`www` (orange cloud, SSL **Full (strict)**) and add
  a Response Header Transform Rule with HSTS, `X-Content-Type-Options: nosniff`,
  `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`,
  `Permissions-Policy: camera=(), microphone=(), geolocation=()` and a CSP. Note GitHub Pages
  certificate renewal caveats from `docs/DNS-MIGRATION.md`.
- Without a proxy, only `<meta name="referrer">` is practical; HSTS/XFO cannot be set by meta.
- A strict CSP needs the GTM/inline scripts handled (hashes or a nonce at build time); do not
  add `unsafe-inline` blindly.

---

## 4. Local-dev CORS mismatch (Medium for development)

`server/ai-lab-app.js` originally allowed:

```
https://veltroncars.com, https://www.veltroncars.com,
http://localhost:5000, http://127.0.0.1:5000, http://localhost:5173
```

`README.md` instructs `npx serve .` and opens `http://localhost:3000/ai-lab/`. Port 3000 was
not allowed, so every page with the chat widget failed its config request with:

```
Access to fetch at 'http://localhost:5000/api/ai-lab/config' from origin
'http://127.0.0.1:3000' has been blocked by CORS policy
```

Also, `http://127.0.0.1:5173` was not allowed (only `localhost:5173`), so opening the dev server
by IP failed the same way. Production origins work; evil origins are correctly rejected.

**Applied:** added `http://localhost:3000`, `http://127.0.0.1:3000`, and
`http://127.0.0.1:5173`, with test coverage. Verified in Chrome: all pages are console-clean on
port 3000.

---

## 5. Rate limiting, trust proxy, and cost abuse (Medium)

- The standalone `server/ai-lab-server.js` now sets `app.set('trust proxy', 1)`. Without it,
  behind Render's proxy Express sees the proxy address as `req.ip`, turning the "10 per
  minute per IP" limit into a **global** 10/min limit for all visitors. The production backend
  is a separate repo; verify it sets `trust proxy` correctly.
- Live test: three invalid POSTs returned `X-RateLimit-Remaining: 9, 8, 7`; spoofed
  `X-Forwarded-For` values did **not** reset the counter, so the current production
  configuration is not naively spoofable. Good.
- `/api/ai-lab/config` is not rate-limited (small, public payload; low impact).
- The chat endpoint is unauthenticated by design. The per-IP limit and honeypot stop casual
  abuse, but a distributed attacker can still burn OpenRouter credits. Add a global
  daily/monthly budget or provider-side spend limit and an alert.

---

## 6. Low findings

- **`VeltronV1.html` (fixed):** was a bare `<H1>` with no `<title>`, no favicon; loading it
  produced the only live console error (`GET /favicon.ico` 404). It now has a real head,
  title, description, favicon, stylesheet, and a link to the concept page.
- **Journal reader image (fixed):** `<img id="reader-featured-img" src="">` resolved to the page
  URL and registered as a broken image. `src` is now omitted and only set after URL validation.
- **`X-Powered-By: Express` (fixed):** the standalone API now calls `app.disable('x-powered-by')`.
- **CORS headers (informational):** GitHub Pages serves `Access-Control-Allow-Origin: *` for
  static HTML; harmless for public content but unnecessary. The live API sends
  `Access-Control-Allow-Credentials: true` and allows `localhost:5173` in production; with no
  cookies/auth this is low risk, but remove credentials and dev origins in production if the
  parent backend sets them.
- **Contact form (fixed):** `contact.html` now limits name (100), email (254), and message
  (5000) characters. The separate backend must still enforce its own limits and body size.
- **Sitemap (fixed):** added `/concepts.html`, `/concept-v1-sportline.html`,
  `/construction.html`, and `/pitch-deck.html`.
- **Tests/doc (fixed):** `npm test` passes **70/70**; README count updated. The 45-second
  provider timeout test dominates the run.

---

## Console / network results

| Page | Local (localhost:3000) | Live (before deploy) |
|---|---|---|
| `/` | clean | clean |
| `/vision.html` | clean | clean |
| `/concepts.html` | clean | clean |
| `/concept-v1-sportline.html` | clean | clean |
| `/construction.html` | clean | clean |
| `/journal.html` | clean with fallback data; `/api/journal` 404 expected locally | clean; hidden image |
| `/about.html` | clean | clean |
| `/contact.html` | clean | clean |
| `/ai-lab/` | clean (config says "not configured" without key) | clean |
| `/pitch-deck.html` | clean | clean |
| `/VeltronV1.html` | clean | favicon 404 (fixed by this commit) |
| `/googled6cfcb712f2d2d5e.html` | clean | n/a |

Port 3000 and `127.0.0.1:5173` are now allowed origins; all pages are console-clean there.
Sending a chat locally returns 503 `NOT_CONFIGURED` (expected without `OPENROUTER_API_KEY`);
Chrome logs the 503 as a failed resource, but the UI handles it correctly.

Other checks:

- **No broken internal `href`/`src` targets** across all HTML files.
- **No secrets** in tracked files or git history; only `sk-or-...` placeholders in docs/README.
- **AI Lab API:** malformed JSON returns a generic `400 Bad Request` (no stack trace); unknown
  origins get no `Access-Control-Allow-Origin`; security headers are present; `/config`
  exposes no credentials.
- **DNS/HTTPS:** apex and `www` serve valid HTTPS; `http` → `https`; `www` → apex 301;
  `journal` is served by Render with HSTS.

## Recommended remaining work

1. ~~`npm audit fix` + redeploy backend~~ — applied; **redeploy the backend**.
2. ~~Escape journal metadata, remove inline `onclick`, sanitize article HTML~~ — applied on the
   client; also sanitize server-side in `veltron-backend`.
3. ~~Add port-3000 dev origins (and `127.0.0.1:5173`)~~ — applied.
4. Add security headers via Cloudflare after the DNS migration; add CSP.
5. Verify `trust proxy` in the production backend and add a spend cap.
6. ~~Fix `VeltronV1.html`, the empty journal image, `x-powered-by`, contact `maxlength`, sitemap~~ — applied.
