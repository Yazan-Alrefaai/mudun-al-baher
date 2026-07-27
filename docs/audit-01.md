# Audit 01 — first browser render

**Date:** 2026-07-27 · **Build:** `a12166c` · **Target:** static export (`out/`) served over HTTP, not `next dev`
**Tooling:** Playwright 1.x + Chromium (full channel, SwiftShader WebGL), `tests/capture.spec.ts`

This is the first time this codebase has been rendered in a browser. Nothing has been
fixed yet — this document records what is actually on screen.

Reproduce:

```bash
npm run build && npx playwright test
```

Screenshots land in `docs/audit-01/`, machine-readable facts in `docs/audit-01/findings.json`.

---

## 0. Headline

The static markup, the copy, the layout and the palette are sound. **The motion layer
is not.** Two animation helpers deadlock against their own `IntersectionObserver`, and
the result is that a first-time visitor sees a page with **no section headings and no
Story photography at all**.

The proof is `degraded/reduced-motion-en.webp`: with `prefers-reduced-motion: reduce`
the motion helpers bail out early and the page renders essentially as designed —
headings present, images present, spacing correct. Every animated path is broken;
every static path is fine.

| | Motion on (default) | `prefers-reduced-motion` |
|---|---|---|
| Section headings | invisible ×5 | correct |
| Story photos | invisible ×3 | correct |
| English word spacing | `Fromthesea` | `From the sea` |

---

## 1. Blockers — the demo cannot be shown like this

### B1. Every section heading is invisible

`SplitWords` wraps each word in `overflow-hidden`, translates the inner span to
`y: "118%"` (fully outside that clip), then asks `whileInView` to reveal it. A fully
clipped element reports `intersectionRatio: 0`, so the observer never fires and the
word never comes back. It is a deadlock: hidden because it is out of view, out of view
because it is hidden.

Measured live on `#story h2`:

```
innerText   "حيث"
opacity     0
transform   matrix(1, 0, 0, 1, 0, 59.0461)
parent      overflow: hidden
IO ratio    0        (at threshold 0 and 0.3)
```

Affected — all five `<h2>` on the page:

| Section | Heading |
|---|---|
| Story | حيث يلتقي التاريخ بالبحر / Where history meets the sea |
| Signature | كاليماري في صاج حجري / Calamari in a stone skillet |
| Menu | ما نطبخه اليوم / What we cook today |
| Gallery | حجر وفوانيس / Stone and lanterns |
| Visit | طاولتكم جاهزة / Your table is ready |

The hero escapes it only because `Hero` passes `play={ready}`, which takes the
`animate` branch instead of `whileInView`.

`components/ui/Reveal.tsx:62-73`
Evidence: `laptop-1440/ar-section-story.webp`, `-menu.webp`, `-gallery.webp`, `-visit.webp`, `-signature.webp`
— each shows the numbered eyebrow, then a heading-sized void, then the body copy.

### B2. All three Story photographs are invisible

Same class of bug, different mechanism. `ClipImage` starts at
`clipPath: "inset(0 0 100% 0)"` and reveals on `whileInView`. Chromium **does** apply
`clip-path` when computing the intersection rect, so the element reports ratio 0 and
never reveals.

Measured live:

```
img src        /images/sign.jpg      (complete: true, naturalWidth: 1181)
wrapper clip   inset(0px 0px 100%)   ← still at the initial value
img transform  matrix(1.18,0,0,1.18,0,0)
IO ratio       0
```

All three images load over the network and then paint nothing. The only thing visible
in the Story column is the `absolute inset-3 border` frame that sits over the sign
photo — an empty rectangle.

`components/ui/Reveal.tsx:120-140` · used at `components/Story.tsx:89,98,107`
Evidence: `laptop-1440/ar-section-story.webp`, `laptop-1440/en-section-marquee.webp`

### B3. English headings lose every word space

`SplitWords` emits `{word}{" "}` **inside** an `inline-block` span. A trailing space at
the end of an inline-block is trimmed, so the words butt together.

Rendered at 1440 in English: **`Fromthesea`** / **`toyourplate`**.

Arabic hides it — the measured gap is also zero (`من` ends at x=332, `البحر` starts at
x=332) but Arabic word shapes stay legible without it. In English it is fatal, and it
affects every heading once B1 is fixed.

`components/ui/Reveal.tsx:71-72`
Evidence: `laptop-1440/en-hero.webp`

### B4. The Visit section's background photograph never paints

