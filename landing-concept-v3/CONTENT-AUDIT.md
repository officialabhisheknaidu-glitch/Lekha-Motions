# Content and evidence audit

Reviewed 12 December 2026 against the supplied E: working tree, including uncommitted source. Paths below are relative to its inner caption-studio-publish-main folder unless indicated. The design branch starts at cf9d36a9. The original tracking ref origin/main was five commits ahead at 57b7b924. The working catalog and that tracking ref have the same Git blob 924bc47417f6494173e4b05d768328ea8135f5a5. This is a source review. No live payment, API, upload, analytics or deployment test took place.

## Product and copy decisions

| Decision | Evidence and discrepancy |
| --- | --- |
| Sign-in and CTAs | landing-next/lib/site.js gives https://lekhacaptions.com/Dashboard?entry=editor. The old black concept points to a different subdomain. Use the current default, open a local disclosure, then let visitors decide whether to leave. Plan links do not preselect a checkout. Support and policy paths match landing-next/components/Footer.jsx and the corresponding app folders. |
| Hero | landing-next/app/page.js uses two editor CTAs, three stats and feature illustrations. src/pages/Home.jsx assembles HeroCinematic, FeatureIndex, UseCaseReel, WorkflowPlayhead, TemplateShowcase and PricingSection. The new hero has a distinct demo action. The seven silent photographic sequences are original copy for sample use cases. No speaker identity, endorsement, generated transcript or customer relationship is implied. |
| Input and workflow | src/components/dashboard/UploadModal.jsx accepts MP4, MOV, WebM, MKV and AVI and offers automatic language detection or caption output selection. H.264 is the recommendation from landing-next/lib/faq.js. The 120–180s marketing range is a suggested use case. backend/entitlements.py and the catalog set a 180s maximum across all plans. |
| Editing | src/components/dashboard/CaptionEditor.jsx, SelectedWordOutline.jsx, useWordGestures.js, src/lib/wordStyleEdits.js and templateApplication.js support text, timing, placement, per-word customization and templates. The demo lets visitors customize a caption, while the word-placement film demonstrates individual edits. |
| Styles | The Next FAQ says 25+, while HomePricingSection.jsx and the black concept say 100+. Neither is used as a verified inventory. basicTemplateCatalog.js contains styled presets such as t-36, t-103, t-16 and t-57. The four illustrative treatments interpret color emphasis, background, italic type and offset shadow. templateMotionConfig.js confirms word staggering. The sample labels, fonts, effects and timings are design studies, not promised preset names or pixel matches. Both October videos are original silent marketing demos and may portray staged states. |
| Languages | The eight sample choices exist in src/lib/captionLanguages.js. UploadModal.jsx calls them caption output languages. src/pages/Dashboard.jsx preserves the source track for translation. A list of output locales cannot prove the transcription count or provider availability. The earlier black concept's 115+ language claim is omitted. The local sample is a silent clip with three prewritten lines in each language. The separate language section shows the first line. Arabic uses RTL. No AI calls or uploads occur. |
| Translation mismatch | PricingModal.jsx and both Next pricing surfaces advertise translation for Creator and Pro. Dashboard passes onTranslate without a tier gate. backend/language_api.py calls _reserve_ai_quota and backend/settings.py sets daily translate quotas of 5, 20, 60 and 200 across Free through Pro. Quotas do not establish a commercial guarantee. The comparison shows included for Creator and Pro, check app for Free and Starter. Product owners should reconcile this before any public use. |
| Export | ExportPanel.jsx has MP4 rendering, SRT, WebVTT and text actions. backend/settings.py PLAN_EXPORT_PRESETS and backend/entitlements.py _resolve_export_preset allow 1080p at up to 30 fps for Free and Starter, 4K up to 30 for Creator and 4K up to 60 for Pro. These are ceilings. No promises about upscaling or render times. PricingModal.jsx advertises no watermark on paid plans. No watermark claim is made for Free. |
| Privacy | The local preview runs without storage, external requests or tracking. It has no file input. App privacy text defers to the existing policy. The preview is marked noindex and nofollow. |

