# Security and Scalability Audit — Alvéo Configurator

**Scope:** Full-stack review of the Next.js 16 application at commit `1f488d6`.
**Method:** Static code analysis of `src/`, `tests/`, configuration, and one running API route.
**Limitations:** No penetration testing, no dynamic fuzzing, no infrastructure access.

---

## 1. Architecture Summary (relevant to both security and scale)

| Layer | Technology | Data store |
|---|---|---|
| Static pages | Next.js 16 (App Router) | None — compiled to static HTML/JS |
| Client state | React + localStorage | `alveo-draft`, `alveo-saved-designs`, preferences |
| API routes | One route: `/api/design-assistant` | None — proxy to OpenAI |
| Database | **None** | N/A |
| External | OpenAI API (`api.openai.com`) | N/A |

**Critical consequence:** Because there is no server-side database, there is **no SQL injection surface**. However, user data lives in browser `localStorage` as **unencrypted plaintext JSON**.

---

## 2. Data Encryption

### Finding: Data is NOT encrypted

- `localStorage` items (`alveo-draft`, `alveo-saved-designs`, `alveo-drawing-preferences`, etc.) are stored as raw JSON strings.
- No `crypto.subtle` wrapper, no password-derived key, no encrypted envelope.
- Any browser extension, XSS payload, or local malware with the user's profile access can read every closet dimension, inventory count, and saved design name.
- The recovery download (`recoveryReport` in `src/lib/recovery.ts`) exports the same plaintext.

**Risk:** Medium — the data is not financial or health data, but it is personally identifying (room dimensions, belongings inventory, household member names if entered).

**Recommendation:** If encryption is required, use `crypto.subtle` with a user-supplied password or a device-bound key. This must be optional (users forget passwords) and must not lock out recovery.

---

## 3. SQL Injection

### Finding: Not applicable

- No SQL database, ORM, or query builder exists in the repository.
- The only persistence is `localStorage` (client-side key/value) and the OpenAI API proxy.
- The OpenAI route does not construct dynamic prompts from user data in a way that would allow prompt injection to execute database queries (OpenAI has no database access).

---

## 4. XSS (Cross-Site Scripting)

### Finding: Multiple `dangerouslySetInnerHTML` usages, but text content is escaped

The codebase uses `dangerouslySetInnerHTML` in **14 locations** for SVG rendering:

| File | Purpose |
|---|---|
| `VignetteShowcase.tsx:109` | Homepage SVG vignettes |
| `gallery/page.tsx:115` | Gallery elevation/spatial SVG |
| `DrawerDesigner.tsx:113` | Drawer location SVG |
| `DrawingCanvas.tsx:58` | Main elevation SVG |
| `FreeDesignCanvas.tsx:91` | Fitting elevation SVG |
| `ObstacleMovePreview.tsx:25` | Floor plan SVG |
| `OrganizerTemplates.tsx:29` | Organizer preview SVG |
| `OptionSpatialPreview.tsx:12` | 3D option preview SVG |
| `OrphanOrganizers.tsx:8` | Orphan organizer SVG |
| `RoomShellPreview.tsx:21` | Room shell floor plan SVG |
| `SameSpaceDesigns.tsx:56` | Option elevation SVG |
| `SpatialElementEditor.tsx:163` | Element editor SVG |
| `SpatialMarkup.tsx:15` | Spatial 3D SVG markup injection |

**Good:** All *text* content rendered into SVG uses `escapeHTML()` (`src/lib/design.ts:137`), which covers `& < > " '`. Tests verify this: `audit.test.ts:91-93` confirms that a malicious filename `<img src=x onerror=alert(1)>` is escaped in PDF export output.

**Bad:** SVG attributes (e.g., `id`, `data-*`, `class`) are interpolated directly in many renderers without escaping. For example:

```typescript
// SpatialRenderer.ts:180
stroke="${technical?ink:metal?hardware:blend(finish[1],'#32291f',.35)}"
```

