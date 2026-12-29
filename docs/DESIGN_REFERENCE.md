# Design Reference Spec: herhack.netlify.app

> **Source Status:** Extracted via headless Chromium browser instrumentation (Playwright, desktop viewport 1440x900, mobile viewport 390x844) on 2026-11-08.
> **Role:** Technical reference and visual inspiration only. No text, proprietary assets, icons, SVG artwork, font files, or source code copied.
> **Evidence Tagging:** Every claim and value is tagged with its empirical source:
> - `[CSS variable]`: Defined directly in stylesheet `:root` or custom property block.
> - `[computed style]`: Extracted via `window.getComputedStyle(element)` on the live DOM.
> - `[network request]`: Captured from network interception (URL, method, resource type, status).
> - `[observed]`: Directly verified runtime behavior (interaction, scroll trigger, layout change).
> - `[inferred]`: Derived analytically from code patterns, layout geometry, or architectural context.

---

## 1. Purpose & Page Structure

- **Context & Purpose:** `[observed]` Single-page landing and registration site for "HERHACK 2026", a women-in-tech hackathon.
- **Header:** `[computed style: header#nav.nav]`
  - Sticky glass header, fixed at top of viewport: `position: fixed; top: 0; left: 0; right: 0; z-index: 100` (`[CSS variable: --z-nav: 100]`).
  - Height: `68px` (`[CSS variable: --nav-h: 68px]`).
  - Inner container: `[computed style: div.nav__inner]` max-width `1280px` (`[CSS variable: --maxw: 1280px]`), padding `0 24px`, backdrop-filter `blur(12px)`.
  - Brand mark left ("HERHACK '26"), centered anchor navigation pills, right-aligned status indicator badge ("REGISTRATION OPEN") and primary CTA button ("REGISTER").
- **Section Sequence (15 sections total):** `[observed]`
  1. `#top` (`section.hero`): Primary display headline ("SHE BUILDS. WHAT'S NEXT."), live countdown dock, animated interactive background canvas.
  2. `sec_1` (`section.countdown`): Large modular numeric countdown counter (Days, Hours, Minutes, Seconds) with micro-labels.
  3. `#about` (`section.about`): Editorial manifesto ("WHERE IDEAS COME TO LIFE."), split 2-column layout with offset typography and statistic pills.
  4. `#tracks` (`section.tracks`): 4-card interactive track grid (Fintech & Commerce, Climate & Energy, Health & Bio, AI & Frontier).
  5. `#process` (`section.process`): 4-step vertical timeline / milestone sequence ("FROM IDEA TO WINNER.") with numbered pill markers.
  6. `#submission` (`section.submission`): Checklist criteria card container ("WHAT THE JUDGES ACTUALLY OPEN.") detailing repo, video demo, and architecture artifacts.
  7. `#judging` (`section.judging`): Scoring rubric percentage grid (Impact 30%, Innovation 25%, Technical Execution 25%, Design & Polish 20%).
  8. `#benefits` (`section.benefits`): Horizontal feature pill carousel ("BELONG IS A VERB.") emphasizing mentorship, workspace access, and seed networks.
  9. `#schedule` (`section.schedule`): Tabbed schedule agenda for Day 1, Day 2, and Day 3 with monospace timestamp badges.
  10. `#prizes` (`section.prizes`): Podium breakdown (1st $25k, 2nd $15k, 3rd $10k, track specials $5k) with metallic border glows.
  11. `#platform` (`section.platform`): Discord / Devpost community portal preview card with monospace command prompts.
  12. `#rules` (`section.rules`): Structured legal and eligibility cards ("THE RULES, PLAINLY.") with toggleable accordions.
  13. `#community` (`section.community`): Partner, mentor, and sponsor logo badge grid with border hover transitions.
  14. `#faq` (`section.faq`): 6-item accordion container with animated chevron icons and CSS grid-template-rows expansion.
  15. `#register` (`section.register`): Final high-impact CTA card with email input, checkbox consent, and submit pill button.
