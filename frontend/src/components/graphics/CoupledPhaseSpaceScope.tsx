import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { CornerBrackets } from '@/components/common/TacticalGrid';

interface IedSpec {
  id: string;
  ip: string;
  role: string;
  diLabel: string;
  irLabel: string;
  legacyMax: number;
  safeMin: number;
  safeMax: number;
  mean: number;
  reductionPct: number;
  empiricalSpoof: number;
  slewMax: number;
}

const IED_SPECS: IedSpec[] = [
  {
    id: 'bus',
    ip: '185.175.0.5',
    role: 'BUS / TRANSFORMER',
    diLabel: 'DI[5]',
    irLabel: 'IR[5]',
    legacyMax: 13060,
    safeMin: 9948,
    safeMax: 12085,
    mean: 11506,
    reductionPct: 83.64,
    empiricalSpoof: 4500,
    slewMax: 3205.63,
  },
  {
    id: 'feeder',
    ip: '185.175.0.4',
    role: 'FEEDER SWITCHGEAR',
    diLabel: 'DI[8]',
    irLabel: 'IR[8]',
    legacyMax: 13019,
    safeMin: 9980,
    safeMax: 12144,
    mean: 11492,
    reductionPct: 83.38,
    empiricalSpoof: 0,
    slewMax: 3191.74,
  },
  {
    id: 'gen',
    ip: '185.175.0.8',
    role: 'GENERATION PROT',
    diLabel: 'DI[8]',
    irLabel: 'IR[8]',
    legacyMax: 12896,
    safeMin: 9960,
    safeMax: 12121,
    mean: 11489,
    reductionPct: 83.24,
    empiricalSpoof: 5000,
    slewMax: 3163.95,
  },
];

// Deterministic clean sample offsets anchored around real_normal15_ir5_slice.json
const CLEAN_CLOUD = Array.from({ length: 42 }, (_, i) => ({
  seed: i * 1.37,
  phase: (i / 42) * Math.PI * 2,
  amp: (i % 7) * 52 - 140,
}));