If `finish[1]` or `hardware` contained malicious values (which they don't in practice — they come from internal constants), this would be an injection vector. More realistically, user-editable fields like `wall.label` or `zone.userLabel` are interpolated into SVG attributes.

**Verified safe:** `escapeHTML` is used for:
- `wall.label` in elevation callouts (`ClosetSVGRenderer.ts:879`)
- `window.label` in window titles (`ClosetSVGRenderer.ts:337`)
- `drawer.purpose` labels (`ClosetSVGRenderer.ts:499`)
- All PDF export text (`PDFExporter.ts`)

**Potential gap:** The `SpatialRenderer.ts` metadata block embeds a JSON string via `escapeHTML(JSON.stringify(...))` (line 211). This is safe because `escapeHTML` runs before JSON stringification.

**Conclusion:** The XSS surface is **controlled but not eliminated**. The 14 `dangerouslySetInnerHTML` sites are a maintenance risk — any future renderer that forgets to `escapeHTML` on user-editable text creates an immediate stored XSS vulnerability.

---

## 5. API Route Security (`/api/design-assistant`)

### What's good

| Control | Implementation | Line |
|---|---|---|
| Token auth | `timingSafeEqual` comparison (constant-time) | `route.ts:11` |
| Origin validation | Strict origin header check | `route.ts:10` |
| Request size limit | 200 KB hard limit with streaming reader | `route.ts:14-15` |
| Rate limiting | 6 requests / 60 seconds | `route.ts:12` |
| Input validation | Schema validation on config + message + history | `route.ts:17` |
| Output validation | JSON schema enforced on model response | `route.ts:19` |
| Timeout | 45-second fetch timeout + request signal | `route.ts:19` |
| No HTML in output | Model instructed: "No HTML" | `route.ts:19` |
| Secret filtering | Build info strips secrets from public env | `build-info.test.ts:5` |

### What's bad

| Issue | Severity | Details |
|---|---|---|
| **Rate limit is server-wide, not per-IP** | **High** | `const bucket=windows.get('server')` — one global counter. 10k users share 6 req/min. An attacker can exhaust the quota for everyone. |
| **No CSRF token** | Medium | Relies solely on `Origin` header. Older browsers and some corporate proxies strip or forge this header. |
| **No request signing** | Low | Bearer token is static. If leaked, anyone can use it until rotated. |
| **Rate limit Map is unbounded** | Low | `windows` Map grows forever in long-running processes. Node.js server restarts clear it, but container platforms may keep processes alive for days. |
| **No IP-based abuse detection** | Medium | A single attacker can make 6 requests/min indefinitely with no escalation or blocking. |

---

## 6. Scalability: 10,000 Concurrent Users

### Static assets: ✓ Fine

- Next.js static pages served from CDN/Vercel edge can easily handle 10k concurrent users.
- The largest asset is the JavaScript bundle. No server-side rendering per request.

### The API route: ✗ Will collapse

**Math:**
- Rate limit: 6 requests / 60 seconds (server-wide)
- 10,000 users → ~0.0006 requests/second/user
- If even 1% of users try the AI assistant simultaneously = 100 users
- 100 users / 6 req/min = **17 minutes average wait time**

**OpenAI bottleneck:**
- Each request calls `api.openai.com` with a 45-second timeout.
- OpenAI rate limits (typically 60 req/min for GPT-4) would be exceeded instantly.
- The server has no queue, no retry backoff, no circuit breaker.

**No database bottleneck:**
- Because there's no database, there's no connection pool exhaustion.
- But this also means there's no way to shard, cache, or scale the AI conversation history.

### localStorage: ✗ Will fail for some users

- `BACKUP_MAX_BYTES = 5 * 1024 * 1024` (5 MB) per browser origin.
- 10k users × 5 MB = 50 GB across all users' browsers (not your problem — it's their disk).
- But users on Safari private mode, incognito windows, or with storage disabled will lose data silently.
- No server-side backup = no cross-device sync.