- **Footer:** `[computed style: footer.footer]`
  - Max-width `1280px`, flex row desktop collapsing to column on mobile.
  - Social icon links, legal copyright notice (" 2026 HERHACK"), and live server status pill.
- **Container & Layout Grids:**
  - Max-width: `1280px` (`[CSS variable: --maxw: 1280px]`).
  - Gutter padding: `clamp(20px, 5vw, 56px)` (`[CSS variable: --gutter: clamp(20px, 5vw, 56px)]`). Desktop computed `56px` at 1440px width; mobile computed `20px` at 390px width.
  - Section vertical rhythm: `clamp(72px, 8vw, 126px)` (`[CSS variable: --space-section: clamp(72px, 8vw, 126px)]`). Desktop computed `115.2px`; mobile computed `72px`.

---

## 2. Typography

### Font Families & Licenses
1. **Primary Sans / Display & Headings:**
   - Stack: `[CSS variable: --font-sans]` `"Space Grotesk", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`.
   - Source: `[network request]` `https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700` and WOFF2 files `https://fonts.gstatic.com/s/spacegrotesk/v22/V8mDoQDjQSkFtoMM3T6r8E7mPbF4Cw.woff2`.
   - License: SIL Open Font License, Version 1.1 (designed by Florian Karsten, Google Fonts open-source).
2. **Editorial Accent Serif:**
   - Stack: `[CSS variable: --font-serif]` `"Instrument Serif", Georgia, "Times New Roman", serif`.
   - Source: `[network request]` `https://fonts.gstatic.com/s/instrumentserif/v5/jizHRFtNs2ka5fXjeivQ4LroWlx-6zAjjH7M.woff2`.
   - License: SIL Open Font License, Version 1.1 (designed by Rodrigo Fuenzalida & Jordan Bell, Google Fonts open-source).
3. **Monospace / Telemetry & Badges:**
   - Stack: `[CSS variable: --font-mono]` `ui-monospace, SFMono-Regular, "JetBrains Mono", Menlo, Consolas, monospace`.
   - Source: `[inferred]` System fonts first, with JetBrains Mono (OFL 1.1) as installed fallback. No remote monospace woff2 requested over network.

### Type Scale & Computed Styles
| Role | Font Family | Desktop Computed (1440px) | Mobile Computed (390px) | Weight | Line Height | Letter Spacing | Text Transform | Evidence Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Hero Display H1** | Space Grotesk | `150.4px` (`9.4rem`) | `52.65px` (`3.29rem`) | `700` | `0.82` (`123.3px` desk / `43.2px` mob) | `-0.062em` (`-9.32px` desk) | `uppercase` | `[computed style: h1]` |
| **Section Title H2** | Space Grotesk | `78.4px` (`4.9rem`) | `37.6px` (`2.35rem`) | `700` | `0.95` (`74.5px` desk) | `-0.04em` (`-3.14px` desk) | `uppercase` | `[computed style: h2.section__title]` |
| **Section Tag H2 (Badge)** | Monospace | `17.6px` | `14.4px` | `600` | `0.95` (`16.7px`) | `+0.24em` (`+4.22px`) | `none` | `[computed style: h2.sec-tag]` |
| **Card Heading H3** | Monospace | `16.32px` | `16.32px` | `600` | `0.95` (`15.5px`) | `+0.16em` (`+2.61px`) | `none` | `[computed style: h3.card__title]` |
| **Feature Label H4** | Space Grotesk | `16.32px` | `16.32px` | `600` | `0.95` (`15.5px`) | `+0.04em` (`+0.65px`) | `uppercase` | `[computed style: h4.feature__label]` |
| **Lead Paragraph** | Space Grotesk | `22.4px` (`1.4rem`) | `16.8px` (`1.05rem`) | `500` | `1.45` (`32.5px`) | `-0.01em` | `none` | `[computed style: p.lead]` |
| **Body Copy** | Space Grotesk | `17.6px` (`1.1rem`) | `16.06px` (`1.0rem`) | `400` | `1.62` (`28.5px` desk / `26.0px` mob) | `-0.005em` (`-0.088px`) | `none` | `[computed style: body, p]` |
| **Micro Monospace** | Monospace | `10.08px` | `10.08px` | `500` | `1.62` (`16.3px`) | `+0.13em` (`+1.31px`) | `none` | `[computed style: span.meta, p.meta]` |
| **Button Text** | Space Grotesk | `17.6px` | `16.06px` | `600` | `1.0` | `normal` | `none` | `[computed style: a.btn]` |
| **Nav Links** | Monospace | `13.12px` | `13.12px` | `600` | `1.0` | `+0.06em` (`+0.79px`) | `none` | `[computed style: a.nav__link]` |

