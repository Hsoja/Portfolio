# Security Report

**Project:** Hsoja portfolio (static single page)
**Date:** 2026-11-24 (editorial redesign, light theme)
**Scope:** `index.html`, `styles.css`, `main.js`, `fonts/`, `_headers`, `serve.py` (local server), tests, scripts and CI workflows.
**Verdict:** 🟡 **Approved with risks** (one low, accepted residual risk; see below).

## Update 2026-12-22 (fourth): redesigned project pages

Change: each city detail page has a new header, three fact cards built only from text the page already had, an animated crop of that building (same canvas art and characters), numbered steps beside the existing mock, and a restyled bottom bar. Fonts and texts unchanged; existing animations kept. No new dependencies, network calls, storage, forms or external links. Icons are inline SVG created with `createElementNS`. CSP script and style hashes recomputed.

| Check | Result |
| --- | --- |
| `npm test` / `npm run build` | 22/22, 8 files |
| pytest | 45 passed |
| `scan_exposed_files.sh` | OK |
| gitleaks (working tree) | no leaks |
| semgrep p/javascript (extracted script) | 0 findings |
| Chromium: 6 pages at 1280 and 390 px, 3 themes, reduced motion | no console errors, no horizontal overflow |
| Safari, Firefox, physical phone, OWASP ZAP | Not verified |

Verdict: 🟢 approved; the owner approved the design before merge. 27-point (static mode): Tested YES 13 · NO 0 · NOT VERIFIED 0 · N/A 14.

## Update 2026-12-22 (third): hover outlines follow the building walls

Change: the six clickable zones (`ZONES`) were retraced on the artwork so the hover outline follows each building's roof and walls; the outline is thinner, tooltip anchoring uses the bounding box, and the crystal tower skips the chimney points it does not have. No new dependencies, assets or network access. CSP script hash recomputed.

| Check | Result |
| --- | --- |
| `npm test` / `npm run build` | 22/22, 8 files |
| pytest | 45 passed |
| `scan_exposed_files.sh` | OK |
| gitleaks (working tree and full history) | no leaks |
| semgrep p/javascript (extracted script) | 0 findings |
| bandit (`tools/`, medium+) | no findings |
| Chromium hover test, 6 zones x 3 themes | 18/18 show the right tooltip, no console errors |
| Safari, Firefox, physical phone, OWASP ZAP | Not verified |

Verdict: 🟢 approved. 27-point (static mode): Tested YES 13 · NO 0 · NOT VERIFIED 0 · N/A 14.

## Update 2026-12-22 (later): sharper characters, more of them, and conversations

MODE A (static site). Threat model: no new data, input or network. The change adds decorative canvas drawing and fixed text in speech bubbles (`fillText`), and grows `index.html` from about 3.9 MB to 6.7 MB.

Changes: characters re-rendered at 1.5x resolution in three atlases, 16 characters, 49 on screen, eight conversation groups that take turns, and the plaza path pulled in so it stays clear of the two front roofs. CSP script hash recomputed.

| Check | Result |
|---|---|
| `npm test` | 22/22 |
| `npm run build` | 8 files |
| `scripts/scan_exposed_files.sh` | OK |
| `pytest tests` | 45 passed |
| `bandit` (medium+) on `tools`, `scripts` | no findings |
| `semgrep` (JavaScript, Python) on the inline script and `tools` | 0 findings |
| `gitleaks` (working tree; full history runs in CI) | no leaks |
| `npm audit`, `pip-audit` | not applicable to the site (no dependencies); `pip-audit` for the art tools not verified |
| Chromium: 3 themes, "Sobre mí", 390 px mobile, reduced motion | no console errors |
| Diff review | no new network calls, storage, dependencies or forbidden APIs |

27-point checklist: Tested YES: 13 · NO: 0 · NOT VERIFIED: 0 · N/A (MODE A): 14.

Verdict: approved. Not verified: Safari, Firefox, physical phones, load time on a slow connection.

## Update 2026-12-22: new 3D characters, walkable paths and cleaned offices

**Scope (MODE A, static site):** `index.html` (sprite atlas, background art, canvas code that places and animates the characters, removal of speech bubbles and unused image data, start paused when the visitor prefers reduced motion), one new test, and the art scripts in `tools/art/` (not published). No new network calls, inputs, storage, dependencies or routes. CSP hashes recomputed.

