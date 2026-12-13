# Netlify landing page and editor

## Current production routes

| Address | Application |
| --- | --- |
| `https://lekhacaptions.com/` | Current React/Vite `Home` landing page |
| `https://lekhacaptions.com/Dashboard` | Editor from the same Vite build |
| `https://lekhacaptions.com/login` | Current app login page |
| `https://app.lekhacaptions.com/*` | HTTP 301 to the corresponding apex path, retaining the query |
| `https://api.lekhacaptions.com` | Railway API |

The apex site is `lekha-captions`. The existing `lekha-captions-staging` Netlify
site handles old app-domain bookmarks. Keep their VITE_ configuration aligned.
`landing-next/` is a legacy standalone build and must not replace the current
apex homepage. Source files remain available for reference.

## Build and publish

1. Use a reviewed immutable commit from current `main` with the required release
   checks passed. Capture the production frontend environment privately; never
   print environment values or upload backend credentials to the frontend.
2. From the nested application directory, run `npm run build:guarded` with its
   production VITE_ and release metadata. Deploy `dist/` with this directory's
   `netlify.toml`, which supplies the editor rewrites, security headers, asset cache
   policy and old app-domain redirect. Do not use `landing-next/netlify.toml`.
3. Create a draft on the existing apex site, verify the new landing page and
   `/Dashboard`, then publish that exact draft. Preserve the existing production
   lock. Publish the same app release to the old editor site when changing its
   redirect or frontend configuration.
4. Check `release.json`, homepage/editor HTTP 200 responses, JavaScript asset
   MIME types, editor reload, login navigation and old-domain HTTP 301 behavior.
   A hosting-only check does not replace signed-in upload/export acceptance.

