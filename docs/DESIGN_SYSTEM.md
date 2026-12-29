# Industrial Cybersecurity Design System: Modbus IDS SOC Dashboard

> **Design Adaptation:** Adapted from the visual rhythm, typographic hierarchy, and motion discipline of `https://herhack.netlify.app/`.
> **Domain Focus:** Operational Technology (OT) / Industrial Control Systems (ICS) / Modbus TCP Network Intrusion Detection & Threat Telemetry.
> **Compliance Benchmark:** WCAG 2.1 AA verified contrast across all visual themes.

---

## 1. Design Principles

1. **Signal Over Noise:** In an industrial plant operations center (SOC), every pixel must communicate actionable state. Fluff, decorative illustrations, and distracting graphics are eliminated. High visual weight is reserved exclusively for anomaly alerts and out-of-spec physical telemetry.
2. **Dense but Breathable:** Telemetry consoles require high information density (packet streams, register offsets, delta timings) without claustrophobia. Spacing scales use generous margins (`clamp(20px, 5vw, 56px)`) around modular, compact data tables.
3. **Tactile Telemetry:** Critical control components (coils, registers, function codes) look physically distinct. Monospace typography, subtle glass containers, and crisp 1px borders evoke high-grade hardware instruments.
4. **Never Rely on Color Alone:** Operators with deuteranopia or protanopia must never mistake a critical alarm for a nominal state. Every severity level couples a dedicated color with a standardized geometric icon identifier and an uppercase textual label.
5. **Zero Gratuitous Motion:** Alert fatigue is fatal in OT environments. Motion is restricted to smooth state transitions and live updates. Shaking, blinking, or disorienting animations are banned. Critical pulse animations must have a calm period $\ge 3.0\text{s}$.

---

## 2. Theme Tokens: Option A vs. Option B

| Token Name | Option A (Dark Graphite / Slate-Navy - Recommended) | Option B (Warm Alabaster / Deep Teal) | Semantic OT Role |
| :--- | :--- | :--- | :--- |
| `--bg-base` | `#0B0E14` (Deep Charcoal Slate) | `#F8F9FA` (Warm Alabaster) | Canvas / App workspace background |
| `--bg-surface` | `#151A23` (Graphite Surface) | `#FFFFFF` (Pure Card Surface) | Resting card, panel, and container background |
| `--bg-elevated` | `#1E2430` (Elevated Panel) | `#F1F5F9` (Subtle Slate Tint) | Modal, flyout drawer, and dropdown background |
| `--bg-console` | `#0F131A` (Deep Console Surface) | `#111827` (Inverted Dark Data Console) | Packet stream inspector and raw hex dump container |
| `--text-primary` | `#F0F4FC` (High-Contrast White-Ice) | `#0F172A` (Deep Slate Navy) | Primary headers, values, active metrics |
| `--text-secondary`| `#CBD5E1` (Cool Slate) | `#334155` (Slate Secondary) | Section subtitles, table column headers |
| `--text-muted` | `#9DA8BA` (Subdued Slate) | `#475569` (Subdued Slate Navy) | Timestamps, micro-labels, packet sequence numbers |
| `--text-console` | `#F0F4FC` (Console Crisp Ice) | `#F3F4F6` (Light Gray Console Text) | Monospace payload text inside dark console panels |
| `--border-subtle` | `rgba(240, 244, 252, 0.08)` | `rgba(15, 23, 42, 0.08)` | Internal table gridlines and subtle card separators |
| `--border-ui` | `#64748B` (High-Contrast Border) | `#526077` (High-Contrast Border) | Interactive control borders, input boundaries ($\ge 3.0:1$) |
| `--accent-primary`| `#38BDF8` (Crisp Cyan Indicator) | `#0369A1` (Deep Sky / Teal Blue) | Primary telemetry focus, active tab pill, selection |
| `--accent-secondary`| `#818CF8` (Electric Indigo) | `#4338CA` (Deep Indigo) | Secondary relationship lines, protocol filters |
| `--glow-primary` | `rgba(56, 189, 248, 0.15)` | `rgba(3, 105, 161, 0.12)` | Subtle perimeter backlight on selected cards |

