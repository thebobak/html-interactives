# Okta Interactive Game — Template Spec

Use this document as a reference when starting a new game in a future session.
Hand it to Claude with a prompt like:
> *"Using TEMPLATE.md as a reference, build a [game type] about [topic]."*

---

## 1. Project Philosophy

- **Self-contained.** No external JS libraries. No runtime network requests for data. Works from `file://`, inside a zip/iframe, and in SCORM/LMS environments.
- **Editable data.** All game content lives in one file (`game-data.js`) that a non-developer can edit without touching any logic or styles.
- **SCORM-ready.** A silent SCORM 1.2/2004 adapter is always included; it does nothing unless an LMS API is detected.
- **Consistent visual identity.** Every game shares the same design system: fonts, color tokens, glass-effect UI, and screen flow.

---

## 2. File Structure

```
my-game/
├── index.html        # Shell — loads fonts, CSS, game-data.js, game.js
├── styles.css        # All styles and design tokens
├── game.js           # Game logic, rendering, drag/drop, scoring, SCORM stub
├── game-data.js      # ✏️  ONLY FILE non-developers edit
├── TEMPLATE.md       # This document
└── images/           # Card images (referenced by relative path in game-data.js)
```

---

## 3. Design System

### 3.1 Fonts

| Role | Font | Weight |
|------|------|--------|
| Game title, card titles, recap headings | Playfair Display | 700 |
| Subtitles | Playfair Display | 400 italic |
| All body text, chips, buttons, labels | DM Sans | 400 / 500 |
| Instructions, captions | DM Sans | 400 italic |

Loaded via Google Fonts `<link>` in `index.html`. For offline/SCORM, download and serve via `@font-face`.

### 3.2 Color Tokens

Defined as CSS variables in `:root` in `styles.css`. The top three are brand-specific; everything else is neutral.

```css
/* ── BRAND (Okta Odyssey FY27) ── */
--color-brand-primary:   #546be7;   /* Blue/500  — buttons, drop-zone highlight */
--color-brand-secondary: #8951fb;   /* Purple/500 — decorative accents          */
--color-brand-tertiary:  #008585;   /* Teal/500  — highlights                   */

/* ── SEMANTIC (Okta Odyssey) ── */
--color-success:         #16884a;   /* Green/500 */
--color-success-light:   #defae7;   /* Green/50  */
--color-success-mid:     #59c282;   /* Green/300 */
--color-error:           #e72500;   /* Red/500   */
--color-error-light:     #fff0ee;   /* Red/50    */

/* ── NEUTRALS (warm off-whites — safe to leave) ── */
--color-warm-white:  #FFFFFF;
--color-neutral-50:  #F9F6F1;   /* sidebar background */
--color-neutral-200: #E7E0D5;   /* card borders       */
/* … through neutral-900 #1C1814 */
```

### 3.3 Spacing Scale

```
--sp-4: 4px  |  --sp-8: 8px  |  --sp-12: 12px  |  --sp-16: 16px
--sp-20: 20px  |  --sp-24: 24px  |  --sp-32: 32px  |  --sp-48: 48px
```

### 3.4 Card Tokens

```css
--card-w:       168px;     /* desktop card width */
--card-radius:  10px;
--card-shadow:  0 1px 3px rgba(28,20,12,.08), 0 1px 2px rgba(28,20,12,.05);
```

---

## 4. Visual Patterns

### 4.1 Background

`body::before` holds a radial-gradient (customise per game). A grain texture SVG overlay lives on `body::after`. Both are `position: fixed`.

### 4.2 Liquid Glass Effect

**Critical implementation detail:** `backdrop-filter` must NOT be set directly on `#game-root` — doing so breaks `position: fixed` children (the mobile word bank). Instead, put it on a pseudo-element:

```css
#game-root {
  position: relative;
  z-index: 0;
  /* NO backdrop-filter here */
}
#game-root::before {
  content: '';
  position: fixed;
  inset: 0;
  background: rgba(255, 255, 255, 0.22);
  backdrop-filter: blur(48px) saturate(1.8);
  -webkit-backdrop-filter: blur(48px) saturate(1.8);
  z-index: -1;
  pointer-events: none;
}
```

### 4.3 Header Banner

Full-width strip with a subtle glass tint and a bottom border:

```css
.game-header {
  background: rgba(255, 255, 255, 0.12);
  border-bottom: 1px solid rgba(255, 255, 255, 0.35);
}
```

### 4.4 Side Panel (Word Bank / Controls)

Sticky, stretches to full content height, slightly more opaque than the main glass:

```css
.word-bank {
  position: sticky;  top: 0;  align-self: stretch;
  background: rgba(255, 255, 255, 0.38);
  border-left: 1px solid rgba(255, 255, 255, 0.5);
}
```

**Mobile:** reverts to `position: fixed; bottom: 0` full-width bar with its own `backdrop-filter`.

### 4.5 Cards

White opaque cards (readability over glass tint). `border: 1px solid var(--color-neutral-200)`. No hover effect (cards are not interactive targets). Step-number badge (`position: absolute`, dark semi-transparent circle) on the image.

### 4.6 Chips / Labels