---

## 3. Color System

All base values are defined as CSS variables on `:root` and verified in computed element color outputs.

| Role | Variable Name | Exact Value | Computed RGB / RGBA | Usage on Live Site | Evidence Source |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Page Background** | `--bg` | `#fff8f3` | `rgb(255, 248, 243)` | Root `<body>` background (warm porcelain/cream) | `[CSS variable: --bg]`, `[computed style]` |
| **Surface (Card)** | `--cream` | `#fffdfb` | `rgb(255, 253, 251)` | Content card and panel background | `[CSS variable: --cream]`, `[computed style]` |
| **Surface Dark (Elevated)** | `--dark` | `#29262e` | `rgb(41, 38, 46)` | Inverted dark cards, terminal preview, footer badge | `[CSS variable: --dark]`, `[computed style]` |
| **Primary Ink (Text)** | `--ink` | `#17151a` | `rgb(23, 21, 26)` | Headings, high-contrast titles, primary icons | `[CSS variable: --ink]`, `[computed style]` |
| **Secondary Ink (70%)** | `--ink-70` | `#4a4550` | `rgb(74, 69, 80)` | Body text, lead paragraphs, card descriptions | `[CSS variable: --ink-70]`, `[computed style]` |
| **Muted Ink (55%)** | `--ink-55` | `#6b6572` | `rgb(107, 101, 114)` | Metadata, timestamp micro-labels, section badges | `[CSS variable: --ink-55]`, `[computed style]` |
| **Disabled Ink (35%)** | `--ink-35` | `#97909d` | `rgb(151, 144, 157)` | Placeholder text, disabled inputs, subtle guides | `[CSS variable: --ink-35]`, `[computed style]` |
| **Primary Line / Border** | `--line` | `rgba(23, 21, 26, 0.11)` | `rgba(23, 21, 26, 0.11)` | Card borders, nav divider, grid separators | `[CSS variable: --line]`, `[computed style]` |
| **Strong Border** | `--line-2` | `rgba(23, 21, 26, 0.2)` | `rgba(23, 21, 26, 0.2)` | Active card hover boundary, focused inputs | `[CSS variable: --line-2]`, `[computed style]` |
| **Dark Line (Inverted)** | `--line-dark` | `rgba(255, 248, 243, 0.14)`| `rgba(255, 248, 243, 0.14)`| Borders inside dark cards and modals | `[CSS variable: --line-dark]`, `[computed style]` |
| **Accent Primary (Coral)** | `--coral` | `#ff5a3d` | `rgb(255, 90, 61)` | Brand buttons, primary CTA, countdown focus | `[CSS variable: --coral]`, `[computed style]` |
| **Accent Lavender** | `--lavender`| `#a995ff` | `rgb(169, 149, 255)`| Track 1 pill, secondary gradient meshes | `[CSS variable: --lavender]`, `[computed style]` |
| **Accent Pink** | `--pink` | `#f5b8d0` | `rgb(245, 184, 208)`| Track 2 pill, subtle card wash | `[CSS variable: --pink]`, `[computed style]` |
| **Accent Lime** | `--lime` | `#c9f45a` | `rgb(201, 244, 90)` | Status indicator dot, prize badge, success tags | `[CSS variable: --lime]`, `[computed style]` |