`components/Visit.tsx:43` puts the backdrop in a `-z-10` wrapper. Its ancestors —
`section#visit` (`position: relative`, `z-index: auto`), `main`, `body` — create no
stacking context, so the negative-z element lands in the root stacking context's
negative layer, **behind `body`'s opaque `--color-ink` background**.

```
DIV            position: absolute  z-index: -10
SECTION#visit  position: relative  z-index: auto   ← no stacking context
MAIN           position: static
BODY           background: rgb(7, 8, 11)           ← paints over it
```

The reserve section is meant to sit on a dimmed shot of the tables by the window. It
is pure black.

Evidence: `laptop-1440/ar-section-visit.webp`

---

## 2. High — visible damage to the pitch

### H1. `.btn` defeats Tailwind's `hidden`, so the Reserve pill shows on mobile

`app/globals.css` declares `.btn { display: inline-flex }` **outside** any cascade
layer. Tailwind v4 emits its utilities *inside* `@layer utilities`. Unlayered CSS beats
layered CSS regardless of specificity, so `hidden md:inline-flex` on
`components/Header.tsx:80` cannot hide anything.

Confirmed in the browser at 390px — the rules that matched, in cascade order:

```
.hidden          display: none        (inside @layer)
.md:inline-flex  display: inline-flex (inside @layer, min-width: 48rem)
.btn             display: inline-flex (unlayered)   ← wins
```

Result: at 390px the header carries logo + language toggle + a full-size Reserve pill +
hamburger. It is cramped in both languages.

Evidence: `mobile-390/ar-hero.webp`, `mobile-390/en-section-footer.webp`

### H2. The fish owns the hero, and the copy is unreadable underneath it

At 1440 the fish spans roughly 70% of the viewport width and the headline sits directly
on the brightest part of its flank. At 390 the headline is entirely over the body — the
h1 does **not** overflow (measured: left 20, right 370, viewport 390), it is simply
occluded.

Compare `degraded/no-webgl-ar.webp`: with the canvas gone, the same hero reads
beautifully. That is the strongest evidence that the problem is scale and placement,
not the copy.

The ghost fish (`FishScene.tsx:154`) is not reading as depth either — at 1440 it is a
legible second fish sitting under the headline, so it reads as clutter rather than as a
blurred background element.

Evidence: `laptop-1440/ar-hero.webp`, `laptop-1440/en-hero.webp`, `mobile-390/ar-hero.webp`

### H3. The fish has visible rendering defects

Things the offline rasteriser could not show:

1. **The eye is two protruding black spheres.** `FishScene.tsx:144-145` places
   `SphereGeometry(0.055)` at `z = ±0.14`. The head is narrower than that at
   `x = 0.85`, so both spheres stand proud of the surface and both are visible from the
   camera — it reads as a bug, not an eye.
2. **The pectoral fin renders as a cream/white crescent** mid-body, which looks like a
   tear in the metal rather than a fin.
3. **Hard seams** where the dorsal fin meets the body and at the tail wrist.
4. **The head is teal and the body is gold** with an abrupt transition, which reads as a
   material error rather than iridescence.

Evidence: `laptop-1440/en-hero.webp` (largest, clearest view)

### H4. The active menu tab underline lands on the wrong row

`MenuSection.tsx:67` positions the `layoutId` underline at `-bottom-[21px]`, which
assumes the category rail is a single line. At 390 the rail wraps to three rows, and the
underline for the active tab (01, row 1) paints under **03** on row 2.

Evidence: `mobile-390/ar-section-menu.webp`

### H5. The leader dots lead to nothing

Every dish has `price: ""` (a known content gap), so `.leader` draws a full-width dotted
rule from each dish name to the container edge and stops at empty space. It reads as an
unfinished table rather than a menu.

`components/MenuSection.tsx:109-112`
Evidence: `states/menu-cat-01.webp` … `menu-cat-06.webp`

### H6. The photographs are visibly Instagram screenshots

- `interior-hall.jpg` has the **Instagram overlay burned in** — a pale bar across the top
  edge and a white fish-bone logo in the top-left corner. It is unmissable at lightbox
  size.
- `fresh-catch.jpg` is soft and motion-blurred; it looks like a paused video frame.

Evidence: `states/lightbox-ar.webp`, `laptop-1440/ar-section-gallery.webp`

---

## 3. Medium

### M1. Three palette tokens fail AA contrast

Computed against the surfaces they are used on:

| Token | on `--color-ink` | on `surface-1` | on `surface-2` | Verdict |
|---|---|---|---|---|
| `--color-muted` #9d968c | 6.84 | 6.64 | 6.30 | **passes** |
| `--color-faint` #6d675f | **3.58** | 3.48 | 3.30 | fails AA (large text only) |
| `--color-brass-700` #936f31 | **4.35** | 4.22 | 4.00 | fails AA (just under 4.5) |
| `--color-brass-900` #5f4620 | **2.27** | 2.21 | 2.09 | fails badly |