The country-pricing endpoint is an Edge Function at
`netlify/edge-functions/visitor-country.js`, bound to `/__geo` by its exported
configuration. A static `dist/` upload alone does not contain this function.
Use a current Netlify CLI manual deploy from this application directory with
the existing site explicitly selected, so its build uploads static assets,
redirects, headers **and edge functions** together. Create a draft first and
retain the shared release-batch environment for that build. Verify `/__geo`
returns JSON with `Cache-Control: private, no-store`, rather than the SPA HTML,
before publishing. Do not create another site or link Git as a workaround.
See [Netlify's deployment reference](https://cli.netlify.com/commands/deploy/)
and [Edge Functions deployment guide](https://docs.netlify.com/build/edge-functions/get-started/#deploy).

The production deployment is manual. On 2026-10-04 the Netlify dashboard showed
no Git repository linked, despite obsolete repository metadata in the API.
Do not assume a GitHub push automatically publishes either frontend site.
Linking a repository requires a separate reviewed configuration change.

## Public contact settings for the next release

The [launch checklist](LAUNCH_FOLLOW_UP.md) records the billing hold.
After clearance, use only these approved public values from the ignored
`.env.production.local` for each relevant Netlify build context.

- `VITE_LEGAL_BUSINESS_NAME` and `VITE_LEGAL_BUSINESS_ADDRESS`
- `VITE_SUPPORT_EMAIL` and `VITE_SUPPORT_PHONE`
- `VITE_GRIEVANCE_OFFICER_NAME`, `VITE_GRIEVANCE_EMAIL` and `VITE_GRIEVANCE_PHONE`
- `VITE_FIREBASE_MEASUREMENT_ID` for the matching Firebase web app

Set both phone fields with the country code, even when the numbers match.
Rebuild after any change. Compare the static HTML and rendered footer,
contact page and policies with the approved details. Test the phone and
email link destinations. Never commit or upload the entire environment file.

## Public search checks for the next release

The guarded build runs `npm run test:seo` against the compiled site. For a
local check without uploading source maps, run `npm run build` followed by
`npm run test:seo` and `npm run perf:check`. Keep the static HTML files and
`404.html` in the publish directory. A blanket rewrite to the homepage hides
real 404 responses.

For HTML verification, set `GOOGLE_SITE_VERIFICATION` and/or
`BING_SITE_VERIFICATION` to the public token values before building.
Leave them blank for DNS verification. Keep verified tags in future builds
while that method is in use.

After adult consent the production app can resolve its GA4 ID through
Firebase web configuration. `VITE_FIREBASE_MEASUREMENT_ID` can supply the
matching fallback ID. Keep it blank in development to avoid test traffic.

On the draft, inspect raw responses for every sitemap URL. Confirm a unique
title, description, canonical, social preview and structured data. Check that
a nonexistent page and missing asset return 404. Open the editor, account,
admin and login URLs directly, including a query string. After publishing,
verify ownership in Google Search Console and Bing Webmaster Tools, submit
or check `https://lekhacaptions.com/sitemap.xml` and inspect representative
URLs. Check GA4 Realtime with a consenting adult test session and confirm
rejection blocks optional tracking. Record results in the log.

## Coordinated release metadata

Capture one full Git SHA, canonical version `git-<first 12 SHA characters>` and
UTC build-batch timestamp before building any artifact. Reuse those exact values
for both Netlify builds and all Railway app-service source rebuilds. Record the
batch once; do not choose a new timestamp independently for each publisher.

After the final reviewed commit is clean, prepare the shared values once:

```powershell
npm run release:batch -- --output=../.readiness/release-batch.json
```

The command rejects a dirty tree and refuses to overwrite an existing batch.
Keep the JSON with the local release receipts. Its `env` object contains only
public release settings; use the same values for frontend builds and existing
Railway services. The Dockerfile accepts `APP_BUILD_TIME` as a build argument
and records it inside both Python and render images. Pass
`CLAMAV_SIGNATURES_REFRESH` from the same batch to force the bounded signature
update during this release. Never reuse a previous batch file for new source.

Pass the SHA as `APP_RELEASE`/`VITE_APP_RELEASE`, the version as `RELEASE_VERSION`
and the timestamp as `APP_BUILD_TIME` to the frontend build. On Railway retain
its platform Git SHA and canonical version defaults, prepare the common
`APP_BUILD_TIME` with deployments skipped, then rebuild from the approved source.
Updating variables alone does not prove an old running image was rebuilt.
Preserve resource limits, spending controls, source pins and rollback IDs.

Before claiming completion, run `scripts/check-deployed-release.mjs` with the
expected full SHA and both private worker origins from the existing private
network. Public markers alone cannot establish private worker identity. A
hosting-only identity check also requires fresh authenticated customer acceptance.

## Settings

- Netlify `VITE_API_BASE_URL`: `https://api.lekhacaptions.com`
- Netlify `VITE_EDITOR_URL`: `https://lekhacaptions.com`
- Railway `ALLOWED_ORIGINS`: the apex origin; production currently also accepts
  `https://app.lekhacaptions.com` for transition compatibility.
- Firebase Auth must authorize `lekhacaptions.com`; keep Auth, Firestore and
  App Check. Cloudflare R2 CORS must permit the apex upload origin.
- Production media storage is R2. A legacy browser Firebase storage setting
  does not replace the backend MEDIA_S3_ configuration.

## 2026-10-04 acceptance

The current Vite app was published to the existing apex site as deploy
`6ac283e38b3b0905a54a3476`, preserving its production lock. Its release
`51db59053bb59830db9061def8666e4ac50583c8` has the exact source tree of merged
main `5f1345a1776f308bce4949d99ec6f8e9836af05f`. Required reviewed PR workflow
`37213343630` passed. A separate main workflow encountered two template-browser
navigation timeouts; no application source changed during this hosting cutover.

Live checks passed for `/`, `/Home`, `/Dashboard`, `/login`,
`/TermsAndConditions`, `/PrivacyPolicy`, assets, release identity and old-domain
redirect. Browser checks confirmed the current landing page, its editor link,
editor reload and login interface. A fresh authenticated upload/export was not
run for this hosting-only change. No cloud resources or credentials were added.

Netlify showed an overdue team-payment warning. The owner must resolve billing
to prevent an interruption; publishing the app does not resolve the balance.