---

## 4. Spacing, Elevation & Surfaces

- **Spacing Scale:**
  - Section Spacing: `clamp(72px, 8vw, 126px)` (`[CSS variable: --space-section]`).
  - Gutter Padding: `clamp(20px, 5vw, 56px)` (`[CSS variable: --gutter]`).
  - Card Inner Padding: `[computed style]` `clamp(24px, 3vw, 40px)`.
  - Micro Element Gap: `8px` (`0.5rem`), `12px` (`0.75rem`), `16px` (`1rem`).
- **Border Radii:**
  - Small elements / tags: `12px` (`[CSS variable: --r-sm: 12px]`).
  - Standard cards / panels: `20px` (`[CSS variable: --r-md: 20px]`).
  - Hero container / modals: `30px` (`[CSS variable: --r-lg: 30px]`).
  - Buttons / pills / badges: `999px` (`[CSS variable: --r-pill: 999px]`).
- **Box Shadows:**
  - Subtle / Resting: `0 2px 10px rgba(23, 21, 26, 0.06)` (`[CSS variable: --shadow-sm]`).
  - Hovered / Floating Card: `0 18px 44px -22px rgba(23, 21, 26, 0.35)` (`[CSS variable: --shadow-md]`).
  - Modal / Overlay Dock: `0 40px 90px -40px rgba(23, 21, 26, 0.45)` (`[CSS variable: --shadow-lg]`).
- **Glassmorphism Recipe:** `[computed style: header#nav, div.card--glass]`
  - Background: `rgba(255, 253, 251, 0.72)`.
  - Backdrop Filter: `blur(12px) saturate(180%)`.
  - Border: `1px solid rgba(23, 21, 26, 0.11)`.
  - Box Shadow: `0 8px 32px 0 rgba(23, 21, 26, 0.08)`.

---

## 5. Graphic Elements

- **Badges & Status Pills:** `[computed style: span.status, span.pill]`
  - Pill radius `999px`, height `28px` to `32px`.
  - Background `rgba(23, 21, 26, 0.04)` or accent wash (`rgba(201, 244, 90, 0.2)` for lime).
  - Contains `8px` circular indicator dot (`span.status__dot`).
- **Cards & Containers:** `[computed style: div.card, div.track-card]`
  - Crisp `1px solid var(--line)` boundary with `20px` radius.
  - Hover elevation with `-4px` Y-translation and `--shadow-md`.
- **Dividers & Hairlines:**
  - Subtle horizontal and vertical hair lines using `1px solid rgba(23, 21, 26, 0.11)`.
- **Gradient Meshes & Ambient Glows:** `[computed style: div.hero__glow, div.mesh-bg]`
  - Radial gradients positioned behind headline: `radial-gradient(circle at 50% 30%, rgba(255, 90, 61, 0.18) 0%, rgba(169, 149, 255, 0.12) 40%, transparent 70%)`.
  - Soft blur: `filter: blur(60px)`.
- **Icons & Artwork:** `[observed]`
  - Zero external icon font libraries (no FontAwesome, Feather, or Lucide CDN requests).
  - All icons rendered as lightweight inline `<svg>` elements with `stroke="currentColor"`, `stroke-width="1.75"`, and `fill="none"`.
  - Hero interactive canvas rendered via vanilla WebGL / 2D context (`canvas#particles`).

---

## 6. Motion & Interaction Catalog

All animations adhere to custom cubic-bezier timing functions:
- Standard Ease: `cubic-bezier(0.22, 1, 0.36, 1)` (`[CSS variable: --ease]`)
- Fast Decelerate: `cubic-bezier(0.16, 1, 0.3, 1)` (`[CSS variable: --ease-out]`)