## Pricing and enforcement

The runtime snapshot in scripts/plans.js includes the full shared/planCatalog.json. The independent QA fixture is qa/catalog.json. Both came from the same source. Amounts are in integer minor units. The existing top-up SKUs are conditional purchases inside the editor and are excluded from the new-plan selector.

| Plan | 30 days INR / USD | 365 days INR / USD | Credits by term | Exports in rolling 24h | Download window |
| --- | --- | --- | --- | --- | --- |
| Free | — | — | 3 initial credits | 3 | 2h |
| Starter | ₹299 / $3.99 | ₹2,500 / $39.99 | 15 / 180 | 5 | 2h |
| Creator | ₹499 / $4.99 | ₹4,500 / $49.99 | 45 / 540 | 7 | 24h |
| Pro | ₹799 / $5.99 | ₹6,500 / $59.99 | 120 / 1,440 | No daily export cap | 72h |

- The Next standalone pricing route says 3 and 5 daily. The old black concept also says Starter lasts two minutes per clip. The current HomePricingSection, PricingModal and catalog support 5 and 7 daily and three minutes. backend/export_jobs.py evaluates recent timestamps over 86,400 seconds, checks expiry and balance, and debits a credit on a recorded successful video export. Pro still requires credits. Separate AI quotas and service controls apply.
- Free lifetime transcriptions are distinct from the three initial video credits. backend/entitlements.py checks lifetime usage and settings.py reads the catalog's lifetime value. No daily refill is advertised.
- backend/billing.py applies the full plan credit allocation and computes expiration in days. PricingModal.jsx specifies a one-time payment with unused credits expiring at term end. No auto-renewal. Annual discounts are rounded percentages of 1 − annual price ÷ (12 × monthly price). INR gives 30%, 25%, 32%. USD gives 16%, 17%, 17%. Checkout controls final totals and regional terms.
- This experiment uses INR and yearly by default. The design never infers location or initiates checkout.

## Assets and provenance

The official icon is an unchanged copy of landing-next/public/lekha-icon.svg. The brand typefaces and Inter are from marketing/brand/fonts and backend/flat_fonts. Body.woff is a Latin subset of Inter-lekha-w500.ttf. See assets/FONT-LICENSES.txt. Original Indic fallback fonts are included. Japanese and Arabic depend on local system coverage.

The morning sample is a smaller H.264 encode of public/dev-sample.mov with its own poster. The two October films and posters are copied unchanged from landing-next/public/landing. The films are silent. Text descriptions accompany playback.

Photographs were selected from free photo pages under the [Unsplash License](https://unsplash.com/license), retrieved as 720 × 1000 WebP crops and compressed to 576 × 800 for the page. Linked pages identify their photographers. These are editorial illustrations of formats, with no claim that the subjects use Lekha. Review likeness and trademark clearance before public advertising.

- [studio.webp](https://unsplash.com/photos/a-man-wearing-headphones-sitting-in-front-of-a-microphone-AfyG-yQj0FA)
- [day.webp](https://unsplash.com/photos/smiling-woman-with-curly-hair-under-a-bright-blue-sky-zvLGQVgWgfs)
- [ramen.webp](https://unsplash.com/photos/a-bowl-of-ramen-with-noodles-being-lifted-with-chopsticks-tyqweMeRYFY)
- [street.webp](https://unsplash.com/photos/nighttime-in-a-city-with-neon-signs-cbwlHckGxAk)
- [music.webp](https://unsplash.com/photos/woman-with-large-afro-and-sunglasses-wearing-red-shirt-RSkczsSWySE)
- [track.webp](https://unsplash.com/photos/a-shirtless-man-runs-on-a-red-athletic-track-wq2qkqvNjjo)
- [lake.webp](https://unsplash.com/photos/hiker-by-mountain-lake-F2UHm1wSk6c)