---

## 3. Severity Classification & Triad Identifiers

In strict adherence to ISO 9241-171 and WCAG 2.1 guideline 1.4.1 (Use of Color), every severity state is represented as a triad: **Color + Icon Identifier + Text Label**.

| Severity | Option A Color | Option B Color | Standard Icon Identifier | Text Label | Modbus IDS Context & Rule Action |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Low** | `#34D399` (Mint Emerald) | `#047857` (Emerald 700) | `icon-info-circle` `[i]` | `LOW` | Benign protocol anomaly, polling jitter, unknown unit ID with no state write. |
| **Medium** | `#FBBF24` (Amber Warm) | `#B45309` (Amber 700) | `icon-alert-triangle` `[!]` | `MEDIUM` | Unrecognized Modbus function code (e.g. FC 17, 20), unmapped register probe. |
| **High** | `#FB923C` (Tangerine Orange)| `#C2410C` (Orange 700) | `icon-shield-alert` `[^]` | `HIGH` | Unauthorized write to sensitive coils (FC 05, FC 15) or holding registers (FC 06, FC 16). |
| **Critical** | `#F87171` (Signal Crimson) | `#B91C1C` (Red 700) | `icon-oct-alert` `[X]` | `CRITICAL` | Confirmed PLC memory wipe, illegal diagnostic restart (FC 08), MitM injection. |

---

## 4. Color-Blind-Safe Chart Palette: Okabe & Ito (2008) / Wong (2011)

Authentic 6-color categorical palette verified via CVD simulation (`scripts/cvd_check.py`) using Machado et al. (2009) transformation matrices across Normal, Protanopia, Deuteranopia, and Tritanopia.
- Source Citation: Bang Wong (2011), "Points of view: Color blindness", Nature Methods 8, 441. https://doi.org/10.1038/nmeth.1618
- Reference: Masataka Okabe and Kei Ito (2008), "Color Universal Design (CUD)". https://jfly.uni-koeln.de/color/

| Series Order | Series Name | Exact Hex | RGB Tuple | Primary Metric Mapping | Contrast on Dark (`#151A23`) | Min CVD $\Delta E$ |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | Orange | `#E69F00` | `rgb(230, 159, 0)` | Inbound Modbus TCP Request Rate (`req/s`) | `7.74:1` (PASS) | `17.04` (PASS) |
| **2** | Sky Blue | `#56B4E9` | `rgb(86, 180, 233)`| Outbound Modbus TCP Response Latency (`ms`) | `7.56:1` (PASS) | `16.05` (PASS) |
| **3** | Bluish Green | `#009E73` | `rgb(0, 158, 115)` | Normal Read Volume (FC 01, 02, 03, 04) | `5.10:1` (PASS) | `16.05` (PASS) |
| **4** | Yellow | `#F0E442` | `rgb(240, 228, 66)` | Baseline Statistical Mean Reference Line | `13.19:1` (PASS) | `17.04` (PASS) |
| **5** | Blue | `#0072B2` | `rgb(0, 114, 178)` | Diagnostic & Exception Counters (FC 08) | `3.36:1` (PASS) | `26.43` (PASS) |
| **6** | Vermilion | `#D55E00` | `rgb(213, 94, 0)` | Unauthorized Write Volume (FC 05, 06, 15, 16) | `4.51:1` (PASS) | `18.22` (PASS) |

### Light-Theme Surface Contrast & Outline Strategy
Against Option B light surfaces (`#FFFFFF` and `#F8F9FA`):
- Bluish Green (`#009E73`): `3.42:1` (PASS $\ge 3.0:1$)
- Blue (`#0072B2`): `5.19:1` (PASS $\ge 3.0:1$)
- Vermilion (`#D55E00`): `3.87:1` (PASS $\ge 3.0:1$)
- Yellow (`#F0E442`): `1.32:1` (FAIL without boundary)
- Orange (`#E69F00`): `2.25:1` (FAIL without boundary)
- Sky Blue (`#56B4E9`): `2.31:1` (FAIL without boundary)