The handoff suspected `--color-muted`; it is fine. `--color-faint` is the real problem —
it carries the footer copyright, the hero corner meta, the menu footnote and the Visit
row CTAs, all at `.micro` size (12.6px ar / 10.7px en), which is nowhere near "large
text". `--color-brass-900` is used for inactive menu tab numbers.

### M2. `leading-none` is silently dead on every `.display` element

Same unlayered-CSS cause as H1: `.display { line-height: 1.02 }` and
`html[dir="rtl"] .display { line-height: 1.36 }` are unlayered, so `leading-none` never
applies. Four sites rely on it:

- `components/Footer.tsx:88` — the oversized wordmark
- `components/MenuSection.tsx:20` — the `سمك` / `fish` watermark
- `components/Header.tsx:128` — mobile menu items
- (and any future `display` + `leading-*` combination)

In the footer this is why the wordmark sits too high and collides with the nav columns
instead of bleeding cleanly off the bottom edge.

### M3. The header logo is illegible

`logo.webp` is 406×279 and contains three tiers of type (fish mark, Arabic wordmark, a
faint "Sea Cities" line and a faint latin "MUDUN ALBAHER" line). At `h-12` → `h-10` it
renders about 70px wide and the two faint tiers disappear entirely; what is left reads
as a smudge. It is legible in the preloader at 250px and in the footer at `h-20`.

Evidence: `laptop-1440/ar-hero.webp` (top-right) vs `preloader/ar-t1900.webp`

### M4. The lightbox

- The arrow **glyphs are not mirrored for RTL**. Rendered order in Arabic is
  `→ · 01/06 · ←`, so "next" points backwards.
- `ArrowRight` / `ArrowLeft` are wired to `+1` / `-1` regardless of direction
  (`Gallery.tsx:38-39`), so the keys are inverted in Arabic.
- There is **no visible close control** — Escape or a backdrop click only.
- No `role="dialog"`, no `aria-modal`, no focus trap, no focus restore on close.

`components/Gallery.tsx:98-148`
Evidence: `states/lightbox-ar.webp`

### M5. The mobile menu

No focus trap, no focus restore, no `aria-expanded` / `aria-controls` on the hamburger,
no `role="dialog"`. Keyboard users tab straight out of the overlay into the page behind
it.

`components/Header.tsx:85-153`

### M6. Signature copy sits over the brightest part of the plate in Arabic

The scrim is a vertical gradient (`from-ink via-ink/50 to-ink/80`), so it does not help
horizontally. In RTL the copy sits on the right, which is exactly where the lit calamari
is. In LTR the copy is on the left over the dark pan and reads fine.

`components/Signature.tsx:28`
Evidence: `laptop-1440/ar-section-signature.webp` vs `degraded/reduced-motion-en.webp`

### M7. Grain and vignette paint over the header and the floating CTA

Current z-order: `vignette` 90 · `grain` 92 · `ScrollProgress` 95 — all above
`header` 70 and `FloatingCta` 80. The vignette's top band
(`linear-gradient(180deg, rgba(4,5,7,0.5), transparent 18%)`) darkens the header, and
the green WhatsApp button gets a grey wash.

`app/globals.css:180-205`, `components/Providers.tsx:16-17`

### M8. The floating CTA overlaps footer content on mobile

At 390 it sits on top of the opening-hours line. The footer needs bottom padding that
clears it.

Evidence: `mobile-390/en-section-footer.webp`

### M9. `Gallery` is the only component that ignores `prefers-reduced-motion`

Every other animated component calls `useReducedMotion()` and bails. `Gallery`'s figures
keep their `initial={{ opacity: 0, clipPath: … }}` and depend on a scroll-triggered
reveal even under `reduce`. It works in a real browser, but it violates architecture
rule #5 and leaves the grid blank in any renderer that does not scroll.

`components/Gallery.tsx:70-79`

### M10. Asset problems that will bite later

| File | Size | Note |
|---|---|---|
| `favicon.webp` | 64×43 | **not square** — will be letterboxed in tab bars |
| `tables-window.jpg` | 900×340 | used as a full-bleed 1440px+ background; heavily upscaled |
| `terrace.jpg` | 541×590 | below 2× for its 249px slot |
| all photos | ~925 KB total | JPEG only — no AVIF/WebP, no width variants, no `width`/`height` |

---

## 4. Console, network and build