| Check | Result |
| --- | --- |
| `npm test` | 22/22 pass |
| `npm run build` | 8 files |
| `scripts/scan_exposed_files.sh` | clean |
| `pytest tests/test_serve.py` | 45 pass |
| `bandit` (serve.py, tools, medium+) | clean; one `# nosec B604` false positive (a dict key named `shell`) |
| `semgrep` (p/javascript, p/python; tools, tests, serve.py, inline script) | 0 findings |
| `gitleaks` full history (133 commits) and staged diff | no leaks |
| `npm audit` | not applicable: no dependencies, no lockfile |
| Diff review for backdoors | no `eval`, `innerHTML`, `fetch`, storage, cookies or external URLs added |
| Chromium: three themes, About view, mobile 390 px, reduced motion | no console errors; reduced motion renders a still frame |

**27-point checklist:** Tested YES: 13 · NO: 0 · NOT VERIFIED: 0 · N/A (MODE A): 14.

**After merge (PR #45, `e491f7b`):** GitHub Pages and Cloudflare Pages serve an `index.html` identical to the tested file (same SHA-256); `/.env` and `/.git/config` return 404 on both; Cloudflare sends CSP, HSTS, `X-Frame-Options: DENY`, `nosniff` and `Referrer-Policy`. GitHub Pages sends only HSTS (known limitation).

**Not verified:** Safari, Firefox and physical phones; `pip-audit` for the local art scripts' tools (Blender, Pillow, OpenCV), which CI does not install.

## Update 2026-12-16 (later): Cloudflare Pages deployment

The same build is also deployed on Cloudflare Pages (free plan, project `hsoja-portfolio`, built from `main` with `npm run build`, output `_site`). GitHub Pages remains the published address until the owner switches the links.

| Check | Result |
| --- | --- |
| Live response headers | ✅ CSP (generated from the page meta, with `frame-ancestors 'none'`), HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, Referrer-Policy, Permissions-Policy, COOP |
| Page inside a foreign iframe | ✅ Blocked by the headers |
| Real Chromium on the live URL | ✅ Renders, 0 console errors, 0 external requests |
| Unknown paths (`/.env`, `/.git/config`, `/clasico.html`) | ✅ 404 (a first deploy returned the home page with 200 for any path because there was no `404.html`; fixed in PR #42, no data was exposed) |
| OWASP ZAP 2.17 against the live Cloudflare URL (spider + active scan) | ✅ 0 High, 0 Medium, 0 Low; 2 informational (CSP in header and meta; cache-control) |
| ZAP first run flagged `Access-Control-Allow-Origin: *` (Cross-Domain Misconfiguration, Medium) | ✅ Removed via `_headers`; gone in the re-scan |

Checklist point 14 on the Cloudflare deployment: **SÍ**. On GitHub Pages it stays **NO** (R-05). Residual: a stray Cloudflare Worker named `portfolio` (created during dashboard setup) reports a failing "Workers Builds" check on PRs; it does not affect the site. Owner to decide whether to delete it.

## Update 2026-12-16: three-city home page (PR #38) + anti-framing fix

Diff: `index.html` only (PR #38), plus the guard restored in this PR. **Mode:** A (static front end). **Verdict:** 🟡 **Approved with risks** (one medium item that GitHub Pages cannot fix, see 14 and R-05).

### Tools

| Check | Result |
| --- | --- |
| `npm run verify` (node tests 21, build, exposed-files scan) | ✅ Pass |
| `pytest` (52) | ✅ Pass |
| gitleaks `dir` (working tree) and `git --log-opts=--all` (full history, ~20 MB) | ✅ No leaks |
| CI on PR #38: semgrep, secrets, server, test | ✅ All success |
| Bandit (`serve.py`, medium+) | ✅ No issues (re-run 2026-12-16) |
| `pip-audit`, `npm audit` | ➖ Not applicable (zero dependencies) |
| CSP: every inline `<script>` and `<style>` hash matches the meta tag; no `unsafe-inline`; no inline handlers or `style=""` | ✅ Pass |
| Real Chromium, CSP enforced, 3 themes, detail pages | ✅ 0 CSP violations, 0 page errors, 0 external requests, no storage or cookies |
| Anti-framing (page inside a foreign iframe) | ✅ Hidden when framed, visible at top level (after the fix) |
| Live site: `/.env`, `/.env.backup`, `/db.sql`, `/.git/config`, `/.git/HEAD`, `/secrets/x`, `/server.key`, `/serve.py`, `/package.json`, tests, this report, `node_modules` | ✅ All 404 |
| `http://` redirects to HTTPS; HSTS sent by GitHub Pages | ✅ Pass |
| OWASP ZAP 2.17 (spider + active scan) on a local copy served like GitHub Pages (no custom headers) | ✅ 0 High, 0 injection/XSS findings; 2 Medium (CSP and anti-clickjacking *headers* missing) and 2 Low (`Server` version, `nosniff`) — all header-related, i.e. point 14 and R-05. The `Server` leak is the test server's, not GitHub's |
| Same scan on a copy served with the generated `_headers` (what Cloudflare Pages or Netlify would send) | ✅ Only 1 informational alert (CSP in header and meta); page renders, 0 console errors |
| Live-site ZAP scan, physical iPhone, screen reader | ⚠️ Not verified (sandbox cannot reach the live site) |
| Semgrep `p/javascript` + `p/secrets` on the extracted inline script (91 KB) | ✅ 0 findings (104 rules) |

### Backdoor review of the diff

- [x] Only `index.html` changed; no new files, dependencies, workflows or headers.
- [x] No `fetch`, XHR, WebSocket, beacon, worker, `import()`, `eval`, `new Function`, `innerHTML` or `document.write`.
- [x] The only absolute URLs are the SVG namespace, `github.com/Hsoja*`, `hsoja.github.io/*` and LinkedIn. Links go through `safeLink` (https only) with `rel="noopener noreferrer"`.
- [x] No credentials, tokens or hidden modes (the 2 hits of a loose "token/secret" search are inside base64 image data).
- [x] No private repository names (the only matches are random base64 fragments).
- [x] Images and fonts are `data:` URIs; `img-src data:`, `connect-src 'none'`.

### Findings

| ID | Severity | File | Finding | Fix | Status |
| --- | --- | --- | --- | --- | --- |
| F-05 | Medium | `index.html` | The new home page lost the anti-framing guard of the previous version (clickjacking exposure). Found during this audit. | Guard restored: the page hides itself when `window.top !== window.self`; tested framed and unframed. | Fixed in this PR |

### Residual risks

- **R-05 (Low, accepted):** GitHub Pages cannot send `X-Frame-Options`, `frame-ancestors` or `nosniff`. Mitigated by the guard and the CSP meta; full headers live in `_headers` for hosts that read it.
- **R-06 (closed):** `/clasico.html` (previous editorial site) is no longer published: `build.sh` and the local server stop serving it, `styles.css`, `main.js` and `fonts/`. The files stay in the repo history and the tree.

### 27-point checklist (MODO A: points marked `B` are N/A)

Format: control, expected result, Tested, evidence.

- [x] 02 - Keys out of the browser: no `sk_`/token/key in the page, `_site` or repo | **SÍ** | regex search of `index.html` plus gitleaks `dir`
- [x] 04 - HTTPS: nothing over `http://` | **SÍ** | the only `http://` string is the SVG namespace; live `http://` returns 301
- [x] 06 - Validation: no user inputs or forms; read-only page | **SÍ** | `tests/security.test.mjs` (no forms or inputs); 0 inputs in the page
- [x] 07 - XSS: all text through `textContent`; no `innerHTML`; links https only | **SÍ** | grep 0 matches; `safeLink` reviewed; real-browser run
- [x] 11 - Environment variables: none used; no `.env` tracked | **SÍ** | `git ls-files` shows no `.env`/keys; static page
- [ ] 14 - Headers: CSP, HSTS, `X-Frame-Options: DENY`, `nosniff` | **NO** | CSP (meta), referrer policy (meta) and HSTS present; `X-Frame-Options` and `nosniff` cannot be sent on GitHub Pages. Real fix: host on Cloudflare Pages or Netlify, which read `_headers`. `scripts/build.sh` now generates the header CSP from the page's own meta CSP (the old static `_headers` CSP would have blocked the page's hashed inline script). Needs the owner's account and a URL change. Medium, mitigated by the anti-framing guard (R-05)
- [x] 21 - Vulnerable dependencies: zero dependencies | **SÍ** | `package.json` has none; no lockfile
- [x] 22 - Unused packages: none | **SÍ** | same
- [x] 23 - Exposed files: `/.env`, `.env.backup`, `db.sql`, `/.git/config` give 404 | **SÍ** | 12 live paths all 404; `scripts/scan_exposed_files.sh` OK
- [x] 24 - Git history: gitleaks without findings | **SÍ** | `gitleaks git --log-opts=--all`: no leaks
- [x] 25 - Compromised key: none known; nothing to revoke | **SÍ** | history clean; no key was ever published
- [x] 26 - Full review including anti-backdoor diff | **SÍ** | see the diff review above; CI semgrep passed
- [x] 27 - Tests and report | **SÍ** | this section

N/A (MODO A): 01, 03, 05, 08, 09, 10, 12, 13, 15, 16, 17, 18, 19, 20.

**Summary: Probado SÍ: 12 · NO: 1 · NO VERIFICADO: 0 · N/A: 14 (total 27).** The only NO is severity medium (not critical or high), so it does not block deployment.

## Update 2026-12-04: spotlight effect (Operativa.ia and Quant-lab)

Diff: `main.js` and `styles.css` only. **Verdict:** 🟡 approved with the already accepted low risk.

| Check | Result |
| --- | --- |
| `node --test` (11) and `pytest` (51), build | ✅ Pass |
| gitleaks 8.28.0 (full history of main and working tree) | ✅ No leaks |
| Bandit (`serve.py`), Semgrep `p/javascript` (`main.js`), exposed-files scan | ✅ No findings |
| Diff review | ✅ No network, storage, `innerHTML`, inline styles, dependencies or CSP changes |
| Headless Chromium, 1280 px and 390 px | ✅ Effect turns on and off, no console errors |
| Physical phone, screen reader, DAST | ⚠️ Not verified |

Note: while a project is lit, the surrounding page is dimmed on purpose, so text outside it has lower contrast until you scroll on.

## Owner requirements

Read-only page: no forms, no inputs, no passwords, no APIs, no photo of the owner and no precise location. Enforced by tests 10 and 11.

## Threat model (STRIDE, short)

The site is static: no server code, no accounts, no forms, no database, no secrets and no runtime network requests. The realistic threats are content injection (XSS through a future edit), loading third-party code, clickjacking, leaking personal data in the published files, and a compromised CI pipeline.

## Results by tool

| Check | Result |
| --- | --- |
| Front-end security tests (`node --test`, 11 tests, incl. read-only page: no forms, inputs, iframes, photos, location or device APIs) | ✅ Pass |
| Server + front-end tests (`pytest`, 51 tests, all passing: route allow-list, path traversal, `.env`/`.git` → 404, 405 on other methods, headers on errors, oversized request line) | ✅ Pass |
| Bandit (`serve.py`, medium+) | ✅ No issues (re-run 2026-11-24) |
| gitleaks (`dir`, working tree) | ⚠️ Not run locally for this redesign (binary unavailable); replaced by the manual search below; full-history scan runs in CI |
| gitleaks (`git`, full history) | ✅ No leaks at the last full run (2026-11-10); runs again in CI on every push and PR |
| `scripts/scan_exposed_files.sh` | ✅ OK |
| Manual search (password, token, api_key, secret, smtp, e-mails, phone numbers) | ✅ Nothing found |
| Semgrep (`p/javascript`, `p/python`, `p/secrets`) | ⚠️ Not verified locally for this redesign (rules need network); runs in GitHub Actions on every push and PR |
| `npm audit` | ➖ Not applicable (zero dependencies) |
| Browser check (Chrome, 1360 px and 390 px) | ✅ No console errors or CSP violations; no horizontal overflow |
| Accessibility (axe-core, WCAG 2.0/2.1 A + AA + best practices, desktop and mobile) | ✅ 0 violations |
| Contrast (WCAG ratio computed for every text/background pair in the palette) | ✅ All pairs ≥ 4.5:1 (lowest 4.98:1) |
| `prefers-reduced-motion` emulation | ✅ Content visible, no transitions or animations, smooth scroll off |
| Anti-framing check (page loaded inside a foreign iframe) | ✅ Page hidden |
| OWASP ZAP (DAST) | ⚠️ Not verified |

## Backdoor review

- [x] The deployed site has no server code. `serve.py` is a local-only static server: explicit route allow-list (a new route fails the tests), GET/HEAD only, binds `127.0.0.1` by default, no query strings or IPs in logs, no `exec`/`subprocess`/network calls. Reviewed line by line.
- [x] No hard-coded credentials, tokens or "admin mode".
- [x] No `eval`, `new Function`, string timers, `innerHTML`, `document.write`.
- [x] No network calls (`fetch`, XHR, WebSocket, beacons); enforced by CSP `connect-src 'none'` and by tests.
- [x] No third-party scripts or CDNs; fonts are self-hosted woff2 files from `@fontsource` (OFL).
- [x] No new dependencies (no `package-lock.json`, no install scripts).
- [x] CI: `permissions: contents: read` by default, actions pinned by SHA, no `pull_request_target`; `contents: write` only in the deploy job, which pushes fast-forward commits to `gh-pages` after the tests pass (no force push).
- [x] Live site checked: only `index.html`, `styles.css`, `main.js`, `robots.txt`, `.nojekyll` and `fonts/` are published; the CSP blocks network requests on the live page.
- [x] No logs, binaries or minified files of unclear origin.
- [x] Redesign diff reviewed line by line: the only new external host is `www.linkedin.com`, as a plain navigation link (`rel="noopener noreferrer"`, allow-listed in both test suites). No new scripts, dependencies, network calls, storage, forms, images or inline styles. The avatar and every project mockup are inline SVG/CSS; the favicon is a `data:` SVG.
- [x] The page still shows no city, address, e-mail or phone number (tests 8 and 11).
- [x] `.gitignore` covers `.env*`, `secrets/`, keys and build output.

## Findings

| ID | Severity | File | Finding | Fix | Status |
| --- | --- | --- | --- | --- | --- |
| F-01 | Low | `index.html` | `X-Content-Type-Options` was set in a `<meta>` tag, where browsers ignore it. | Removed from the meta; sent from `_headers` on hosts that support it. | Fixed |
| F-02 | Low | `index.html` | `frame-ancestors` cannot be set in a `<meta>` CSP, and GitHub Pages cannot send custom headers (clickjacking). | JavaScript guard hides the page inside foreign iframes; full headers in `_headers`. | Fixed (partial, see R-01) |
| F-03 | Info | CSP | `object-src` relied on `default-src` only. | Added `object-src 'none'` explicitly (page, `_headers` and `serve.py`). | Fixed |
| F-04 | Low | local use | `python -m http.server` sends no security headers, lists directories and serves any file (e.g. `.git`). | `serve.py` with an allow-list; documented as the way to run locally. | Fixed |

## Residual risks

- **R-01 (Low, accepted):** on GitHub Pages there is no `frame-ancestors`/`X-Frame-Options` header and no HSTS preload control. The anti-framing script mitigates it, and the page has no actions or data to steal. Moving to Cloudflare Pages or Netlify would apply `_headers` in full.
- **R-02 (Low):** the project previews are illustrations built with CSS/SVG, not live data, and contain no figures, so there is no data exposure.
- **R-03 (Info):** the LinkedIn profile link and the Operativa.ia, Gloz and TradePro repository links were not opened from the audit environment (outbound access blocked); they match the links already published on the previous version of the site, except LinkedIn, which is new.
- **R-04 (Info):** the Quant-lab card shows no links on purpose, since its repository is not public. Add them only after the checklist before making a repository public.

## Not verified

- OWASP ZAP scan against the live site.

## Live-site links (2026-12-03)

Added live-site links for Operativa.ia, Gloz and Quant-lab (all HTTP 200), updated the test allow-list for those three URLs and the test counts. Node tests, pytest, build, exposed-file scan and gitleaks (working tree) passed; checked in headless Chromium at 390 px with no errors or overflow. Semgrep and Bandit not run locally.

## Update 2026-12-22 (fifth)

Playback slowed to half speed (city, building scenes, page animations) at the owner's request. CSP hashes recomputed. npm test 22/22, pytest 45, gitleaks and semgrep clean, Chromium no console errors. Not verified: Safari, Firefox, physical phone.

## Update 2026-12-22 (sixth)

Phone fixes: the city canvas no longer goes black while the browser bar resizes the page (repaint inside layout; map height 100lvh), horizontal position is kept, the project buttons are no longer clipped and hide when the contact footer shows. Reproduced in Chromium mobile emulation (8 of 9 resizes blank before, 0 after). Not verified: real iPhone Safari.

## Update 2026-12-22 (seventh)

Fountain water now flows as continuous streams between the tiers (all three cities) and each tree sways with passing gusts. Frontend only, no new dependencies, network or inputs; CSP hashes recomputed. npm test 22/22, build OK, Chromium no console errors. Not verified: Safari, Firefox, physical phone. Pending owner approval before merge.

## Update 2026-12-22 (eighth)

More people and desks on every island. Data only (positions and short dialogue lines). npm test, build, pytest, gitleaks and semgrep run; Chromium no console errors. Not verified: Safari, Firefox, physical phone. Pending owner approval before merge.