**Design Decision (1.5px Dark Outline):**
Synthetically darkening Orange, Sky Blue, and Yellow to achieve $\ge 3.0:1$ on white causes severe color-blind discrimination failures (e.g. minimum CVD $\Delta E$ drops to $5.79$ under Protanopia between dark amber and vermilion, and $1.47$ under Tritanopia between dark sky blue and blue). In accordance with Okabe & Ito (2008) and Nature Methods (Wong 2011), the canonical palette is preserved, and light-theme chart marks are rendered with a `1.5px solid #1E2430` outline boundary (`13.9:1` contrast against `#FFFFFF`), fulfilling WCAG 2.1 SC 1.4.11 without compromising CVD safety.

---

## 5. Contrast Verification Report

The contrast script `scripts/contrast.py` verifies all 29 core theme pairs using the WCAG 2.1 linearized sRGB luminance equation:
$$L = 0.2126 \cdot R_{\text{linear}} + 0.7152 \cdot G_{\text{linear}} + 0.0722 \cdot B_{\text{linear}}$$
$$\text{Ratio} = \frac{L_1 + 0.05}{L_2 + 0.05}$$

### Verbatim Output of `python scripts/contrast.py`:
```
================================================================================
WCAG 2.1 CONTRAST VERIFICATION REPORT
Standards: Normal Text >= 4.5:1 (AA), Large Text / UI Controls >= 3.0:1 (AA)
================================================================================

--- OPTION A: DARK CYBERSECURITY PALETTE ---
  [PASS] Text Primary on Background                       | #F0F4FC on #0B0E14 | Ratio: 17.52:1 (req >= 4.5:1)
  [PASS] Text Primary on Surface                          | #F0F4FC on #151A23 | Ratio: 15.82:1 (req >= 4.5:1)
  [PASS] Text Primary on Elevated Surface                 | #F0F4FC on #1E2430 | Ratio: 14.11:1 (req >= 4.5:1)
  [PASS] Text Muted on Background                         | #9DA8BA on #0B0E14 | Ratio:  8.04:1 (req >= 4.5:1)
  [PASS] Text Muted on Surface                            | #9DA8BA on #151A23 | Ratio:  7.26:1 (req >= 4.5:1)
  [PASS] Accent Cyan on Background                        | #38BDF8 on #0B0E14 | Ratio:  9.02:1 (req >= 4.5:1)
  [PASS] Accent Cyan on Surface                           | #38BDF8 on #151A23 | Ratio:  8.14:1 (req >= 4.5:1)
  [PASS] Accent Indigo on Background                      | #818CF8 on #0B0E14 | Ratio:  6.48:1 (req >= 4.5:1)
  [PASS] Severity Low (#34D399) on Surface                | #34D399 on #151A23 | Ratio:  9.07:1 (req >= 4.5:1)
  [PASS] Severity Medium (#FBBF24) on Surface             | #FBBF24 on #151A23 | Ratio: 10.45:1 (req >= 4.5:1)
  [PASS] Severity High (#FB923C) on Surface               | #FB923C on #151A23 | Ratio:  7.71:1 (req >= 4.5:1)
  [PASS] Severity Critical (#F87171) on Surface           | #F87171 on #151A23 | Ratio:  6.31:1 (req >= 4.5:1)
  [PASS] UI Control Border (#64748B) on Background        | #64748B on #0B0E14 | Ratio:  4.06:1 (req >= 3.0:1)
  [PASS] UI Control Border (#64748B) on Surface           | #64748B on #151A23 | Ratio:  3.67:1 (req >= 3.0:1)

--- OPTION B: LIGHT CYBERSECURITY PALETTE ---
  [PASS] Text Primary on Background                       | #0F172A on #F8F9FA | Ratio: 16.94:1 (req >= 4.5:1)
  [PASS] Text Primary on Surface                          | #0F172A on #FFFFFF | Ratio: 17.85:1 (req >= 4.5:1)
  [PASS] Text Muted on Background                         | #475569 on #F8F9FA | Ratio:  7.19:1 (req >= 4.5:1)
  [PASS] Text Muted on Surface                            | #475569 on #FFFFFF | Ratio:  7.58:1 (req >= 4.5:1)
  [PASS] Accent Deep Teal (#0369A1) on Background         | #0369A1 on #F8F9FA | Ratio:  5.63:1 (req >= 4.5:1)
  [PASS] Accent Deep Teal (#0369A1) on Surface            | #0369A1 on #FFFFFF | Ratio:  5.93:1 (req >= 4.5:1)
  [PASS] Accent Deep Indigo (#4338CA) on Surface          | #4338CA on #FFFFFF | Ratio:  7.90:1 (req >= 4.5:1)
  [PASS] Severity Low (#047857) on Surface                | #047857 on #FFFFFF | Ratio:  5.48:1 (req >= 4.5:1)
  [PASS] Severity Medium (#B45309) on Surface             | #B45309 on #FFFFFF | Ratio:  5.02:1 (req >= 4.5:1)
  [PASS] Severity High (#C2410C) on Surface               | #C2410C on #FFFFFF | Ratio:  5.18:1 (req >= 4.5:1)
  [PASS] Severity Critical (#B91C1C) on Surface           | #B91C1C on #FFFFFF | Ratio:  6.47:1 (req >= 4.5:1)
  [PASS] Console Text (#F3F4F6) on Console Surface (#111827) | #F3F4F6 on #111827 | Ratio: 16.12:1 (req >= 4.5:1)
  [PASS] Console Muted (#9CA3AF) on Console Surface (#111827) | #9CA3AF on #111827 | Ratio:  6.99:1 (req >= 4.5:1)
  [PASS] UI Control Border (#526077) on Background        | #526077 on #F8F9FA | Ratio:  6.04:1 (req >= 3.0:1)
  [PASS] UI Control Border (#526077) on Surface           | #526077 on #FFFFFF | Ratio:  6.37:1 (req >= 3.0:1)

================================================================================
RESULT: ALL 29 COLOR PAIRS MEET OR EXCEED WCAG 2.1 AA BENCHMARKS.
================================================================================
```