| Trigger | Target Element | Animated Properties | Duration | Easing Curve | Delay | Distance / Scale | Repeats | Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Continuous Loop** | `span.status__dot` | `transform`, `opacity`, `box-shadow` | `2.4s` | `cubic-bezier(0.22, 1, 0.36, 1)` | `0s` | Scale `1.0` -> `1.4` -> `1.0`, Opacity `1` -> `0.4` -> `1` | `infinite` | `[computed style: @keyframes pulse]` |
| **Scroll / Viewport** | `header#nav.is-stuck` | `transform`, `background-color`, `border-color` | `0.55s` | `cubic-bezier(0.22, 1, 0.36, 1)` | `0s` | Y: `-10px` -> `0px` | No | `[computed style: header#nav]` |
| **Scroll / Viewport** | `section` elements | `opacity`, `transform` | `0.6s` | `cubic-bezier(0.16, 1, 0.3, 1)` | `0.1s` staggered | Y: `30px` -> `0px` | No | `[observed / ui.js]` |
| **Hover** | `a.btn.btn--primary` | `transform`, `box-shadow` | `0.34s` | `cubic-bezier(0.22, 1, 0.36, 1)` | `0s` | Y: `-2px`, Shadow: `--shadow-md` | No | `[computed style: a.btn]` |
| **Hover** | `span.btn__arrow` | `transform` | `0.4s` | `cubic-bezier(0.22, 1, 0.36, 1)` | `0s` | X: `0px` -> `+4px` | No | `[computed style: span.btn__arrow]` |
| **Hover** | `div.card` | `transform`, `border-color`, `box-shadow` | `0.35s` | `cubic-bezier(0.22, 1, 0.36, 1)` | `0s` | Y: `-4px`, Border: `--line-2` | No | `[computed style: div.card]` |
| **Hover / Focus** | `a.nav__link` | `color`, `background-color` | `0.28s` | `cubic-bezier(0.22, 1, 0.36, 1)` | `0s` | None (Color transition) | No | `[computed style: a.nav__link]` |
| **Click / Toggle** | `button.burger` lines | `transform`, `opacity` | `0.4s` | `cubic-bezier(0.22, 1, 0.36, 1)` | `0s` | Line 1: rotate `45deg`, Line 2: opacity `0`, Line 3: rotate `-45deg` | No | `[computed style: span.burger__line]` |
| **Click / Open** | `div#menu.menu` | `opacity`, `transform` | `0.4s` | `cubic-bezier(0.22, 1, 0.36, 1)` | `0s` | Opacity `0` -> `1`, Y: `-20px` -> `0px` | No | `[computed style: div#menu]` |
| **Hover** | `a.skip` | `transform` | `0.28s` | `cubic-bezier(0.22, 1, 0.36, 1)` | `0s` | Y: `-100%` -> `0px` | No | `[computed style: a.skip]` |
| **Mousemove** | `div#cursor.cursor` | `transform`, `width`, `height`, `opacity` | `0.35s` | `cubic-bezier(0.22, 1, 0.36, 1)` | `0s` | Follows mouse pointer coordinate | No | `[computed style: div#cursor]` |

---

## 7. Interaction States

- **Buttons (`.btn`, `.btn--primary`, `.btn--outline`):**
  - Resting: Border `1px solid var(--line)`, background `var(--cream)` or `var(--coral)`.
  - Hover: `transform: translateY(-2px)`, shadow increases to `var(--shadow-md)`, arrow translates `+4px`.
  - Active: `transform: translateY(0px)`, shadow compresses to `var(--shadow-sm)`.
  - Focus-visible: `outline: 2px solid var(--coral); outline-offset: 3px`.
- **Cards (`.card`, `.track-card`):**
  - Resting: Background `var(--cream)`, border `1px solid var(--line)`.
  - Hover: `transform: translateY(-4px)`, border color transitions to `var(--line-2)`, elevated shadow `var(--shadow-md)`.
- **Inputs (`input[type="email"]`, `.form-control`):**
  - Resting: Border `1px solid var(--line)`, background `rgba(255, 255, 255, 0.8)`.
  - Focus: Border `1px solid var(--ink)`, box-shadow `0 0 0 3px rgba(23, 21, 26, 0.08)`.
