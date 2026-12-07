# DNS migration: Namecheap → Cloudflare

**Scope:** `veltroncars.com` (including `www` and `journal`). Hosting stays exactly as it is:
GitHub Pages for the static site, Render for the backend.
**Last verified:** 2026-12-07.

> The site keeps working during this migration. The only thing that changes is who answers DNS
> queries. Namecheap keeps the domain registration and the old DNS zone, so rollback is a
> nameserver change back.

## Current state (verified)

| Item | Value |
|---|---|
| Registrar | Namecheap |
| Nameservers | `dns1.registrar-servers.com`, `dns2.registrar-servers.com` (Namecheap BasicDNS) |
| Apex `A` | `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` (GitHub Pages) |
| `www` | CNAME → `mrvlajnic.github.io` |
| `journal` | CNAME → `veltron-backend.onrender.com` (Render) |
| Mail | Namecheap Email Forwarding: `eforward1–5.registrar-servers.com` (MX 10/10/15/20/10) |
| SPF | `v=spf1 include:spf.efwd.registrar-servers.com ~all` |
| Other | No wildcard, no apex `AAAA`, no DMARC, no GitHub Pages verification TXT |

The repo has a `CNAME` file containing `veltroncars.com`, so GitHub Pages is the origin for the apex
and `www`. `journal.veltroncars.com` is a Render custom domain.

## Target Cloudflare records

Create these exactly; keep **Proxy status = DNS only** (grey cloud) during the migration.

| Type | Name | Content | Proxy |
|---|---|---|---|
| A | `@` | `185.199.108.153` | DNS only |
| A | `@` | `185.199.109.153` | DNS only |
| A | `@` | `185.199.110.153` | DNS only |
| A | `@` | `185.199.111.153` | DNS only |
| CNAME | `www` | `mrvlajnic.github.io` | DNS only |
| CNAME | `journal` | `veltron-backend.onrender.com` | DNS only |

Why DNS only:

- **GitHub Pages** issues and renews its own TLS certificate and already sits behind a CDN. Proxying
  adds little and can interfere with certificate issuance/renewal. If you want Cloudflare's proxy
  later, switch SSL/TLS mode to **Full (strict)** first, then turn the orange cloud on for `@` and
  `www` only.
- **Render** already runs behind Cloudflare and explicitly recommends **DNS only** for custom
  domains so Render can verify the domain and issue its certificate. Do not proxy `journal`.

Do **not** copy the Namecheap email records into Cloudflare. See [Email](#email-forwarding) below.

## Steps

### 1. Before touching DNS (email)

Namecheap Email Forwarding only works while Namecheap's nameservers are in use. Once Cloudflare is
active, it stops. Before switching:

1. In Namecheap: **Domain List → veltroncars.com → Manage → Email Forwarding** (or "Redirect
   Email"). Write down every alias and its destination (e.g. `info@` → Gmail).
2. Decide whether to keep that email. If yes, use **Cloudflare Email Routing** (free):
   - Cloudflare dashboard → **Email Service → Email Routing** → **Onboard Domain**.
   - Add each destination address and click the verification link sent to it.
   - Create a routing rule per alias.
   - Cloudflare automatically adds its MX, SPF, and DKIM records. When it warns about existing
     non-Cloudflare MX records, let it replace them.

If you do not use `@veltroncars.com` email at all, skip Cloudflare Email Routing and simply delete
the imported eforward MX/SPF records from the zone.

### 2. Add the site to Cloudflare

1. Cloudflare dashboard → **Add a site** → `veltroncars.com` → **Free** plan.
2. Review the automatic scan. It will likely import the old records. Make the DNS table match the
   [target records](#target-cloudflare-records):
   - Delete any apex `A`/`AAAA` records that are not GitHub's four IPs.
   - Delete any wildcard `*` record.
   - Keep `www` and `journal` as CNAMEs, DNS only.
   - Leave/replace mail records only as described above.
3. Cloudflare shows the assigned nameserver pair (for example `ada.ns.cloudflare.com` and
   `bob.ns.cloudflare.com`). Note the exact values.

### 3. Change nameservers at Namecheap

1. Namecheap: **Domain List → veltroncars.com → Manage → Nameservers**.
2. Select **Custom DNS**.
3. Replace the two Namecheap nameservers with the two Cloudflare ones from step 2.
4. Save (the green check). Namecheap may send a confirmation email.

### 4. After Cloudflare becomes Active

The zone status changes from **Pending** to **Active**, usually within 5–60 minutes (up to 24 h).

Then check:

1. **GitHub Pages** → repo Settings → Pages: custom domain is still `veltroncars.com`; **Enforce
   HTTPS** stays on. If the certificate has an issue, remove and re-add the custom domain after
   DNS is active.
2. **Render** → `veltron-backend` → Settings → Custom Domains: `journal.veltroncars.com` stays
   verified. If not, click **Verify**.
3. **Email**: send a message from an unrelated account to each alias and confirm delivery, then
   check spam.
4. Optional security hardening:
   - GitHub Pages domain verification (Settings → Pages → **Verify domain**) and add the generated
     `_github-pages-challenge-mrvlajnic` TXT record in Cloudflare.
   - DNSSEC in Cloudflare (DNS → Settings → DNSSEC), then add the DS record at Namecheap if your
     registrar allows it with custom nameservers.
   - A DMARC record once email is settled, e.g. `v=DMARC1; p=none; rua=mailto:...`.

## Verification commands (Windows PowerShell)

```powershell
Resolve-DnsName veltroncars.com -Type NS -Server 1.1.1.1
Resolve-DnsName veltroncars.com -Type A  -Server 1.1.1.1
Resolve-DnsName www.veltroncars.com     -Server 1.1.1.1
Resolve-DnsName journal.veltroncars.com -Server 1.1.1.1
Resolve-DnsName veltroncars.com -Type MX -Server 1.1.1.1
Resolve-DnsName veltroncars.com -Type TXT -Server 1.1.1.1

curl.exe -I https://veltroncars.com
curl.exe -I https://www.veltroncars.com
curl.exe -I https://journal.veltroncars.com
```

Expected: Cloudflare nameservers, GitHub's four IPs, `www` → `mrvlajnic.github.io`, `journal` →
`veltron-backend.onrender.com`, and HTTP 200/301 responses over valid HTTPS.

## Rollback

At Namecheap, set nameservers back to:

```
dns1.registrar-servers.com
dns2.registrar-servers.com
```

The old Namecheap zone (including email forwarding) is untouched, so the site and mail return once
the change propagates. No GitHub or Render changes are needed.

## Notes

- Do not delete the `CNAME` file in the repo; GitHub Pages uses it.
- Do not enable Cloudflare's "Under Attack" mode while GitHub is issuing a certificate.
- If proxying GitHub Pages later: SSL/TLS = **Full (strict)**, and keep a single HTTPS redirect
  (GitHub's "Enforce HTTPS" or Cloudflare's "Always Use HTTPS", not both in Flexible mode).