Pill-shaped (`border-radius: 100px`), `white-space: nowrap` in the word bank, `white-space: normal` inside drop zones. Ghost clone follows cursor during drag.

---

## 5. Screen Flow

```
[Start Modal] → overlay on top of blurred game board
      ↓ "Get Started"
[Game Board] → cards + word bank sidebar
      ↓ all correct → "See Summary →"
[Recap Screen] → list of cards with correct labels + explanations
      ↓ "Play Again"
[Start Modal] → back to beginning
```

### Start Modal

- Rendered by `renderStart()`, which first calls `renderGame()` (populates the blurred backdrop), then appends a `.start-overlay` div.
- Dismissal: adds `.start-overlay--out` class (CSS opacity transition), then removes the element on `transitionend`.
- Blurs the game board via `#game-root:has(.start-overlay) .game-header, .game-layout { filter: blur(4px); pointer-events: none; }`.

### Recap Screen

- Rendered by `renderRecap()`, replaces `#game-root` innerHTML.
- Shows each item: thumbnail + title + match label chip (green) + explanation.

---

## 6. Interaction Patterns

### Drag & Drop

Uses **Pointer Events** (`pointerdown / pointermove / pointerup`) — no libraries, works on mouse and touch.

Key rules:
- Ghost clone (`position: fixed`, `pointer-events: none`) follows cursor.
- `elementFromPoint` is used to detect the drop target (ghost and original are temporarily hidden via `display: none` to look through them).
- Drop onto occupied zone: evicts existing chip to word bank.
- `position: fixed` on `#game-root` children is safe because `#game-root` itself has no `backdrop-filter` (see §4.2).

### Scoring

- Submit is **disabled** until every drop zone is filled.
- Correct items: lock in place, show explanation (slide-in via `max-height` transition), show ✓ badge.
- Incorrect items: red shake animation (`card-shake` keyframes), chip returns to word bank after 580ms.
- After all correct: SCORM completion fires, button changes to "See Summary →".

### Animations

| Trigger | Animation |
|---------|-----------|
| Incorrect answer | `card-shake` — horizontal translate keyframes, 550ms |
| Correct badge | `badge-pop` — scale 0→1, 240ms |
| Explanation reveal | `max-height` 0 → 240px, 400ms ease-out |
| Start card entrance | `card-rise` — translateY(16px)→0 + opacity, 350ms |
| Overlay dismiss | opacity 1→0 CSS transition, 250ms |

---

## 7. Game Data Structure (`game-data.js`)

```js
window.GAME_DATA = {
  "meta": {
    "title":        "string — Playfair heading",
    "subtitle":     "string — italic subheading (optional)",
    "description":  "string — shown only on start modal (optional)",
    "instructions": "string — shown as pill below cards in game view (optional)"
  },
  "items": [
    {
      "id":          "string — unique key, e.g. 'item-1'",
      "order":       1,          // display order; 1 = first
      "title":       "string — Playfair card heading (optional)",
      "image":       "images/filename.png",
      "fill":        true,       // true = cover (default); false = letterbox
      "description": "string — card body text (HTML supported)",
      "matchLabel":  "string — correct answer, PLAIN TEXT ONLY",
      "explanation": "string — revealed on correct match (HTML supported)"
    }
  ]
};
```

**Notes:**
- `matchLabel` is used for string comparison — never put HTML in it.
- `description`, `explanation`, `title`, and all `meta` fields are injected as raw HTML, so `<strong>`, `<em>`, `<br>` etc. work.
- The word bank is auto-generated by shuffling all `matchLabel` values.
- Images are relative paths; missing images degrade gracefully to a numbered placeholder.

---

## 8. Responsive Layout

| Breakpoint | Behaviour |
|------------|-----------|
| > 680px (desktop) | Cards wrap horizontally (flex-wrap), word bank is a sticky right sidebar |
| ≤ 680px (mobile) | Cards stack full-width, word bank is `position: fixed` bottom bar, instructions banner moves above cards (`order: -1`) |

Desktop layout targets a ~960px effective viewport (e.g. 13" laptop inside a CMS at 75% width). Card width (`--card-w: 168px`) is sized for 4 cards per row at that viewport.

---

## 9. SCORM Adapter

Lives at the top of `game.js`. Silent when no LMS is present. Auto-detects SCORM version:

```js
const scorm = {
  init()  { /* calls LMSInitialize / Initialize */ },
  complete(score, maxScore) { /* sends score + completion status */ }
};
```

- **SCORM 1.2:** `window.API` — `LMSSetValue`, `LMSFinish`
- **SCORM 2004:** `window.API_1484_11` — `SetValue`, `Terminate`

To package: zip `index.html`, `styles.css`, `game.js`, `game-data.js`, `images/` + an `imsmanifest.xml` pointing to `index.html`.

---

## 10. Starting a New Game (Checklist)

- [ ] Copy this folder structure to a new directory
- [ ] Edit `game-data.js` — update `meta` and `items`
- [ ] Add images to `images/`
- [ ] Update `body::before` gradient in `styles.css` if a different background is wanted
- [ ] Update `--color-brand-*` tokens if brand colors differ
- [ ] Test at ~960px wide (desktop) and mobile breakpoint
- [ ] Package as zip for CMS/SCORM if needed