### Clean

Across all 17 captured states, in both languages, on the **exported build**:

- **0** page errors
- **0** failed requests
- **0** responses ≥ 400
- **0** hydration mismatch warnings — `OpenNow` and `Footer`'s `new Date()` were the
  suspects in the handoff; both are correct. `OpenNow` computes after mount and renders
  the static hours string until then.

### Not clean

Two three.js warnings, 98 lines total:

```
THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed.   ×90
THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.  ×8
```

The first comes from `buildFishGeometry` calling `toNonIndexed()` on parts that are
already non-indexed; the second from `@react-three/fiber`'s internal clock and needs a
dependency bump rather than a local fix.

`npm run build` is also not warning-free:

```
⚠ metadataBase property in metadata export is not set … using "http://localhost:3000"
⚠ We detected multiple lockfiles and selected the directory of /Users/yazan/package-lock.json
```

The first is real — `NEXT_PUBLIC_SITE_URL` is unset locally, so OG image URLs resolve
against localhost. The second is a stray `package-lock.json` in the home directory.

---

## 5. Confirmed working

Worth stating, because it narrows where the risk actually is:

- **No horizontal overflow** at 390 / 768 / 1440 / 1920 in either language.
  `document.scrollWidth === clientWidth` everywhere. The only elements outside the
  viewport are `.caustics` and `.marquee-track`, both deliberate.
- **`dir` and `lang` flip correctly** and are asserted in the capture suite.
- **WebGL disabled degrades cleanly** — the canvas renders nothing, no exception, no
  error box, and the hero still reads (`degraded/no-webgl-ar.webp`).
- **The preloader always finishes.** Blocking `interior-hall.jpg` still lets the curtain
  lift (`preloader/blocked-image-after.webp`).
- **`asset()` is used consistently** — every `<img>` and the OG image go through it.
- **Marquee descenders are not clipped.** Measured ink extent sits 26px inside the
  wrapper's padding box in LTR; the half-cut row in `en-section-marquee.webp` is a
  scroll-position artifact of the capture, not a layout bug.
- **The `.leader` dots align correctly** to the baseline. The problem with them (H5) is
  the missing prices, not the geometry.

---

## 6. Capture matrix

`docs/audit-01/`

| Folder | Contents |
|---|---|
| `mobile-390/`, `tablet-768/`, `laptop-1440/`, `desktop-1920/` | `{ar,en}-full.webp`, `{ar,en}-hero.webp`; the 390 and 1440 folders also carry per-section crops (`-section-story`, `-signature`, `-menu`, `-gallery`, `-visit`, `-footer`, `-marquee`) |
| `preloader/` | `{ar,en}` at 300/900/1500/1700/1900/2200/2600 ms, `-after`, and `blocked-image-after` |
| `states/` | mobile menu (ar+en), gallery grid, lightbox, each of the six menu categories, full menu |
| `degraded/` | `reduced-motion-{ar,en}`, `no-webgl-ar`, `no-webgl-ar-full` |
| `states/print-menu.webp`, `states/not-found.webp` | the print stylesheet and the 404 |
| `findings.json` | layout metrics, per-state console/network diagnostics, focus targets |

Full-page captures of the mobile document are ~10,300px tall; the per-section crops are the
readable ones. They are WebP rather than PNG: the matrix was 41 MB in the tree and every
run rewrote all of it, which is why pushing the repository took several attempts. At
quality 82 the set is 3 MB and still shows what these are read for.

---

## 7. Suggested fix order

1. **B1 + B2 + B3** — one change to `Reveal.tsx` restores every heading and the Story
   photos, and fixes English word spacing. Highest value per line changed in the repo.
2. **B4** — one class on `#visit`.
3. **H1 + M2** — wrap `app/globals.css`'s component classes in `@layer components` so
   Tailwind utilities can override them again. Fixes the mobile header and re-enables
   `leading-none` in four places.
4. **H2 + H3** — retune the fish: smaller, moved off the copy column, eyes recessed,
   pectoral fin and seams addressed.
5. **H4, H5, M1, M4, M5, M7, M8** — the polish and accessibility pass.
6. **H6, M10** — photography and asset pipeline (P1.1).

Nothing above requires a decision from the owner. The content gaps in §6 of the handoff
(hours, prices, the menu itself) still do.

---

## 8. Resolution

Every finding above is closed except the two that need the owner. The captures in
`docs/audit-01/` were regenerated against the fixed build, so the screenshots referenced
in §1–§5 now show the corrected page; the descriptions are kept as the record of what
was wrong.