- **Links (`.nav__link`, `.footer__link`):**
  - Resting: Color `var(--ink-70)`.
  - Hover: Color `var(--ink)`, background `rgba(23, 21, 26, 0.05)`, border-radius `999px`.

---

## 8. Responsive Design & Breakpoints

Extracted from CSS media query inspection across `base.css`, `components.css`, `sections.css`:

| Breakpoint Query | Devices / Form Factor | Layout Shifts Observed | Evidence Source |
| :--- | :--- | :--- | :--- |
| `@media (max-width: 1080px)` | Small Laptops / Landscape Tablets | Nav link spacing shrinks; prize podium columns adjust from 4 to 2 columns | `[observed in CSS]` |
| `@media (max-width: 960px)` | Standard Tablets | Hero stats dock splits into 2x2 grid; card inner padding drops from 40px to 28px | `[observed in CSS]` |
| `@media (max-width: 860px)` | Mobile Breakpoint Barrier | Desktop navigation bar hides (`display: none`); burger menu button appears; multi-column layouts stack to 1 column | `[observed in CSS]` |
| `@media (max-width: 640px)` | Standard Mobile Phones | Display H1 clamps down to `52px`; countdown tiles stack in 2x2 grid; gutter drops to 20px | `[computed style: mobile_typography.json]` |
| `@media (max-width: 560px)` | Compact Mobile Phones | Button width spans `100%`; modal dialogues fill screen width | `[observed in CSS]` |

---

## 9. Accessibility & Reduced Motion

- **`prefers-reduced-motion` Implementation:** `[computed style in base.css]`
  ```css
  @media (prefers-reduced-motion: reduce) {
    *, ::before, ::after {
      animation-duration: 0.001ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.001ms !important;
      scroll-behavior: auto !important;
    }
    .particles, #cursor {
      display: none !important;
    }
  }
  ```
- **Skip Navigation:** `[computed style: a.skip]` Accessible skip link present as first DOM child of `<body>`, keyboard-focusable with `tabindex="0"`, translating into viewport on focus.
- **Color Contrast Observations:**
  - High contrast on primary ink `#17151a` over `#fff8f3` (`15.8:1` ratio - excellent).
  - Subtle muted ink `#97909d` on cream drops near `2.6:1` in non-critical decorative metadata (remedied in our cybersecurity design system).

---

## 10. Tech Stack & Performance Architecture

- **JavaScript Libraries:** `[detectedLibs: 0]`
  - Zero heavy third-party animation frameworks. No GSAP, Lenis, Framer Motion, Three.js, or React detected in runtime window globals.
  - Pure modular vanilla ES modules loaded via `<script type="module">`:
    - `env.js`, `data.js`, `art.js`, `render.js`, `ui.js`, `scroll3d.js`, `app.js`, `auth.js`, `app-boot.js`.
- **Canvas / Particle Implementation:**
  - `scroll3d.js`: Lightweight 2D canvas particle simulation running on `requestAnimationFrame`, binding particle drift and velocity directly to scroll delta. Automatically disabled on mobile touch viewports and `prefers-reduced-motion`.
- **CSS Architecture:**
  - Standardized modern CSS without preprocessor bloat:
    - `base.css`: CSS reset, font-face rules, `:root` design token variables, fluid type clamps.
    - `components.css`: Buttons, pills, badges, inputs, cards, accordion patterns.
    - `sections.css` & `sections-2.css`: Section-specific grid layouts, countdown geometry, podium architecture.
- **Page Weight & Assets:**
  - Total initial HTML + CSS + JS payload approximately `184.5 KB` uncompressed (`[network request summary]`).
  - Font payloads: 3 Google Fonts WOFF2 files totaling approximately `45 KB`.
  - Exceptionally fast First Contentful Paint (< 0.8s) due to absence of JavaScript-dependent rendering.