---

## 6. Typography Scale & Open-Source Fonts

All fonts are free, open-source under the SIL Open Font License (OFL) 1.1:

1. **Display & Section Titles:** `Space Grotesk` (OFL 1.1, Google Fonts). Crisp, geometric, authoritative.
2. **Dashboard UI & Body:** `Inter` (OFL 1.1, Google Fonts). Highly legible tabular numerals and neutral metrics.
3. **Telemetry, Packets, Addresses & Hex:** `JetBrains Mono` (OFL 1.1, JetBrains / Google Fonts). Unambiguous distinguishing between `0` / `O` and `1` / `l`.

| Level | Family | Desktop Clamp | Line Height | Tracking | Weight | Semantic OT Usage |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Display H1** | Space Grotesk | `clamp(2.5rem, 5vw, 4.0rem)` | `1.0` | `-0.04em` | `700` | Incident Commander summary title |
| **Section Title H2** | Space Grotesk | `clamp(1.75rem, 3vw, 2.5rem)` | `1.1` | `-0.02em` | `600` | View headers (Live Capture, Rules, Forensic) |
| **Card Title H3** | Space Grotesk | `clamp(1.1rem, 1.5vw, 1.35rem)` | `1.2` | `-0.01em` | `600` | Metric card headers, panel titles |
| **Body Standard** | Inter | `clamp(0.95rem, 0.9rem + 0.2vw, 1.05rem)`| `1.5` | `normal` | `400` | Investigation notes, rule descriptions |
| **Monospace Large** | JetBrains Mono | `clamp(1.25rem, 2vw, 1.75rem)` | `1.1` | `0` | `700` | Primary metric telemetry readouts (`502 p/s`) |
| **Monospace Body** | JetBrains Mono | `clamp(0.85rem, 0.8rem + 0.15vw, 0.95rem)`| `1.4` | `0` | `500` | Packet table cells, IP:Port addresses |
| **Monospace Micro** | JetBrains Mono | `clamp(0.7rem, 0.65rem + 0.1vw, 0.78rem)` | `1.3` | `+0.05em` | `600` | Modbus function codes, MBAP headers, hex tags |