| Finding | Status | Commit |
|---|---|---|
| B1 invisible headings, B2 invisible Story photos, B3 English word spacing | fixed — the trigger moved off the clipped element | `dc5c7dd` |
| B4 Visit backdrop | fixed — `isolate` on the section | `dc5c7dd` |
| H1 `.btn` beats `hidden`, M2 dead `leading-none` | fixed — `globals.css` moved into `@layer base/components` | `dc5c7dd` |
| H2 fish owns the hero, H3 fish defects | fixed — smaller fish opposite the copy, eye derived from the body, deeper fin inset | `dc5c7dd` |
| H4 tab underline, H5 leader dots to nothing | fixed — underline on the button; dots dropped where there is no price | `dc5c7dd` |
| M6 Signature scrim, M7 grain over chrome, M8 CTA over footer, M9 Gallery ignored reduced motion | fixed | `dc5c7dd` |
| M1 three tokens below AA | fixed — `--color-faint` → `#857f77`, new `brass-600`; measured, not guessed | `59f968e` |
| M4 lightbox, M5 mobile menu | fixed — dialog semantics, focus trap and restore, visible close, keyboard-operable gallery and menu tabs | `59f968e` |
| M10 asset problems | fixed — manifest-driven AVIF/WebP with intrinsic sizes | `c03b520` |
| **H6 photographs are Instagram screenshots** | **open — needs the owner's originals (P1.1)** | — |
| Prices, hours, the menu itself | **open — owner's content (§6 of the handoff)** | — |

### P0.3 Console and network

Clean in both languages across all 17 captured states, on the exported build rather than
`next dev`. One line remains: a `THREE.Clock` deprecation from `@react-three/fiber`
9.6.1, which is the latest v9. No 404s, no hydration warnings; `next build` is
warning-free.

### P0.4 Accessibility

axe (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`) reports zero violations on the page at
rest in both languages, on the open mobile menu and on the open lightbox. Lighthouse
accessibility scores 100. `tests/a11y.spec.ts` also asserts the keyboard behaviour, so a
regression fails CI rather than a demo.

### P0.5 Performance

Lighthouse 12, mobile and desktop presets, against the exported build served with gzip
and ordinary caching headers — the same shape GitHub Pages serves.

| Run | Perf | A11y | Best practices | SEO | FCP | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|---|
| Desktop, local | 100 | 100 | 100 | 100 | 0.3s | 0.8s | 0.01 | 0ms |
| Mobile, device throttling, local | 97 | 100 | 100 | 100 | 1.9s | 2.0s | 0.02 | 130ms |
| Mobile, simulated throttling, local | 87 | 100 | 100 | 100 | 1.4s | 4.1s | 0.02 | 50ms |
| **Mobile, simulated throttling, deployed** | **85** | 100 | 100 | 100 | 1.6s | 3.8s | 0.02 | 30ms |

The deployed row is the one that counts: it is what PageSpeed Insights reports, and it
misses the ≥90 target.

An earlier draft of this section blamed the gap between the two mobile rows on measuring
against localhost. That was wrong, and the deployed run disproves it — the number barely
moved. The cause is ordinary: **LCP is charged the main thread, not the network.**

The wordmark is 13 KiB of AVIF, preloaded, and finishes downloading at 1.5s. It is not
painted until 3.8s. In between, ~190 KiB of JavaScript — React, motion, lenis, the app —
finishes at 1.9s and then executes against a 4×-slowed CPU, and Lighthouse attributes
that 1.85s of render delay to the largest paint. Main-thread work totals 1.9s, script
evaluation 0.6s. Total blocking time is only 30ms, which is why the device-throttled run
looks so much healthier: the page *feels* fine, it just cannot paint its hero until
hydration lets go of the thread.

The lever, therefore, is not another image format. It is getting `motion` and `lenis` off
the critical path — lazy-loading the animation layer so the first paint does not queue
behind it. That is a real refactor and it is not in this branch.

CLS is 0.02, not 0. The residual is the Aref Ruqaa swap reflowing the hero headline;
removing it entirely means `font-display: optional`, which would show first-time visitors
a fallback face instead of the brand type. Not worth 0.02 on a pitch.

What the work consisted of: fonts self-hosted through `next/font` and cut to the Arabic
subset (seven preloaded woff2 → four, ~200 KiB → ~110 KiB); photographs served as AVIF
and WebP at four widths from a manifest, with `width`/`height` on every `<img>`; the
wordmark preloaded and its entrance animation stripped of the opacity ramp that was
delaying the largest paint; the cursor and scroll hairline deferred to idle. three.js is
already behind a dynamic import and does not block LCP.