---

## 7. Missing Security Headers

`next.config.js` has **no security headers**:

```javascript
// Current next.config.js — no headers, no CSP
module.exports = {
  images: { remotePatterns: [{ protocol: 'https', hostname: 'images.unsplash.com' }] },
}
```

Missing:
- `Content-Security-Policy` (explicitly in backlog as IMP-0891–0895, **unimplemented**)
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options` or `frame-ancestors`
- `Strict-Transport-Security`
- `Referrer-Policy`

**Impact:** Without CSP, a successful XSS injection can execute arbitrary scripts, load external resources, and exfiltrate localStorage data.

---

## 8. Other Vulnerabilities

### Prototype pollution

- `canonicalConfig` uses `structuredClone(next)` which strips prototypes (safe).
- `JSON.parse` on localStorage data is followed by `validConfig()` which validates every field type.
- No direct `Object.assign` from user data to prototypes found.

### ReDoS (Regular Expression Denial of Service)

- No complex user-controlled regexes found.
- The `accentColor` validation uses `/^#[0-9a-f]{6}$/i` — bounded, safe.

### Path traversal

- `configurator-bundle.test.ts:6` explicitly tests for unsafe paths (`../secret.js`) and expects them to throw.
- No file system writes from user input.

### Open redirect

- No URL parameters redirect to external domains.
- The homepage has preset URLs (`/configure?preset=4`) but presets are validated against a whitelist (`getPreset`).

### Dependency vulnerabilities

- Not scanned — would require `npm audit` or Snyk.
- `next` 16.x, `react` 19.x, `framer-motion` — these should be checked for known CVEs.

---

## 9. Prioritised Remediation List

### P1 — Fix before any production scaling

| # | Issue | Effort | File |
|---|---|---|---|
| 1 | **Per-IP rate limiting** on `/api/design-assistant` | Small | `route.ts:5,12` |
| 2 | **Add security headers** (CSP, HSTS, X-Frame-Options, etc.) | Small | `next.config.js` or middleware |
| 3 | **Add `nonce` or hash-based CSP** for inline scripts/styles | Medium | `next.config.js` |
| 4 | **Rate limit the OpenAI call** with circuit breaker | Medium | `route.ts:19` |

### P2 — Important

| # | Issue | Effort | File |
|---|---|---|---|
| 5 | **Bound the `windows` Map** to prevent memory growth | Tiny | `route.ts:5` |
| 6 | **Escape SVG attributes** that interpolate user labels (`wall.label`, `zone.userLabel`) | Medium | All renderers |
| 7 | **Add `ngrok`/`vercel` IP passthrough** for rate limiting behind proxies | Small | `route.ts:12` |
| 8 | **Consider server-side session store** for cross-device sync | Large | New feature |

### P3 — Nice to have

| # | Issue | Effort |
|---|---|---|
| 9 | Optional client-side encryption for sensitive designs | Medium |
| 10 | `npm audit` automation in CI | Tiny |
| 11 | Request signing (HMAC) instead of static bearer token | Medium |

---

## 10. Summary Table

| Question | Answer |
|---|---|
| Is data encrypted? | **No** — localStorage is plaintext JSON. |
| SQL injection tested? | **N/A** — no database exists. |
| XSS tested? | **Partially** — text is escaped, but 14 `dangerouslySetInnerHTML` sites exist and SVG attributes are not consistently escaped. |
| Can 10k users access simultaneously? | **Static pages: yes. API route: no** — 6 req/min shared limit + OpenAI bottleneck. |
| CSP implemented? | **No** — explicitly planned in backlog (IMP-0891–0895) but not built. |
| Security headers? | **None** configured. |
| API authentication? | **Yes** — bearer token with `timingSafeEqual`. |
| API rate limiting? | **Yes, but flawed** — server-wide, not per-IP. |
| Input validation? | **Yes** — schema validation on config, message, history. |
| Secret leakage? | **No** — build info filters secrets from public env vars (tested). |
