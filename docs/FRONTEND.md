# Frontend Architecture & Motion Kit Documentation

Modbus IDS Frontend: React 19 + TypeScript + Vite + Tailwind CSS v4.

## Motion Kit Components (`frontend/src/design/motion-kit.tsx`)
1. **`Reveal`**: Smooth element entrance using CSS transform (`translateY: 20px -> 0px`) and opacity. Renders instantly when `prefers-reduced-motion` is active.
2. **`Stagger`**: Orchestrates sequential `Reveal` delays across child lists (default 60ms stagger interval) without layout recalculations.
3. **`CountUp`**: Animated numeric rollups using `requestAnimationFrame` with cubic deceleration. Pauses when tab is hidden; displays final value directly in reduced motion mode.
4. **`DriftBackground`**: Ambient background mesh drift using GPU-accelerated 3D transforms (`translate3d`). Suspends animation loops when `document.hidden` is true.

## Design Constraints Enforced
- **Strict Transform & Opacity**: Zero layout thrashing; dimensions and positioning never mutate during animations.
- **Accessibility & Air-Gap Compliance**: Self-hosted fonts via `@fontsource`; complete suppression of motion under `prefers-reduced-motion: reduce`.
- **Cognitive Safety in OT**: No flashing, strobes, or viewport shakes; maximum 2 concurrent ambient animation loops on screen.

## WebSocket Streaming Telemetry & Security Configuration

The telemetry stream connection is managed by `useStream()` (`frontend/src/hooks/useStream.ts`):

1. **Default Production Endpoint:** `ws://127.0.0.1:8000/ws/stream`
2. **Build/Deployment Configuration:** Overridable at build/runtime via `VITE_WS_URL` environment variable (e.g. `VITE_WS_URL=ws://127.0.0.1:8765/ws/stream`).
3. **QA-Only Query Override (`?ws=...`):**
   - Strictly forbidden and ignored in standard production builds (`import.meta.env.PROD === true`).
   - Permitted only in development mode (`import.meta.env.DEV === true`) or when the dedicated QA build flag `VITE_ALLOW_WS_OVERRIDE="true"` is set during compilation or preview.
   - **Loopback Enforcement:** Permitted overrides must strictly parse to `127.0.0.1` or `localhost`. Any non-local hostname (e.g. external IPs, remote domains) is unconditionally rejected, falling back to the configured default to prevent telemetry exfiltration or SSRF.
4. **Connection & Data Labels:**
   - Active stream status displays `CONNECTED`.
   - Data origin indicator reflects the message envelope's `is_mock` flag: displays `MOCK` when `is_mock: true` and `LIVE` only when validated live traffic (`is_mock: false`) is received.

