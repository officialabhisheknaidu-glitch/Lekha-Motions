# Lekha Captions release checklist

**11 December 2026 · Local work only · Release on hold**

The first two decisions are the support mailbox and the GitHub billing lock. The existing 10 AM reminder is for review only. Wait for the owner to confirm that billing is resolved and authorize the relevant actions before making live changes. No deployment, push, DNS change, external message, payment, purchase or paid load test is authorized by this list.

## Decisions for the owner

1. Identify the Spaceship account with the active Spacemail mailbox for support, or choose whether to restore it. The account checked on 11 December showed no subscription. Check other accounts before buying anything. Never send passwords, recovery codes or private keys in chat.
2. Resolve the [GitHub billing restriction](https://github.com/settings/billing) preventing scheduled jobs from starting. Confirm which hosting or ad billing issues remain. Keep existing spending limits in place.
3. Confirm the refund terms, taxable amounts and seller identity for INR and USD orders. Decide who issues tax invoices and credit notes. Provide a redacted example or approved format, including numbering rules. Confirm the rights to promotional footage, screenshots, fonts, branding and sound.
4. For financial reporting, provide matching private statements for one UTC day and a documented exchange rate. Confirm how to allocate fixed monthly charges. Approve any future reward amount and fraud rules separately. Ordinary link sharing requires no reward.
5. Approve a specific release revision and rollback plan when ready. Real payments, refunds, external test messages, ad changes, shared Git history changes and paid capacity checks each need appropriate authorization.

## Engineering work in release order

Use [the launch follow-up](LAUNCH_FOLLOW_UP.md) for the original evidence, provider links, contact settings, asset list and search results. Record a date, revision and private evidence reference against each check. Skip checks superseded by newer evidence.

### 1. Customer support and privacy

- [x] Local support now offers contact alternatives when ticket submission fails, an invoice request path and an admin view of open cases with deadlines. Verified delayed translation and draft isolation across account switches in a local browser.
- [ ] Confirm the mailbox exists. Both authoritative nameservers previously returned no root MX record. After authorization, restore the provider's exact records without disturbing existing DNS. Verify external receipt and reply, a ticket alert, complaints, security reports and fallback phone links. Outbound Resend success cannot prove inbound delivery.
- [ ] Review [PR 93](https://github.com/abhishek144-creator/lekha-captions/pull/93) and reconcile the privacy changes with the latest upstream and other local work in a clean release candidate. The checkout was five commits behind the tracked main branch and included untracked work from several chats. Do not publish this directory. Repeat the account A → B → A test on that candidate, including stale requests and account changes during upload, feedback and checkout.
- [ ] Check administrator MFA, recovery access, backup codes, token revocation and a second recovery route. Keep personal data out of public evidence. Author metadata in commit `8711ef9d9651` requires a separately approved plan with backups if shared history is ever rewritten. Review the security contact and refresh security.txt before 14 February 2027.

### 2. Alerts, backups and file deletion

- [x] Six offline scenarios cover the website, API release agreement, missing and null mail records, credentials and a healthy run. Admin can inspect current and previous UTC backup status. A synthetic restore test compares account, credit, payment and draft data.
- [ ] Confirm an actual scheduled authenticated GitHub run after billing recovery. The [inspected run](https://github.com/abhishek144-creator/lekha-captions/actions/runs/48808203267/job/150064257906) was prevented from starting. Test Sentry alerts and source maps, queue and backup failures, and the configured operator notification destination. Verify API, site, render, transcription, scheduler, Redis, antivirus and rollback readiness on the same release. Preserve existing capacity and spending controls. If another render fails, capture the job reference and correlated worker logs.
- [ ] Check the latest R2 backup manifest and 14-day rotation. Perform a real restore into an isolated, access-restricted database with outbound mail, payments, workers and user traffic disabled. Compare sampled accounts, payment records, credit balances, drafts, revisions and deletion records. Reapply post-backup deletions before any recovery cutover. Record restore time, data loss window and cleanup. Never restore over production as a test.
- [ ] Verify private bucket access, signed-link expiry, Firestore TTLs, cleanup job status, unfinished uploads, transient failures and manual deletion. Check a sixth export, multiple renders from one source, another user's file and the ability to relink expired media. Check deletion holds and the shared transcript cache separately. Confirm processor agreements and close [the compliance evidence gap](COMPLIANCE_CHECKLIST.md) only after verification.

### 3. Paying customer experience

- [x] Local browser checks covered simulated checkout, upload interruption, account switching, corrected draft recovery, relinking and a stalled download recovered with identical bytes. Local backend tests exercise payment verification and credit accounting. Failed background work can now place an account notice with a support reference.
- [ ] On the approved candidate test real sign-in, a fresh upload, speech recognition, captions, corrections, save, refresh, MP4 export, interrupted download and recovery. Include Hindi, English and Hinglish, a physical Android phone and iPhone, slow networking, portrait layout and keyboard access. Check one debit per successful export, zero for failed work and no extra debit on recovery. Confirm notifications appear only for the right account and stop after deletion.
- [ ] Exercise Razorpay test mode first. Check domestic and international checkout, cancellations, failures, delayed or duplicated webhooks, refund and dispute handling, top-ups and entitlement expiry. Reconcile orders against the payment ledger. Do not make a real charge or refund without approval.

### 4. Service email and invoices

- [x] Transient Resend requests retry up to three attempts with the same idempotency key. The account links to invoice help. Current receipts are payment acknowledgements. Automatic tax invoice issuance remains open.
- [ ] Verify sender and reply routing, welcome, payment receipt and expiry reminders, duplicate suppression, bounces and a delivery failure. Check Railway API and scheduler configuration, then retire any superseded key with approval. In-process retries can be lost when a worker exits. Add a persistent mail queue if guaranteed replay across restarts is required.
- [ ] Verify merchant-generated invoice coverage and actual tax treatment. If separate invoicing is required, implement the approved seller details, numbering, payment mapping, duplicate prevention, corrections, delivery and retention before enabling it.

### 5. Revenue and costs

- [x] Admin can choose a UTC day and review supplied revenue, refunds, payment fees, tax, hosting, provider expenses and contribution. Missing deductions or required AI evidence leave contribution unknown. Repeat actions count events, not distinct people.
- [ ] Reconcile at least one real day and one full month against private statements. Include transcription without export, failed processing, Netlify, Firebase, Railway, R2, OpenAI, Sarvam, payment fees, taxes, refunds, FX and advertising. Compare per-plan costs at full usage, especially annual Pro. Include payroll, subscriptions and any remaining costs before calling the result operating profit. Provider balances and invoices are not fetched automatically.
- [ ] Agree on definitions for active accounts, conversion, monthly unique payers, repeat customers and cohort retention. Count each account once within the chosen window. Never sum daily unique counts to estimate monthly users. Check totals against the ledger before publishing financial or customer trends.

Run `python scripts/analyze_export_observations.py --help` from the app folder for the local importer. Supply completed and failed export observations with UTC timestamps and job IDs. A private `--daily-hosting` JSON file uses a date, USD currency and `service_cost_usd` with `railway` and `cloudflare_r2` required. Include `netlify`, `firebase` and `other_infrastructure` as applicable. Use explicit zero only for a confirmed zero charge.

Use a separate `--provider-invoice` file for each provider with `provider`, `invoice_id`, `currency`, `original_net_cost` and `net_cost_usd`. Include only the allocated day, never a whole month for each day. Pass the matching `--business-evidence`, exchange rate, marketing spend, gross revenue, activations, refunds, fees and sales tax. Keep input and output files private. Review the output locally before any separately approved admin import for the same date.

### 6. Retention, analytics and search

- [x] There is a manual plan renewal path, repeat purchase and export counters and an optional satisfaction score sent only with confirmed feedback. Automatic renewal remains off.
- [x] Another chat verified Google and Bing, submitted the sitemap and confirmed the GA4 association. Both search tools discovered ten live URLs on 11 December. No repeat ownership submission is needed.
- [ ] Check actual indexing and crawl errors. After an approved release, verify discovery of all 13 local public routes, canonical links, social previews, redirects and mobile performance. Check current consent behavior, withdrawal, signup and purchase attribution in GA4 and Ads without duplicate conversions. Confirm advertising access and billing separately. Keep campaigns and spend unchanged.

### 7. Growth and longer-term work

- [x] The account offers a generic share link with campaign attribution. No customer ID, financial reward, commission or credit is attached.
- [ ] Assess referral economics before introducing codes or payouts. Define eligibility, self-referrals, fraud checks, refund reversals and caps. Review directory listings before submitting anything. Consider Hindi and regional interface translations, team collaboration, affiliates and enterprise sign-on as separate product decisions. Do not reopen retired hosting migrations or superseded visual changes from old chats.

## What happens to videos

Lekha provides temporary processing storage. The current limits are 500 MiB per source and three minutes per video. Pending direct uploads default to two at a time, 1 GiB outstanding and twelve starts per hour. These limits do not describe a permanent account library. Save original footage and downloaded results separately.

| Data | Local policy and intended cleanup |
| --- | --- |
| Uploaded source | Scheduled after six hours. Accepted processing can extend availability by scheduling up to two hours from job acceptance, capped at 24 hours from upload. |
| MP4 | Free and Starter two hours, Creator 24 hours, Pro 72 hours. The local fix separates five visible history entries from file expiry. Explicit deletion also checks older variants of the same source. |
| Cloud draft | Latest caption draft plus five rotating revisions. Media can expire first. The original may be needed to resume work. |
| Cache and recovery | Shared transcript cache targets 24 hours, export job records seven days, nightly database backup pruning 14 days. Database backups do not provide a video archive. |
| Physical cleanup | A scheduled sweep runs about every 15 minutes and can retry failures. [Bucket fallback rules](RAILWAY_DEPLOYMENT.md) specify two days for uploads, four for exports, three for render cache and one day for unfinished multipart uploads. Verify the actual bucket before relying on these settings. |

The policy windows are separate from the time storage is physically reclaimed. There is no change to customer storage entitlements in this review.

## Review coverage and limits

Local checks passed on 11 December 2026. The backend suite passed 663 tests and 157 subtests. The frontend suite passed 385 tests across 44 files. All 367 release contract checks, the browser and offline contract suite, lint, type checking, the local build, 13-page SEO checks and performance budgets passed. The build warned about chunks over 500 kB. Recheck the complete editor and visual test matrix on the clean release candidate. Synthetic data and simulated checkout do not verify live service behavior.

Screened 339 active and archived chat entries. Reviewed recent messages in 303 other project-matched chats, checked additional candidates and went further back in longer histories where available. The review used available summaries and selected messages, the development log, repository changes, launch evidence and pull request status. Imported, truncated and unrelated conversations may have gaps. An old request is not authorization to act today. No production change or paid acceptance test was performed in this pass.