export function CoupledPhaseSpaceScope() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [selectedIedId, setSelectedIedId] = useState<string>('bus');
  const [probe, setProbe] = useState<{ diState: boolean; irVal: number; label?: string }>({
    diState: false,
    irVal: 4500,
    label: 'EMPIRICAL FDI',
  });

  const activeIed = IED_SPECS.find((d) => d.id === selectedIedId) ?? IED_SPECS[0];

  const stateRef = useRef({
    ied: activeIed,
    probeDi: false,
    probeIr: 4500,
    caliperProgress: 0,
    hovering: false,
    shockPhase: 0,
  });

  useEffect(() => {
    stateRef.current.ied = activeIed;
    stateRef.current.caliperProgress = 0;
    stateRef.current.probeDi = false;
    stateRef.current.probeIr = activeIed.empiricalSpoof;
    setProbe({ diState: false, irVal: activeIed.empiricalSpoof, label: 'EMPIRICAL FDI' });
  }, [activeIed]);

  useEffect(() => {
    stateRef.current.probeDi = probe.diState;
    stateRef.current.probeIr = probe.irVal;
  }, [probe]);

  const insideLegacy = probe.irVal >= 0 && probe.irVal <= activeIed.legacyMax;
  const insideCausal = probe.diState
    ? probe.irVal <= 200
    : probe.irVal >= activeIed.safeMin && probe.irVal <= activeIed.safeMax;
  const isCaughtByPhysics = !insideCausal;
  const isCoSpoofLimit = probe.diState && probe.irVal <= 200 && probe.label === 'CO-SPOOF LIMIT*';

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const padL = 72;
    const padR = 28;
    const padT = 36;
    const padB = 42;
    const rx = Math.max(0, Math.min(1, (e.clientX - rect.left - padL) / Math.max(1, rect.width - padL - padR)));
    const ry = Math.max(0, Math.min(1, 1 - (e.clientY - rect.top - padT) / Math.max(1, rect.height - padT - padB)));
    const diState = rx >= 0.56;
    const irVal = Math.round(ry * activeIed.legacyMax);
    stateRef.current.hovering = true;
    setProbe({ diState, irVal });
  };

  const handlePointerLeave = () => {
    stateRef.current.hovering = false;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    const height = 320;

    const resize = () => {
      const nw = Math.max(280, Math.round(canvas.parentElement?.clientWidth || 900));
      if (nw === width) return;
      width = nw;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(() => requestAnimationFrame(resize));
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    let t = 0;
    let last = performance.now();

    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      t += dt;

      const st = stateRef.current;
      st.caliperProgress = Math.min(1, st.caliperProgress + dt * 1.15);
      const ease = 1 - Math.pow(1 - st.caliperProgress, 3);
      st.shockPhase = (st.shockPhase + dt * 1.4) % 1;

      const ied = st.ied;
      const padL = 72;
      const padR = 28;
      const padT = 36;
      const padB = 42;
      const plotW = Math.max(120, width - padL - padR);
      const plotH = Math.max(120, height - padT - padB);

      const yForVal = (v: number) => padT + (1 - Math.max(0, Math.min(ied.legacyMax, v)) / ied.legacyMax) * plotH;
      const col0X = padL + plotW * 0.28;
      const col1X = padL + plotW * 0.78;
      const colHalfW = Math.min(115, plotW * 0.21);

      ctx.clearRect(0, 0, width, height);

      // Background drafting grid
      ctx.save();
      ctx.strokeStyle = 'rgba(236,235,230,0.08)';
      ctx.lineWidth = 1;
      for (let step = 0; step <= 4; step++) {
        const y = padT + (step / 4) * plotH;
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(width - padR, y);
        ctx.stroke();

        const valLabel = Math.round(ied.legacyMax * (1 - step / 4)).toLocaleString();
        ctx.font = '500 9.5px "JetBrains Mono", monospace';
        ctx.fillStyle = '#5E636E';
        ctx.textAlign = 'right';
        ctx.fillText(valLabel, padL - 10, y + 3);
      }

      // Vertical regime divider
      const midX = padL + plotW * 0.56;
      ctx.setLineDash([3, 5]);
      ctx.strokeStyle = 'rgba(236,235,230,0.16)';
      ctx.beginPath();
      ctx.moveTo(midX, padT);
      ctx.lineTo(midX, height - padB);
      ctx.stroke();
      ctx.setLineDash([]);

      // Axis labels
      ctx.textAlign = 'center';
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillStyle = '#9CA0A8';
      ctx.fillText(`${ied.diLabel} = FALSE (ENERGIZED)`, col0X, height - 16);
      ctx.fillText(`${ied.diLabel} = TRUE (DE-ENERGIZED)`, col1X, height - 16);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#5E636E';
      ctx.fillText(`2D PHASE SPACE // ${ied.ip} · ${ied.diLabel} ↔ ${ied.irLabel}`, padL, 20);
      ctx.restore();

      // Legacy univariate blind box [0, legacyMax]
      ctx.save();
      ctx.fillStyle = 'rgba(239, 68, 68, 0.05)';
      ctx.fillRect(col0X - colHalfW, yForVal(ied.legacyMax), colHalfW * 2, yForVal(0) - yForVal(ied.legacyMax));
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.55)';
      ctx.lineWidth = 1.25;
      ctx.strokeRect(col0X - colHalfW, yForVal(ied.legacyMax), colHalfW * 2, yForVal(0) - yForVal(ied.legacyMax));
      ctx.setLineDash([]);

      ctx.font = '600 9px "JetBrains Mono", monospace';
      ctx.fillStyle = '#EF4444';
      ctx.fillText(`LEGACY UNIVARIATE BOX [0, ${ied.legacyMax.toLocaleString()}]`, col0X - colHalfW + 8, yForVal(ied.legacyMax) + 14);
      ctx.restore();

      // Animated Caliper Clamp sweeping down from legacyMax -> safeMax and up from 0 -> safeMin
      const clampTop = ied.legacyMax - (ied.legacyMax - ied.safeMax) * ease;
      const clampBot = ied.safeMin * ease;
      const safeTopY = yForVal(clampTop);
      const safeBotY = yForVal(clampBot);

      ctx.save();
      // Rejected forbidden volume tint
      ctx.fillStyle = `rgba(239, 68, 68, ${0.11 * ease})`;
      ctx.fillRect(col0X - colHalfW, safeBotY, colHalfW * 2, yForVal(0) - safeBotY);
      ctx.fillRect(col0X - colHalfW, yForVal(ied.legacyMax), colHalfW * 2, safeTopY - yForVal(ied.legacyMax));

      // Safe causal manifold (green)
      ctx.fillStyle = 'rgba(34, 197, 94, 0.16)';
      ctx.fillRect(col0X - colHalfW, safeTopY, colHalfW * 2, Math.max(4, safeBotY - safeTopY));
      ctx.strokeStyle = '#22C55E';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(col0X - colHalfW, safeTopY, colHalfW * 2, Math.max(4, safeBotY - safeTopY));

      // Caliper ticks on both walls
      ctx.strokeStyle = '#E89624';
      ctx.lineWidth = 1.4;
      for (const wallY of [safeTopY, safeBotY]) {
        ctx.beginPath();
        ctx.moveTo(col0X - colHalfW - 8, wallY);
        ctx.lineTo(col0X - colHalfW + 6, wallY);
        ctx.moveTo(col0X + colHalfW - 6, wallY);
        ctx.lineTo(col0X + colHalfW + 8, wallY);
        ctx.stroke();
      }

      // Label safe manifold
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.fillStyle = '#22C55E';
      ctx.fillText(
        `CAUSAL MANIFOLD [${ied.safeMin.toLocaleString()}, ${ied.safeMax.toLocaleString()}] (−${ied.reductionPct}%)`,
        col0X - colHalfW + 8,
        Math.max(safeTopY + 13, padT + 26)
      );

      // De-energized zero locus (DI=TRUE => IR=0)
      const zeroY = yForVal(0);
      ctx.fillStyle = 'rgba(34, 197, 94, 0.22)';
      ctx.fillRect(col1X - colHalfW * 0.78, zeroY - 12, colHalfW * 1.56, 12);
      ctx.strokeStyle = '#22C55E';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(col1X - colHalfW * 0.78, zeroY - 12, colHalfW * 1.56, 12);
      ctx.font = '600 9px "JetBrains Mono", monospace';
      ctx.fillStyle = '#86EFAC';
      ctx.textAlign = 'center';
      ctx.fillText('ZERO LOCUS · IR = 0', col1X, zeroY - 18);
      ctx.restore();

      // Orbiting real clean telemetry sample cloud
      ctx.save();
      for (let i = 0; i < CLEAN_CLOUD.length; i++) {
        const pt = CLEAN_CLOUD[i];
        const px = col0X + Math.sin(t * 0.45 + pt.phase) * (colHalfW * 0.72) + Math.cos(pt.seed) * 16;
        const val = ied.mean + pt.amp + Math.sin(t * 0.9 + pt.seed) * 45;
        const py = yForVal(Math.max(ied.safeMin + 90, Math.min(ied.safeMax - 90, val)));
        ctx.fillStyle = i % 5 === 0 ? 'rgba(236,235,230,0.85)' : 'rgba(34,197,94,0.65)';
        ctx.fillRect(px - 1.5, py - 1.5, 3, 3);
      }
      ctx.restore();

      // Probe reticle + orthogonal residual laser
      const px = st.probeDi ? col1X : col0X;
      const py = yForVal(st.probeIr);
      const validRefY = st.probeDi
        ? zeroY - 4
        : st.probeIr < ied.safeMin
          ? yForVal(ied.safeMin)
          : st.probeIr > ied.safeMax
            ? yForVal(ied.safeMax)
            : py;
      const violates = st.probeDi
        ? st.probeIr > 200
        : st.probeIr < ied.safeMin || st.probeIr > ied.safeMax;

      ctx.save();
      if (violates) {
        // Residual laser vector
        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px, validRefY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Shockwave square ring
        const r = 8 + st.shockPhase * 22;
        ctx.strokeStyle = `rgba(239, 68, 68, ${(1 - st.shockPhase) * 0.85})`;
        ctx.lineWidth = 1.3;
        ctx.strokeRect(px - r, py - r, r * 2, r * 2);

        const delta = Math.round(Math.abs(st.probeDi ? st.probeIr : st.probeIr - (st.probeIr < ied.safeMin ? ied.safeMin : ied.safeMax)));
        ctx.font = '700 9.5px "JetBrains Mono", monospace';
        ctx.fillStyle = '#FCA5A5';
        ctx.textAlign = 'left';
        ctx.fillText(`Δ = ${delta.toLocaleString()} CNT`, px + 14, (py + validRefY) * 0.5 + 3);
      }

      // Crosshair reticle
      ctx.strokeStyle = violates ? '#EF4444' : '#22C55E';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(px - 10, py);
      ctx.lineTo(px + 10, py);
      ctx.moveTo(px, py - 10);
      ctx.lineTo(px, py + 10);
      ctx.stroke();
      ctx.fillStyle = violates ? '#EF4444' : '#22C55E';
      ctx.fillRect(px - 3, py - 3, 6, 6);

      ctx.font = '700 9.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(
        `PROBE: ${ied.irLabel}=${st.probeIr.toLocaleString()}`,
        Math.min(width - 175, px + 12),
        Math.max(padT + 14, py - 10)
      );
      ctx.restore();

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <div className="relative bg-[#0B0D10] border border-[var(--border-ui)] text-[#ECEBE6]">
      <CornerBrackets color="rgba(236, 235, 230, 0.35)" size={8} />

      {/* Top Controls: IED Selector + Spoof Presets */}
      <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap border border-[var(--border-subtle)] divide-x divide-[var(--border-subtle)] bg-[#0A0B0D]">
          {IED_SPECS.map((ied) => {
            const active = ied.id === selectedIedId;
            return (
              <button
                key={ied.id}
                type="button"
                onClick={() => setSelectedIedId(ied.id)}
                style={{ boxShadow: active ? 'inset 0 -2px 0 0 #E89624' : 'none' }}
                className={`px-3 py-1.5 font-mono text-[10px] tracking-[0.12em] uppercase cursor-pointer transition-colors ${
                  active ? 'bg-[#15181E] text-[#ECEBE6] font-bold' : 'text-[#9CA0A8] hover:text-[#ECEBE6]'
                }`}
              >
                {ied.ip.split('.').pop()} · {ied.role.split(' ')[0]}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setProbe({ diState: false, irVal: activeIed.empiricalSpoof, label: 'EMPIRICAL FDI' })}
            className="px-2.5 py-1.5 border border-[#EF4444]/50 bg-[#EF4444]/15 text-[#FCA5A5] font-mono text-[9.5px] font-bold uppercase tracking-[0.12em] hover:bg-[#EF4444]/25 cursor-pointer"
          >
            [EMPIRICAL FDI]
          </button>
          <button
            type="button"
            onClick={() => setProbe({ diState: false, irVal: activeIed.mean - 248, label: 'STEALTH DRIFT' })}
            className="px-2.5 py-1.5 border border-[#E89624]/50 bg-[#E89624]/15 text-[#FCD34D] font-mono text-[9.5px] font-bold uppercase tracking-[0.12em] hover:bg-[#E89624]/25 cursor-pointer"
          >
            [STEALTH DRIFT]
          </button>
          <button
            type="button"
            onClick={() => setProbe({ diState: true, irVal: 0, label: 'CO-SPOOF LIMIT*' })}
            className="px-2.5 py-1.5 border border-[var(--border-ui)] bg-transparent text-[#9CA0A8] font-mono text-[9.5px] uppercase tracking-[0.12em] hover:text-[#ECEBE6] hover:border-[#E89624] cursor-pointer"
          >
            [CO-SPOOF LIMIT*]
          </button>
        </div>
      </div>

      {/* Bounded 2D Canvas */}
      <div
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="relative h-[320px] w-full bg-[#07080A] overflow-hidden cursor-crosshair"
      >
        <canvas ref={canvasRef} className="absolute inset-0 block" />
      </div>

      {/* Live 4-Engine Verdict Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] bg-[#0A0B0D] font-mono">
        <div className="px-4 py-3">
          <div className="text-[9px] uppercase tracking-[0.14em] text-[#5E636E]">RULES R1–R9</div>
          <div className="text-[12.5px] font-bold text-[#9CA0A8] mt-0.5">
            {insideLegacy ? 'BLIND (IN RANGE)' : 'FLAGGED'}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[9px] uppercase tracking-[0.14em] text-[#5E636E]">FSM / MARKOV</div>
          <div className="text-[12.5px] font-bold text-[#9CA0A8] mt-0.5">BLIND (VALID SEQ)</div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[9px] uppercase tracking-[0.14em] text-[#5E636E]">STEALTH CUT</div>
          <div className="text-[12.5px] font-bold text-[#E89624] mt-0.5 tabular-nums">
            −{activeIed.reductionPct}% (MAX {activeIed.slewMax.toFixed(0)}/s)
          </div>
        </div>
        <div className="px-4 py-3 bg-[#111318]">
          <div className="text-[9px] uppercase tracking-[0.14em] text-[#22C55E]">OUR INVARIANT (L4)</div>
          <div
            className="text-[12.5px] font-bold mt-0.5 tabular-nums"
            style={{ color: isCoSpoofLimit ? '#E89624' : isCaughtByPhysics ? '#EF4444' : '#22C55E' }}
          >
            {isCoSpoofLimit ? (
              'LIMIT* (CO-SPOOFED)'
            ) : isCaughtByPhysics ? (
              <>
                CAUGHT · 4.8 <span className="normal-case">µs</span>
              </>
            ) : (
              'SAFE / NOMINAL'
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
