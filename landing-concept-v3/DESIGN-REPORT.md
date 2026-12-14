# Make every word pop.

The starting point is the moment a creator selects a single word. The hero borrows its four handles, tilted baseline, cursor and marigold fill from that editing gesture. It continues into a fan of captioned portrait frames, then gives the visitor the controls. The spoken line becomes an editable visual element, a translation sample and finally the invitation to start.

## Direction studies

These are qualitative design judgments, made before implementation. High means the direction naturally supports the criterion. Medium requires additional design work. Low indicates a likely compromise.

| Direction | Originality | Finish | Brand | Product | Conversion | Emotion | Mobile | Performance | Feasibility |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Living type | High | High | High | High | Medium | High | High | High | High |
| Cinematic timeline | Medium | High | Medium | High | Medium | High | Medium | Low | Medium |
| Global voice | High | High | High | High | Medium | High | High | High | Medium |
| Editing canvas | High | Medium | High | High | High | Medium | Medium | Medium | Medium |
| Editorial posters | High | High | High | Medium | Medium | High | High | High | High |

The opening combines living type and multilingual posters. Visitors can see several caption treatments together without decoding a miniature dashboard. The editing canvas becomes a focused, local experiment with four treatments. The cinematic idea survives in chapter links into real footage. This keeps the first screen light and gives visitors a reason to explore.

The first experiment embedded an editor and font inside a large HTML file. Black Studio explored a gold-on-black stage and separate style examples. Both put copy and demonstrations side by side. This concept leads with a typographic statement above a shared photo strip and uses the dark surface only where the visitor works or finishes.

## Design system

| Element | Treatment |
| --- | --- |
| Paper and ink | #FFFCF6 paper, #121212 text, #151514 editing surface, #55534F secondary text, #DCD9D1 rules. The warm page continues the cream brand reference. |
| Emphasis | #FFCC36 for handles' fill area, actions and highlights. #FFCE46 for the language field. The brighter yellow retains the official amber icon and makes black type legible on a selected word. |
| Type | Bricolage Grotesque 96pt ExtraBold for headlines, Fraunces 144pt SemiBold Italic for emphasis, Inter 500 for UI and JetBrains Mono for small timing and chapter labels. Hero caps at 144px. Body copy is usually 16px. |
| Scripts | Local or bundled Devanagari, Bengali, Telugu and Tamil fallback faces. System fonts for Japanese and Arabic. Each sample has a language tag. Arabic lines carry explicit direction. A word includes its shaping marks and is never split into individually animated letters. Typeface choices target Latin text. |
| Layout | 1190px main maximum, 1440px masthead maximum. Section spacing scales from 72 to 144px. 8, 12, 16 and 24px gaps, thin rules and a small number of distinct surfaces. Buttons are capsule shaped, individual fields have 10px radii and clips retain a portrait crop. |
| Interaction | 44px or taller main controls, solid selected states, 3px blue focus outlines, raised hover and compressed active buttons. Hold a still frame by pausing the center card. Swipe, click a neighbor, use arrows or tab to the next control. |
| Motion | 4.6s silent title sequences, a second cue after 2.6s and 130ms emphasis delay. Reel easing uses cubic-bezier(.21,.8,.26,1). The local sample derives timing from the video clock and stops offscreen. Films load on request. Reduced motion starts still, disables smooth scroll, CSS transitions and animated word entrances. |
| Small screens | Below 881px the navigation collapses. At 720px and below a two-line heading, one centered sample with neighboring previews, stacked playground, compact workflow selector and vertical plan list replace the wide composition. The pricing table stays on screen at 320px. |

## Three review passes

1. **Creative.** The first display face was tracked too tightly at poster scale. Looser spacing, a deeper selection frame and narrower fan keep the text and outer language tags legible on wide screens. Each hero sample now has a second caption cue.
2. **Product and UX.** Clarified that the reel is illustrative, named the Latin font control, separated source speech from caption output, and disclosed the destination of plan links. Fixed mobile menu event handling and kept comparison figures visible without horizontal scrolling. Added a safe area for long sample captions.
3. **Engineering.** Tested file opening and served playback separately. Removed a failing file-origin font preload, added a byte-range preview server, protected the last seekable frame, prioritized the central photo and reduced the cost of the font and photography. Kept only local fonts and assets. See the measured results in README.md and validation-report.json.

## Comparative scorecard

Scores out of ten are a design review. Existing ratings use the local Next home, CSS, pricing components and supporting React implementation. Production traffic, user tests and comparative performance measurements were outside this review. Performance and accessibility scores here express design confidence, distinct from Lighthouse scores.

| Category | Existing | Experimental | Evidence and remaining weakness |
| --- | ---: | ---: | --- |
| Visual design | 7 | 8.5 | Existing dark hero uses a grid and two glows. The warm page with a tilted word and photographic fan establishes a clearer focal point. The lower pricing area is more familiar. |
| Creative originality | 6 | 8 | The current hero pill and stats follow common marketing patterns. Selection handles connect the new headline with editing, though reels themselves are familiar. |
| Brand identity | 7 | 8.5 | The existing amber mark carries recognition. V3 retains the official icon and brings the marketing type families into the same composition. |
| Typography | 6.5 | 8 | Inter is consistent on the existing site. V3 separates interface, editorial and timing voices. Non-Latin appearance still depends partly on installed fonts. |
| Motion design | 6.5 | 8 | Existing media and karaoke motifs provide movement. The new reel and clip follow a controllable clock. The reel has no speech track. |
| Product demonstration | 7 | 8.5 | Current screen recordings are useful. Here the same recordings have chapter access and local styling controls. The sample approximates the renderer. |
| User experience | 7 | 8 | The current hero has two links with the same destination. V3 separates trying the app from watching the demo. The preview exit dialog adds a step. |
| Mobile experience | 7 | 8 | The current short CTA helps compact screens. V3 prioritizes a single portrait, supports swiping and keeps table columns visible. The stacked pricing list still needs scrolling. |
| Conversion potential | 6.5 | 8 | Current pricing pages disagree on daily limits. The free offer, preview and term totals are clearer here. No conversion lift has been measured. |
| Performance | 7 | 8 | Existing static Next content is a good starting point. V3 defers all three videos and requires no framework, but the photo strip still incurs image downloads. |
| Accessibility | 7 | 8 | Existing semantic links and reduced-motion styles help. V3 adds focus checks, a skip link, native dialogs and manual playback. Screen reader and physical device review remain outstanding. |
| Professional credibility | 6.5 | 8 | Conflicting style and plan claims weaken the existing page. V3 uses source-backed terms and labels illustrative media. Translation access still deserves product clarification. |
| Global market appeal | 7 | 8 | The existing language lists show range. V3 puts eight examples in context and offers both price currencies. Navigation and copy remain English. |
| Overall quality | 6.8 | 8.1 | The existing page explains the software. The experiment makes its key editing choices tangible. Ratings remain provisional until creator feedback and real-device testing. |

## SEO recommendations for review only

Keep this preview non-indexable. For any separately approved public work, review title and description against actual language availability, verify any offer metadata against the commercial catalog, keep policy destinations current and check preview imagery for advertising clearance. Local sample translations do not constitute localized pages. No production SEO files, tracking code or redirects were changed.