---

## 7. Surfaces & Component Recipes

### Metric Card (`.metric-card`)
```css
.metric-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: 16px;
  padding: 24px;
  box-shadow: 0 4px 20px -2px rgba(0, 0, 0, 0.25);
  transition: transform 150ms var(--ease), border-color 150ms var(--ease);
}
.metric-card:hover {
  transform: translateY(-2px);
  border-color: var(--border-ui);
}
```

### Modbus Packet Stream Table (`.packet-table`)
```css
.packet-table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  font-family: var(--font-mono);
  font-size: var(--fs-mono-sm);
}
.packet-table th {
  background: var(--bg-elevated);
  color: var(--text-muted);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  padding: 10px 16px;
  border-bottom: 1px solid var(--border-ui);
}
.packet-table td {
  padding: 12px 16px;
  border-bottom: 1px solid var(--border-subtle);
  color: var(--text-primary);
}
.packet-table tr:hover td {
  background: rgba(56, 189, 248, 0.04);
}
```

### Rule Violation Banner (`.violation-banner`)
```css
.violation-banner {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px 20px;
  border-radius: 12px;
  border-left: 4px solid var(--severity-color);
  background: rgba(248, 113, 113, 0.08); /* When Critical */
  border: 1px solid rgba(248, 113, 113, 0.25);
  backdrop-filter: blur(8px);
}
```

### Status Triad Pill (`.status-pill`)
```css
.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 4px 12px;
  border-radius: 999px;
  font-family: var(--font-mono);
  font-size: var(--fs-mono-xs);
  font-weight: 700;
  letter-spacing: 0.06em;
  background: var(--bg-elevated);
  border: 1px solid var(--border-ui);
}
.status-pill--critical {
  color: var(--sev-critical);
  border-color: rgba(248, 113, 113, 0.4);
  background: rgba(248, 113, 113, 0.1);
}
```

### Terminal / Hex Inspector Pane (`.terminal-pane`)
```css
.terminal-pane {
  background: var(--bg-console);
  border: 1px solid var(--border-ui);
  border-radius: 12px;
  padding: 16px;
  font-family: var(--font-mono);
  color: var(--text-console);
  line-height: 1.6;
  overflow-x: auto;
  box-shadow: inset 0 2px 8px rgba(0, 0, 0, 0.4);
}
```

---

## 8. Motion Rules & Safety Constraints

### Motion Hierarchy
- **What Moves:**
  - Active hover boundaries and elevations (fast 150ms).
  - Toast and drawer entrances (normal 300ms).
  - Live metric count rollups and sparkline transitions (normal 300ms).
  - Status indicator live heartbeat: gentle 3.2s pulse on critical state.
- **What Stays Rock-Solid:**
  - Layout grids, table column widths, and panel structures must NEVER shift during an active security incident.
  - Zero camera shake, zero red screen flashes, zero strobe effects.

### Safety Constraints
- **Max Looping Animations:** Maximum of **two** looping visual animations permitted in the active viewport simultaneously.
- **Pulse Rate:** Any looping alert pulse must have a cycle period $\ge 3.0\text{s}$ (default: `3.2s`) to prevent cognitive exhaustion.
- **Window Blur / Inactive Tab:** All requestAnimationFrame and CSS animation loops must automatically pause when `document.hidden === true`.

### Prefers-Reduced-Motion Specification
```css
@media (prefers-reduced-motion: reduce) {
  *, ::before, ::after {
    animation-duration: 0.001ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.001ms !important;
  }
  .status-dot--pulse {
    animation: none !important;
    opacity: 1 !important;
  }
}
```
