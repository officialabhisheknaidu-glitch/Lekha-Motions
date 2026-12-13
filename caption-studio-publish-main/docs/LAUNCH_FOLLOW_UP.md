# Lekha Captions launch follow-up

**11 December 2026. Deployment remains on hold until the owner confirms billing is resolved and approves the update.** The owner separately approved adding Lekha to Bing, verification-only DNS records for Google and Bing, and both sitemap submissions. Leave hosting, billing, website releases and unrelated DNS records unchanged. The reminder is for review only. On 11 December the owner also approved the matching Analytics connection and identified Spacemail as the intended inbox provider.

## Launch blockers and next decisions

| Priority | Evidence on 11 December | Next action |
| --- | --- | --- |
| Customer care | Both authoritative nameservers returned no root MX record. The signed-in [Spacemail Manager](https://www.spaceship.com/application/spacemail-manager/) offered a plan and [Subscription Manager](https://www.spaceship.com/application/subscriptions/) showed no subscriptions. Support, complaints and security reports use the same address. | Confirm the Spaceship account that holds the active mailbox or decide how to restore service. Check the mailbox exists before authorizing any [mail routing changes](https://www.spaceship.com/en-GB/knowledgebase/spacemail-dns-records-third-party-domain/). Verify incoming mail, replies, bounce handling and actual operator alerts. No purchase, test email or mail DNS change was made. |
| Billing and monitoring | All 100 scheduled monitor runs returned by GitHub for the deployed commit failed. The [inspected job](https://github.com/abhishek144-creator/lekha-captions/actions/runs/48808203267/job/150064257906) was prevented from starting by GitHub's billing lock. | After resolution, confirm a successful scheduled run including protected customer checks, then test alert delivery with approval. The passing manual probes below do not restore monitoring. |
| Public Git history | The privacy scan of 570 revisions returned zero current findings and one author email in commit `8711ef9d9651`, reachable from `origin/main` and ten other remote-tracking branches. | Coordinate scope, backup and explicit approval for any shared history rewrite. Recheck remote refs and rerun the unchanged privacy audit. A mailmap leaves the raw address in history. No refs were changed. |
| Compliance evidence | The launch evidence check still has one open item in [the compliance checklist](COMPLIANCE_CHECKLIST.md). | Verify account-specific processor agreements, real inbox coverage, retention and holds, deployed expiry settings and the privacy journeys below. Leave this open until there is evidence. |
| Release integrity | The working branch is five commits behind `origin/main` with other work in progress. Of the 92 paths changed upstream in the app directory, 79 matched local content after text line-ending normalization and 13 differed. | Review the differences, including export recovery, configuration, marketing and test files, in isolation. Include the untracked launch files. Do not deploy the working directory. |

## Owner details and decisions

- [x] The owner confirmed the seller, full public address with PIN, customer-care and grievance phone number, named officer and shared support mailbox on 11 December. The ignored local settings hold separate fields so each contact can change later. The local production build rendered the address and working telephone links on all 13 public pages.
- [x] The GA4 measurement ID in three saved configurations matched the Firebase web configuration for this project and app. The local production settings now include this fallback. Google and Bing ownership is verified by DNS.
- [ ] Confirm the refund terms and taxation of the amounts in the plan catalog, including INR and USD. Verify the seller and jurisdiction match the merchant account, invoices and governing terms. Do not promise a specific tax breakdown before checking the actual checkout.
- [ ] Confirm rights to the brand kit, screenshots and demo recordings, including any identifiable people, source footage and sound. Keep evidence in private storage.
- [x] The owner confirmed the service is entirely online. Skip Google Business Profile.

## Local work verified

Run `npm run check:public-local` from the app folder to build into the ignored `tmp/public-launch-check` directory and check public routes, configured contact links, metadata, sitemaps and size budgets. This command has no deployment or source-map upload step. Keep the release workflow separate.

- [x] Disabled the four stale September release overrides in the ignored local production settings. The build now uses Git metadata by default. A local build from a dirty checkout identifies its base commit only. Set the final release values together on the clean approved revision.

- [x] About, Contact and Pricing are public pages in the app, static HTML and sitemap. Pricing uses the existing catalog and checkout. All 13 public routes have an initial heading, unique metadata, canonical, social previews and structured data.
- [x] Policy and account screens describe deletion exceptions. The public contact details come from shared configuration. Unsupported popularity and universal-language claims were removed from the current sales surfaces.
- [x] Support collects optional troubleshooting details only for technical issues. Payments have an optional payment reference. Privacy and complaint requests can be submitted without signing in or accepting unrelated terms. A successful response supplies a copy of the recorded fields and ticket deadlines.
- [x] Optional measurement respects rejection and withdrawal across tabs. The production Firebase SDK can discover GA4 configuration after adult opt-in. An explicit measurement ID is optional. The local tests do not show that production events have arrived.
- [x] The local production build passed the CSS and JavaScript budgets. Both demo videos defer media requests until visible. Browser layout checks passed at 320, 375, 390, 768 and 1366 pixels. The browser test used a simulated complaint response and blocked off-site requests.

- [x] Contact and Refund Policy open a preselected refund ticket. A failed submission keeps the draft and offers another contact route. Both links, optional payment ID, retry and complaint copy passed isolated tests. The [fallback log](SUPPORT_TICKET_LOG.csv) now tracks the intake channel, copies, deadlines and responses for the shared inbox.
- [x] Local production builds exclude the two editor-only videos, saving 60,268,511 bytes. Static controls wait for React before accepting input. Links and native FAQ disclosures stay available. The pricing page displays prices at full opacity during startup.
- [x] The mobile upload test verified an unchanged video rectangle and touchable overlapping panels for all seven tabs at 390 x 844. Picking a template closed the panel and retained the applied selection. The editor suite also covered saving, recovery, styling, timing and export preparation. Real-device acceptance stays open.
- [x] npm reported zero vulnerabilities in the app and in `landing-next` after compatible lockfile updates. No audit exceptions were added. Frontend unit tests (381), backend tests (653 plus 157 subtests), release contracts (367), lint, type checks, operational checks and interrupted download recovery passed. Test doubles did not create live orders or support cases.
- [x] Extended automated accessibility checks to About, Contact and Pricing. Browser coverage includes Chromium, Firefox, WebKit and two mobile profiles. The wider suite exposed startup and pricing contrast problems and intermittent Firefox timeouts. After the fixes, all 25 targeted homepage, pricing and storage checks passed. All 15 final FAQ, pricing and release-identity checks passed across those profiles. Repeat the full suite on the clean release candidate.
- [x] The final local-only build passed seller and contact link checks on 13 pages, crawl metadata, 404 handling and size budgets. Initial JS and CSS were 174.3 KB and 34.3 KB compressed. Vite still warned about individual chunks above 500 KB. The project budget for an editor chunk is 750 KB before compression.
- [x] Template motion parity passed for 42 advanced, 20 right basic and 20 left templates plus 15 legacy motion classes. Repeat the complete visual and export comparisons on the approved revision.

## Live search and performance baseline, 11 December 2026

These checks cover the public site before the next release. The search account setup below is separate from website deployment.

### Google Search Console

- [x] [robots.txt](https://lekhacaptions.com/robots.txt) advertises the [live XML sitemap](https://lekhacaptions.com/sitemap.xml). All 10 listed URLs returned HTTP 200 with HTML. This confirms reachability only. The reviewed local sitemap adds About, Contact and Pricing at the same sitemap URL.
- [x] Verified the Google domain property for `lekhacaptions.com` by adding a root TXT record in [Spaceship Advanced DNS](https://www.spaceship.com/application/advanced-dns-application/). Both authoritative nameservers returned both verification records. All nine pre-existing records were preserved. Keep both new records in place.
- [x] Submitted [sitemap.xml](https://lekhacaptions.com/sitemap.xml) on 11 December 2026. [Google Search Console](https://search.google.com/search-console/sitemaps?resource_id=sc-domain%3Alekhacaptions.com) confirmed successful processing and discovered 10 pages. The [page indexing report](https://search.google.com/search-console/index?resource_id=sc-domain%3Alekhacaptions.com) is still processing.
- [x] [Search Console associations](https://search.google.com/search-console/settings/associations?resource_id=sc-domain%3Alekhacaptions.com) confirmed the GA4 connection to Firebase property `captionstudio-9dfde` (550964588), data stream `caption studio`. The Analytics home report included a Lekha Captions page title. Check consent and Realtime on the eventual release.
- [ ] Review indexing and crawl reports once available. The new property had no robots report yet. The public robots file itself returned HTTP 200 with the correct sitemap.

### Bing Webmaster Tools

- [x] Signed in and added `https://lekhacaptions.com/` to Bing. Chose [manual CNAME verification](https://www.bing.com/webmasters/help/add-and-verify-site-12184f8b). No Google account access was shared with Bing.
- [x] Verified Bing ownership using the assigned CNAME pointing to `verify.bing.com`. [Bing Webmaster Tools](https://www.bing.com/webmasters/sitemaps?siteUrl=https%3A%2F%2Flekhacaptions.com%2F) accepted the same live sitemap on 11 December 2026.
- [x] The first Bing sitemap crawl on 11 December showed Success and 10 discovered URLs. Discovery does not guarantee indexing.

### Google Business Profile and software directories

- [x] [Google Business Profile](https://support.google.com/business/answer/13762416?hl=en) is inapplicable to this online-only service. No profile was created and no address was submitted.
- [x] A public search found no exact Lekha Captions result on G2, Capterra, Trustpilot, AlternativeTo or Product Hunt. Check each directory internally before creating a profile. [G2 excludes beta products](https://documentation.g2.com/help/docs/finding-or-listing-a-product-on-g2) and requires a business audience. The editor identifies itself as public beta.
- [ ] Review the following [AlternativeTo](https://alternativeto.net/faq/) draft with the owner. Confirm the account, eligibility and permission to submit. Use only approved media and disclose the vendor affiliation. Do not post a customer review as the seller.

**Lekha Captions** · [Website](https://lekhacaptions.com/) · Web app · Proprietary · Free tier with paid plans

> Lekha Captions turns speech into editable captions for short videos. Upload a recording, review the transcript and adjust timing, word placement and animated styles in your browser. Export a captioned video or download SRT or WebVTT subtitles. Transcription and translation options vary by language.

Suggested tags include subtitling, automatic transcription, video editing and animated captions.

### Live Core Web Vitals

Google PageSpeed Insights reported these Lighthouse lab results at 3:54 PM IST. Both reports showed **No Data** for real users. Leave the field assessment open. Total blocking time does not measure INP.

| Homepage | Performance | LCP | CLS | Total blocking time |
| --- | ---: | ---: | ---: | ---: |
| [Mobile](https://pagespeed.web.dev/analysis/https-lekhacaptions-com/q7c8bq70ndu7g6j9m2e3uh?form_factor=mobile) | 98/100 | 1.1 s | 0.003 | 10 ms |
| [Desktop](https://pagespeed.web.dev/analysis/https-lekhacaptions-com/q7c8bq70ndu7g6j9m2e3uh?form_factor=desktop) | 97/100 | 1.0 s | 0.002 | 0 ms |

- [x] Both demo posters now wait for the cards to reach the viewport in the local build. No initial demo requests at 390 or 1440 pixels. Both videos and posters loaded after scrolling. The proposed Netlify cache policy for public demo media is seven days.
- [x] Internal measurement now uses the web-vitals library for LCP, CLS and INP under the existing consent and App Check rules. Keep the legacy `perf.inp_candidate` separate from `perf.inp`. These internal samples cover eligible sessions only and do not populate Google's Chrome UX Report.
- [ ] Re-run both lab tests once deployed. Review the render-blocking stylesheet, demo image sizes, cache headers and unused JavaScript against that release. Check [Google's field report](https://developers.google.com/speed/docs/insights/v5/about) when it has enough visits over the rolling 28-day window. Record 75th percentile LCP, INP and CLS separately by device.

## Current live site checks

- [x] The frontend, API version and health responses matched `57b7b92491805998cd31daf36ebff1b463f76cd0` and the build time `2026-11-03T18:50:47.145Z`. Readiness was true. All six Google and Cloudflare DNS checks and four unauthenticated API probes passed. Private worker and signed-in checks remain open.
- [x] The www and app redirects preserved the tested paths. The [regional pricing endpoint](https://lekhacaptions.com/__geo) returned only the country code IN with private, no-store caching.
- [ ] Replace the old homepage fallback during the approved release. Live About, Contact, Pricing and a nonexistent path returned the generic HTML shell with HTTP 200. Locally, the three pages have their own HTML and the unknown path returns 404.

## Review before any release

- [ ] Reconcile the intended changes with current main in isolation. Include new untracked route, contact, receipt, SEO, test and license files. Preserve unrelated local work. Rebuild from the reviewed revision and record its SHA.
- [ ] Review [processor coverage](PROCESSOR_REVIEW.md), [privacy operations](PRIVACY_OPERATIONS.md), [incident response](INCIDENT_RESPONSE.md), support inbox coverage and [ticket handling](SUPPORT_TICKET_WORKFLOW.md). Verify retention and transfer arrangements against the production accounts. Confirm which active account holds Spacemail. Verify support and security reporting before relying on the shared mailbox. Review the expiry of `/.well-known/security.txt` before 14 February 2027.
- [ ] Review the [2026 e-commerce amendment effective 1 January 2027](https://consumeraffairs.gov.in/public/upload/files/E%20Commerce%20Amendment%20Rules%202026_1789128659.pdf) for applicability, including the National Consumer Helpline convergence process, contact disclosures, complaint copies and deadlines. Verify email and offline complaints also get a copy. Confirm the phased [DPDP commencement schedule](https://www.meity.gov.in/static/uploads/2025/11/c56ceae6c383460ca69577428d36828b.pdf) with the legal reviewer.
- [ ] Inspect old documents, legal holds, overdue records and restore procedures before applying any Firestore expiry policies. Check the media lifecycle, cache expiry, backups, deletion markers and financial retention separately.
- [ ] Confirm an isolated restore from a current backup. Check the production configuration values privately. For search ownership, keep existing DNS verification if valid. HTML verification uses public `GOOGLE_SITE_VERIFICATION` and `BING_SITE_VERIFICATION` tokens only. Never put credentials in this checklist.

## Live work after approval

- [ ] Once billing is resolved and the owner authorizes release, copy only the approved public contact settings and the matching GA4 fallback from the ignored `.env.production.local` into the production build settings as described in the [release guide](NETLIFY_DEPLOYMENT.md). Check the seller, address with PIN, both phone links, officer and shared mailbox on the draft. These values do not travel with Git.

| Done | Area | Verification and evidence |
| --- | --- | --- |
| [ ] | Deployment | Follow the [release guide](NETLIFY_DEPLOYMENT.md). Verify the draft first. Coordinate API and frontend policy versions, workers and rollback. Record the final version, release SHA, health checks and timestamp. |
| [ ] | Public site | Check all 13 sitemap URLs, robots.txt, HTTPS, redirects, real 404s, noindex app pages, direct editor/account links, mobile layouts, keyboard navigation, fonts, demo loading and the regional currency endpoint. |
| [ ] | Mobile editor | On a real phone, upload a clip and open Templates, Captions, Style, Text, Animate, Layers and Timeline. Check that the video keeps its size and position, including when switching tools with a caption selected. Pick a template in both galleries and verify each panel closes immediately. Check portrait, landscape, scrolling and swipe-down dismissal. |
| [ ] | Search | After the approved release, check that both services read the updated [sitemap.xml](https://lekhacaptions.com/sitemap.xml) with all 13 URLs. Inspect About, Contact and Pricing, crawl errors, canonical selection and indexing. Ownership verification and initial submission are complete. |
| [ ] | Analytics | Confirm the correct Firebase web app and GA4 property. Check Realtime with adult opt-in, reject and withdraw across tabs. Verify no optional events before permission, check Google Ads conversion deduplication and check that the existing Search Console link is reporting. |
| [ ] | Performance | Record mobile and desktop PageSpeed results and field LCP, INP and CLS when enough real traffic exists. Check external font and monitoring script requests with actual provider settings. |
| [ ] | Privacy and support | Verify new and returning Google sign-in, minor refusal, nominee management, export and deletion with test accounts. Check actual ticket delivery, alert routing, copied complaint text, email fallback, 48-hour acknowledgement, month-end deadlines, holds and sample expiry. |
| [ ] | Payments | Check [Razorpay website details](https://razorpay.com/docs/payments/dashboard/account-settings/business-website-details) against `/about`, `/contact`, `/pricing`, `/termsandconditions`, `/privacypolicy` and `/refundpolicy`. Verify INR/USD totals, taxes, invoice identity, cancellation, refund, webhook replay, credits and failed payments. Get explicit approval for real charges or refunds. |
| [ ] | Product | Verify a signed-in upload, transcription, save, refresh, export, MP4 download and recovery. Confirm exactly one credit on success and none on failure. |
| [ ] | Listings | Check eligible software directories for existing profiles. Get approval before publishing a listing or inviting genuine customer reviews. |

Record dates, owners, results and private evidence references here or in the release log. Leave unverified items open.

## Asset evidence

The current homepage uses the October template and word-placement MP4/JPG pairs under `public/landing/`. The social preview uses `template-showcase-1.jpg`. Check the July pairs, both showcase JPGs, brand SVGs and app icons before distributing the build. The local build omits `public/launch-video.mp4` and `public/dev-sample.mov`. Check any old incoming links to those files before release. Public assets are reachable even if no visible link uses them.

The installed Lucide ISC notice is included in `public/lucide-license.txt`. The [font notices](../FONT-LICENSES.txt) include the SIL Open Font License and copyright information for 33 local TrueType files in the three font directories, including the renderer. Keep the license and notices with distributed copies. Review additional runtime fonts and template assets against their original sources. Metadata alone does not establish ownership of the recordings or brand assets.
