# Hosting Zipp through Google Apps Script (reverse proxy)

`Code.gs` turns an Apps Script web app into a **reverse proxy + on-the-fly bundler**
for the Zipp repo. Because it's served from `script.google.com` (whitelisted on
most managed/school networks), the app loads where the normal host might be blocked
— and your repo stays the source of truth (no single-file build to maintain).

## How it works
For each request, `doGet`:
1. reads the target page from `?p=` (defaults to `index.html`),
2. fetches that HTML from your GitHub repo server-side (`UrlFetchApp`, no CORS),
3. **inlines** its relative `<link>` CSS and `<script>` JS into one document
   (absolute CDN URLs like Google Fonts / `esm.sh` are left alone),
4. injects a small shim, and returns it via `HtmlService` (sandboxed iframe).

The shim fixes the two things that break behind a single `/exec` URL:
- **Navigation** — every internal link/redirect is routed to
  `…/exec?p=<page>&<its query params>`, with the target's query **flattened to the
  top level**. That's the important bit: your existing
  `new URLSearchParams(location.search).get("u")` keeps working unchanged.
  Links the app builds at runtime are caught by a delegated click handler;
  programmatic `location.href = …` redirects are rewritten to a `zloc` setter.
- **Page detection** — `supabase.js` derives the current page from
  `location.pathname` (always `/exec` here), so it's rewritten to read `?p=`.

These rewrites are applied to the fetched code at request time; nothing in the repo
is modified.

## Setup
1. In `Code.gs`, set `REPO` (e.g. `your-username/zipp`) and `REF` (branch/tag).
2. Create a project at <https://script.google.com> → **New project**, paste in `Code.gs`.
3. **Deploy ▸ New deployment ▸ Web app**
   - *Execute as:* **Me**
   - *Who has access:* **Anyone** (or *Anyone with a Google account*)
4. Open the `/exec` URL. Push to the repo to update the site (allow up to
   `CACHE_SECONDS` for changes to appear; set it to `0` while iterating).

## Supabase (LIVE mode) — what to test
The app keeps its live Supabase backend. The SDK loads from `esm.sh` (absolute,
unaffected by bundling) and talks to `*.supabase.co` over CORS — that part is fine.
The uncertainty is **auth inside a sandboxed third-party iframe**:

1. In the **Supabase dashboard → Authentication → URL Configuration**, add your
   `/exec` URL as the **Site URL** and an allowed **Redirect URL**.
2. Open the `/exec` app and try **sign up → confirm email → log in**.
3. Watch for these known risk points:
   - **Session persistence:** Supabase stores the session in `localStorage`.
     Browsers partition storage for third-party iframes, so the session may not
     survive a reload. If logins don't "stick," this is why.
   - **The not-logged-in redirect** (`supabase.js` sends you to `login.html` on
     load when there's no session) is *not* user-initiated, and sandboxed iframes
     can block programmatic top-navigation without a user gesture. If you land on
     a blank page instead of the login screen, that's the cause.
   - **Email-confirmation redirect** must point back at the `/exec` URL (step 1).

If auth proves too flaky in the sandbox, the clean fallback is to serve a
**demo-mode** build here (blank the keys in `js/config.js` on a branch and point
`REF` at it) and keep the authenticated app on its normal host.

## Tuning
- `CACHE_SECONDS` — request-level cache of fetched repo files. Lower = fresher,
  higher = faster / fewer fetches (also eases the daily `UrlFetch` quota).
- Switch `RAW` to a jsDelivr base (`https://cdn.jsdelivr.net/gh/REPO@REF/`) if you
  prefer its CDN; note jsDelivr caches branch refs, so pushes appear more slowly.

## Limitations
- Only `.html` pages are entrypoints (assets are inlined, not served standalone).
- The JS rewrites target known patterns (`location.href = …`, the `pageName`
  helper). If you change how navigation/page-detection work in the repo, re-check
  `patchJs` in `Code.gs`.
- `UrlFetch` has daily quotas (consumer Google accounts ~20k calls/day) — caching
  keeps normal use well under that.
