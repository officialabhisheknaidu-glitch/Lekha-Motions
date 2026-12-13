# Lekha Captions · Landing concept V3

Private design study, 12 December 2026. No integration, production edits, push or deployment.

## Preview

Open index.html in Chrome with assets, styles and scripts alongside it. Alternatively, run `node serve.cjs` in this directory and visit [the local preview](http://127.0.0.1:4174/). If the port is occupied, pass a different port number as the last argument. Stop the local server with Ctrl+C. The optional server only serves page assets on loopback and supports media byte ranges. A basic server without byte ranges may fail to seek. The page needs no installation, build, account, external fonts or network connection.

For a portable copy, extract Lekha-V3.zip from the worktree. The ZIP holds the page, server and reports. The worktree also contains review captures, QA scripts, the complete FILES.txt inventory and private Git baseline evidence. Do not publish the worktree.

## Try the experience

1. Select a portrait or use the arrow controls. Press the active sample to play or pause. Each is a two-cue motion study over a photograph.
2. Watch demo opens a silent recording of the editor. Escape closes the film and returns focus.
3. In Playground, start the bundled video, choose a style and change the sample language. Try Arabic and toggle Show original. Adjust color, motion and position, then reset.
4. Choose a workflow chapter to start the matching film at that point. Switch the translation sample below the films.
5. Compare terms and currencies. The default is yearly INR. All app and policy links give a local exit notice. Continue opens the existing website. No edits, price selection or uploads are transferred.

## Validation

Local Windows Chrome 158.0.8127.108, headless with GPU disabled. Lighthouse 13.8.0 used the mobile and desktop presets with simulated throttling. The table reports medians of three new runs per device on the final static files through the range server. Individual measurements and checks are in validation-report.json.

| Device | Performance | Accessibility | LCP | CLS | Total blocking time |
| --- | ---: | ---: | ---: | ---: | ---: |
| Mobile | 98 | 100 | 2.329 s | 0.00226 | 69 ms |
| Desktop | 100 | 100 | 0.545 s | 0.00341 | 0 ms |

- Mobile performance ranged from 97 to 98, LCP from 2.257 to 2.405 s. Initial measured transfer was 505,644 bytes before interaction. Earlier builds reached 6.83 s simulated LCP. Reducing the portrait sizes, using a smaller Latin font, exposing the hero image in HTML and delaying offscreen posters brought all three final runs below 2.5 s here.
- Field INP is unavailable. The longest observed Event Timing entry during scripted checks was 112 ms. It is a local interaction observation only.
- Browser layout checks at 320, 360, 390, 430, 768, 1024, 1440 and 1920px found no page overflow or collisions in the measured controls. Full screenshots were inspected at 390 and 1440. Neighboring reel previews intentionally extend beyond the narrow viewport. The selected frame stays visible.
- Functional checks at 320, 390 and 1440 covered keyboard navigation, sample controls, the two films and four chapters, all 12 paid price combinations, credits, rounding, comparison rows, FAQ toggles, local links and destination checks. Checked 8 sample languages across 3 positions and 3 cues in the large-size styling test. The final run had no captured console errors, page exceptions or HTTP errors. Direct file opening, local video and reduced motion were also tested.
- axe-core 4.13.0 returned zero violations in the scanned WCAG A and AA rules at 390 and 1440. Color contrast and video captions were flagged for human review. The films and sample have no audio. The films include short text descriptions. Contrast varies with photos and user-picked colors. Scores do not certify accessibility.
- QA scripts are optional development tools. qa/check.cjs uses installed Playwright, Chrome and axe-core. Run from the folder root with those packages resolvable to Node and the local server running. qa/record.cjs records a walkthrough. qa/metrics.cjs summarizes Lighthouse JSON runs named mobile-1.json through desktop-3.json in qa. Only compact results are retained. Running check.cjs regenerates screenshots and replaces the test report.
- The 28-second MP4 shows the interaction pass before final network and accessibility optimizations. The full-page images show the final build.

## Boundaries and limitations

The photographs, preset interpretations and translated sample lines are illustrative. The demo uses no microphone, live AI, file picker or export. The actual editor appears in two October product films. The paid tiers follow the current catalog. See CONTENT-AUDIT.md for pricing, translation and style discrepancies, source evidence and image credits. DESIGN-REPORT.md contains the visual system, direction studies, three refinement passes, scorecard and SEO notes.

Physical devices, non-Chrome engines, screen readers, native-language copy review and live account, checkout and export behavior were not tested. The preview uses static catalog data. The disclosed external links were compared against source routes without following them. The local preference for reduced motion is honored. JavaScript is required for the interactive features.

## Isolation

The original checkout on main at cf9d36a9ed00b8e2fc363393de9bae8d3112b621 had 241 pre-existing status entries. A dedicated design/landing-concept-v3 worktree holds the deliverables. During development a same-named staging directory in the writable workspace was used because the attached checkout was read-only to the sandbox. Before packaging, all 1,612 original tracked and nonignored untracked files matched their SHA-256 baseline. Git status outside the experiment matched the starting snapshot. Ignored caches were outside the inventory. No existing production or previous concept file was edited.

