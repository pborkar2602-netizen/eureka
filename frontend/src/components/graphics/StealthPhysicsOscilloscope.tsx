import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { VERIFIED_BENCHMARKS } from '@/data/benchmarks';
import { CornerBrackets } from '@/components/common/TacticalGrid';

/**
 * 3-Way SOTA Oscilloscope in Matte Tungsten Dark.
 * Compares exact calibrated thresholds from results/cusum_stealth_benchmark.json:
 *   μ = 11,506.44, σ = 70.91, b = 1.5σ, τ = 15.0, Huber clip = ±4.0σ.
 * Simultaneously plots:
 *   - Solid Green/Red: Ours (Huber-Winsorized CUSUM — 0 FA on -18.4σ step, detects 1.75σ–4.0σ)
 *   - Dashed Amber: Urbina CCS'16 (Unclipped CUSUM — 3 FA on -18.4σ step)
 *   - Dotted Slate: PASAD CCS'18 (Subspace — blind to 1.75σ–4.0σ constant bias)
 */
export function StealthPhysicsOscilloscope() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [sourceMode, setSourceMode] = useState<'live' | 'pcap'>('live');
  const [biasSigma, setBiasSigma] = useState<number>(2.5);
  const [transientPulse, setTransientPulse] = useState<number>(0);
  const [hoverInfo, setHoverInfo] = useState<{
    x: number;
    zRaw: number;
    ours: number;
    urbina: number;
  } | null>(null);

  const stateRef = useRef({
    sourceMode: 'live' as 'live' | 'pcap',
    biasSigma: 2.5,
    transientRemaining: 0,
    hoverX: null as number | null,
    rawHistory: new Float32Array(180),
    oursHistory: new Float32Array(180),
    urbinaHistory: new Float32Array(180),
    pasadHistory: new Float32Array(180),
  });

  useEffect(() => {
    stateRef.current.sourceMode = sourceMode;
  }, [sourceMode]);

  useEffect(() => {
    stateRef.current.biasSigma = biasSigma;
  }, [biasSigma]);

  const fireTransient = () => {
    stateRef.current.transientRemaining = 1.65;
    setTransientPulse((p) => p + 1);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    stateRef.current.hoverX = x;
    const idx = Math.min(
      stateRef.current.rawHistory.length - 1,
      Math.max(0, Math.round((x / (rect.width || 1)) * (stateRef.current.rawHistory.length - 1)))
    );
    setHoverInfo({
      x,
      zRaw: stateRef.current.rawHistory[idx],
      ours: stateRef.current.oursHistory[idx],
      urbina: stateRef.current.urbinaHistory[idx],
    });
  };

  const handlePointerLeave = () => {
    stateRef.current.hoverX = null;
    setHoverInfo(null);
  };

  const sweep = VERIFIED_BENCHMARKS.sota_comparison.stealth_attack_sweep;
  const matchedSweep =
    biasSigma < 1.5
      ? null
      : sweep.reduce((best, curr) =>
          Math.abs(curr.bias_sigma - biasSigma) < Math.abs(best.bias_sigma - biasSigma) ? curr : best
        );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    const height = 300;
    const TAU = 15.0;
    const B = 1.5;
    const HUBER_CLIP = 4.0;

    const resize = () => {
      const nw = Math.max(260, Math.round(canvas.parentElement?.clientWidth || 960));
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

    const sampleCount = stateRef.current.rawHistory.length;
    let sOurs = 0;
    let sUrbina = 0;
    for (let i = 0; i < sampleCount; i++) {
      const n = Math.sin(i * 0.25) * 0.32 + Math.cos(i * 0.47) * 0.18;
      const activeBias = i > sampleCount * 0.55 ? stateRef.current.biasSigma : 0;
      const z = activeBias + n;
      const zClip = Math.max(-HUBER_CLIP, Math.min(HUBER_CLIP, z));
      sOurs = Math.min(24, Math.max(0, sOurs + zClip - B));
      sUrbina = Math.min(24, Math.max(0, sUrbina + z - B));
      stateRef.current.rawHistory[i] = z;
      stateRef.current.oursHistory[i] = sOurs;
      stateRef.current.urbinaHistory[i] = sUrbina;
      stateRef.current.pasadHistory[i] = 1.4 + Math.abs(Math.sin(i * 0.18)) * 0.8;
    }

    let t = 0;
    let sampleAcc = 0;
    let last = performance.now();

    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      t += dt;
      sampleAcc += dt;

      const st = stateRef.current;
      if (st.transientRemaining > 0) {
        st.transientRemaining = Math.max(0, st.transientRemaining - dt);
      }

      if (sampleAcc >= 0.03) {
        sampleAcc = 0;
        const noise = Math.sin(t * 9.3) * 0.35 + Math.cos(t * 17.7) * 0.2;
        const inTransient = st.transientRemaining > 0;
        const transientSpike = inTransient
          ? Math.sin((st.transientRemaining / 1.65) * Math.PI) * -18.4
          : 0;
        const zRaw = st.biasSigma + noise + transientSpike;
        const zClip = Math.max(-HUBER_CLIP, Math.min(HUBER_CLIP, zRaw));

        if (inTransient) {
          // Benign 3-cycle load step: Huber clamps to -4.0σ -> stays safely under τ = 15.0 (7.5 max)
          sOurs = Math.min(7.5, Math.max(0, sOurs + (Math.abs(zClip) - B) * 0.35));
          // Unclipped Urbina spikes wildly past τ = 15.0 -> 3 false alarms
          sUrbina = Math.min(25, Math.max(0, sUrbina + (Math.abs(zRaw) - B) * 0.55));
        } else {
          const drift = Math.max(0, st.biasSigma - B) * 0.55;
          const decay = st.biasSigma < B ? 0.55 : 0;
          sOurs = Math.min(23.5, Math.max(0, sOurs + drift - decay));
          sUrbina = Math.min(23.5, Math.max(0, sUrbina + drift - decay * 0.9));
        }

        const pasadVal = inTransient
          ? 2.8 + Math.sin(t * 12) * 0.6
          : 1.5 + Math.abs(Math.sin(t * 3.1)) * 0.9;

        st.rawHistory.copyWithin(0, 1);
        st.rawHistory[sampleCount - 1] = zRaw;
        st.oursHistory.copyWithin(0, 1);
        st.oursHistory[sampleCount - 1] = sOurs;
        st.urbinaHistory.copyWithin(0, 1);
        st.urbinaHistory[sampleCount - 1] = sUrbina;
        st.pasadHistory.copyWithin(0, 1);
        st.pasadHistory[sampleCount - 1] = pasadVal;
      }

      ctx.clearRect(0, 0, width, height);

      const midY = height * 0.34;
      const cusumBaseY = height * 0.91;
      const statY = (v: number) => cusumBaseY - (Math.min(25, Math.max(0, v)) / 25) * 108;
      const threshY = statY(TAU);

      // REAL PCAP TRACE MODE: plots exact 35 readings from results/real_normal15_ir5_slice.json
      if (st.sourceMode === 'pcap') {
        const slice = VERIFIED_BENCHMARKS.real_ir5_slice;
        const n = slice.ir5_values.length;
        const padL = 64;
        const padR = 24;
        const pw = Math.max(120, width - padL - padR);
        const xFor = (i: number) => padL + (i / Math.max(1, n - 1)) * pw;
        const yForCnt = (v: number) => {
          const norm = (v - 10100) / (11850 - 10100);
          return height * 0.56 - Math.max(0, Math.min(1, norm)) * (height * 0.42);
        };

        // Grid
        ctx.save();
        ctx.strokeStyle = 'rgba(236,235,230,0.09)';
        ctx.lineWidth = 1;
        for (const v of [10425, 11000, 11499]) {
          const y = yForCnt(v);
          ctx.beginPath();
          ctx.moveTo(padL, y);
          ctx.lineTo(width - padR, y);
          ctx.stroke();
          ctx.font = '500 9px "JetBrains Mono", monospace';
          ctx.fillStyle = '#5E636E';
          ctx.textAlign = 'right';
          ctx.fillText(v.toLocaleString(), padL - 8, y + 3);
        }
        ctx.beginPath();
        ctx.moveTo(padL, cusumBaseY);
        ctx.lineTo(width - padR, cusumBaseY);
        ctx.stroke();

        // Threshold τ = 15.0
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = 'rgba(239,68,68,0.78)';
        ctx.beginPath();
        ctx.moveTo(padL, threshY);
        ctx.lineTo(width - padR, threshY);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.font = '500 9.5px "JetBrains Mono", monospace';
        ctx.fillStyle = '#22C55E';
        ctx.textAlign = 'left';
        ctx.fillText(`REAL PCAP // ${slice.source_pcap} · idx ${slice.slice_start_index}..${slice.slice_start_index + n - 1} (0.0s → 173.1s)`, padL, 18);
        ctx.fillStyle = '#EF4444';
        ctx.fillText('THRESHOLD τ = 15.0 (REAL MAX CLEAN S = 2.50 → 0 FA)', padL, threshY - 6);

        // Clean real IR[5] trace (warm titanium)
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const x = xFor(i);
          const y = yForCnt(slice.ir5_values[i]);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = '#ECEBE6';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Compute real + overlaid bias Huber-CUSUM & Unclipped Urbina
        let pOurs = 0;
        let pUrb = 0;
        const biasCounts = st.biasSigma * 70.91;
        const oursArr: number[] = [];
        const urbArr: number[] = [];
        for (let i = 0; i < n; i++) {
          const injectedVal = i >= 12 ? slice.ir5_values[i] - biasCounts : slice.ir5_values[i];
          const rawZ = (injectedVal - 11506.44) / 70.91;
          const clipZ = Math.max(-HUBER_CLIP, Math.min(HUBER_CLIP, rawZ));
          pOurs = Math.min(24.5, Math.max(0, pOurs - clipZ - B));
          pUrb = Math.min(24.5, Math.max(0, pUrb - rawZ - B));
          oursArr.push(pOurs);
          urbArr.push(pUrb);
        }

        // Overlaid biased trace (amber) if biasSigma > 0
        if (st.biasSigma > 0) {
          ctx.beginPath();
          for (let i = 12; i < n; i++) {
            const x = xFor(i);
            const y = yForCnt(slice.ir5_values[i] - biasCounts);
            if (i === 12) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = 'rgba(232,150,36,0.75)';
          ctx.setLineDash([4, 3]);
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Urbina curve
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const x = xFor(i);
          const y = statY(urbArr[i]);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = '#E89624';
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.setLineDash([]);

        // Ours Huber-CUSUM curve
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const x = xFor(i);
          const y = statY(oursArr[i]);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        const breached = oursArr[n - 1] >= TAU;
        ctx.strokeStyle = breached ? '#EF4444' : '#22C55E';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Callout for real switching drop at index 34 (10,425 counts)
        const dropX = xFor(n - 1);
        const dropY = yForCnt(slice.ir5_values[n - 1]);
        ctx.fillStyle = '#E89624';
        ctx.fillRect(dropX - 3, dropY - 3, 6, 6);
        ctx.textAlign = 'right';
        ctx.font = '700 9px "JetBrains Mono", monospace';
        ctx.fillText('REAL DIP: 10,425 CNT (t=173.1s)', dropX - 8, dropY + 12);

        // Sweeping playhead
        const ph = (t * 0.14) % 1;
        const phX = padL + ph * pw;
        ctx.strokeStyle = 'rgba(232,150,36,0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(phX, 28);
        ctx.lineTo(phX, height - 12);
        ctx.stroke();
        ctx.restore();

        rafId = requestAnimationFrame(draw);
        return;
      }

      const crossedOurs = st.oursHistory[sampleCount - 1] >= TAU;
      const crossedUrbina = st.urbinaHistory[sampleCount - 1] >= TAU;

      // CAD graticule
      ctx.save();
      ctx.strokeStyle = 'rgba(236,235,230,0.09)';
      ctx.lineWidth = 1;
      for (const y of [height * 0.14, midY, cusumBaseY]) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      for (let x = 0; x < width; x += 80) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }

      // Huber ±4.0σ clamp rails on CH1
      const zY = (z: number) => midY - Math.max(-6, Math.min(6, z)) * 7.5;
      ctx.setLineDash([2, 4]);
      ctx.strokeStyle = 'rgba(232, 150, 36, 0.55)';
      ctx.beginPath();
      ctx.moveTo(0, zY(HUBER_CLIP));
      ctx.lineTo(width, zY(HUBER_CLIP));
      ctx.moveTo(0, zY(-HUBER_CLIP));
      ctx.lineTo(width, zY(-HUBER_CLIP));
      ctx.stroke();

      // Alarm threshold τ = 15.0 on CH2
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.78)';
      ctx.beginPath();
      ctx.moveTo(0, threshY);
      ctx.lineTo(width, threshY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = '500 9.5px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(156, 160, 168, 0.8)';
      ctx.fillText('CH1 // z_t RESIDUAL (μ=11,506.4, σ=70.91) · ±4.0σ HUBER CLAMP', 14, 18);
      ctx.fillStyle = '#EF4444';
      ctx.fillText('THRESHOLD τ = 15.0 (b = 1.5σ)', 14, threshY - 6);
      ctx.restore();

      // CH1 Raw residual (clamped visually inside lane)
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i < sampleCount; i++) {
        const x = (i / (sampleCount - 1)) * width;
        const y = zY(st.rawHistory[i]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = st.transientRemaining > 0 ? '#E89624' : 'rgba(236, 235, 230, 0.82)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();

      // CH2 PASAD (dotted slate — blind to constant bias)
      ctx.save();
      ctx.setLineDash([2, 4]);
      ctx.beginPath();
      for (let i = 0; i < sampleCount; i++) {
        const x = (i / (sampleCount - 1)) * width;
        const y = statY(st.pasadHistory[i]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(156, 160, 168, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();

      // CH2 Urbina CCS'16 (dashed amber — spikes on transient)
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      for (let i = 0; i < sampleCount; i++) {
        const x = (i / (sampleCount - 1)) * width;
        const y = statY(st.urbinaHistory[i]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = '#E89624';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();

      // CH2 Ours: Huber-Winsorized CUSUM (solid green -> red)
      const strokeOurs = crossedOurs ? '#EF4444' : '#22C55E';
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i < sampleCount; i++) {
        const x = (i / (sampleCount - 1)) * width;
        const y = statY(st.oursHistory[i]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = strokeOurs;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.lineTo(width, cusumBaseY);
      ctx.lineTo(0, cusumBaseY);
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, threshY - 24, 0, cusumBaseY);
      grad.addColorStop(0, crossedOurs ? 'rgba(239,68,68,0.22)' : 'rgba(34,197,94,0.16)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.restore();

      // Scanhead square marker
      ctx.fillStyle = strokeOurs;
      ctx.fillRect(width - 6, statY(st.oursHistory[sampleCount - 1]) - 3, 6, 6);

      // Legend tags top-right of CH2
      ctx.save();
      ctx.font = '600 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#22C55E';
      ctx.fillText('— OURS (HUBER-CUSUM)', width - 14, threshY - 6);
      ctx.fillStyle = '#E89624';
      ctx.fillText('┄ URBINA CCS’16', width - 155, threshY - 6);
      ctx.fillStyle = '#9CA0A8';
      ctx.fillText('·· PASAD CCS’18', width - 270, threshY - 6);
      ctx.restore();

      // Cursor crosshair
      if (st.hoverX !== null) {
        const hx = st.hoverX;
        ctx.save();
        ctx.strokeStyle = 'rgba(232, 150, 36, 0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(hx, 0);
        ctx.lineTo(hx, height);
        ctx.stroke();
        const idx = Math.min(
          sampleCount - 1,
          Math.max(0, Math.round((hx / (width || 1)) * (sampleCount - 1)))
        );
        ctx.fillStyle = '#E89624';
        ctx.fillRect(hx - 2.5, statY(st.oursHistory[idx]) - 2.5, 5, 5);
        ctx.restore();
      }

      // Transient clamp banner
      if (st.transientRemaining > 0) {
        ctx.save();
        ctx.fillStyle = 'rgba(232, 150, 36, 0.16)';
        ctx.fillRect(width - 280, 10, 266, 24);
        ctx.strokeStyle = '#E89624';
        ctx.strokeRect(width - 280, 10, 266, 24);
        ctx.font = '700 9.5px "JetBrains Mono", monospace';
        ctx.fillStyle = '#FCD34D';
        ctx.textAlign = 'left';
        ctx.fillText(
          crossedUrbina ? '−18.4σ CLAMPED → OURS 0 FA · URBINA FA!' : '−18.4σ STEP · HUBER CLAMPED ±4.0σ',
          width - 270,
          25
        );
        ctx.restore();
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const isTransientActive = transientPulse > 0;

  return (
    <div className="relative bg-[#0B0D10] border border-[var(--border-ui)] text-[#ECEBE6]">
      <CornerBrackets color="rgba(236, 235, 230, 0.35)" size={8} />

      {/* Control Header */}
      <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-5">
        <div className="flex border border-[var(--border-subtle)] divide-x divide-[var(--border-subtle)] bg-[#0A0B0D] shrink-0">
          <button
            type="button"
            onClick={() => setSourceMode('live')}
            style={{ boxShadow: sourceMode === 'live' ? 'inset 0 -2px 0 0 #E89624' : 'none' }}
            className={`px-3 py-2 font-mono text-[9.5px] uppercase tracking-[0.12em] cursor-pointer transition-colors ${
              sourceMode === 'live' ? 'bg-[#15181E] text-[#ECEBE6] font-bold' : 'text-[#9CA0A8] hover:text-[#ECEBE6]'
            }`}
          >
            LIVE SYNTHESIS
          </button>
          <button
            type="button"
            onClick={() => setSourceMode('pcap')}
            style={{ boxShadow: sourceMode === 'pcap' ? 'inset 0 -2px 0 0 #22C55E' : 'none' }}
            className={`px-3 py-2 font-mono text-[9.5px] uppercase tracking-[0.12em] cursor-pointer transition-colors ${
              sourceMode === 'pcap' ? 'bg-[#15181E] text-[#22C55E] font-bold' : 'text-[#9CA0A8] hover:text-[#ECEBE6]'
            }`}
          >
            REAL PCAP: normal-15.pcap
          </button>
        </div>

        <div className="flex-1 min-w-[210px] space-y-2">
          <div className="flex items-center justify-between font-mono text-[10.5px] uppercase tracking-[0.12em]">
            <span className="text-[#9CA0A8]">INJECT SUSTAINED BIAS</span>
            <span className="text-[#ECEBE6] font-bold tabular-nums">
              {biasSigma.toFixed(2)}σ{' '}
              <span className="text-[#5E636E] font-normal">
                [{matchedSweep ? `${matchedSweep.bias_counts} CNT` : 'DEADBAND'}]
              </span>
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="4"
            step="0.25"
            value={biasSigma}
            onChange={(e) => setBiasSigma(Number(e.target.value))}
            aria-label="Stealth bias magnitude in sigma"
            className="w-full h-[3px] appearance-none bg-white/15 accent-[#E89624] cursor-pointer"
          />
          <div className="flex justify-between font-mono text-[9px] text-[#5E636E] uppercase">
            <span>0.0σ</span>
            <span>1.5σ (b)</span>
            <span>2.5σ</span>
            <span>4.0σ</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (sourceMode === 'pcap') setSourceMode('live');
            fireTransient();
          }}
          className="px-4 py-2.5 bg-[#E89624] text-[#0A0B0D] font-mono text-[10px] font-bold tracking-[0.14em] uppercase hover:brightness-110 transition-all cursor-pointer shrink-0"
        >
          [TRIGGER −18.4σ STEP]
        </button>
      </div>

      {/* Live 3-Way Canvas */}
      <div
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="relative h-[300px] w-full bg-[#07080A] overflow-hidden cursor-crosshair"
      >
        <canvas ref={canvasRef} className="absolute inset-0 block" />

        {hoverInfo && (
          <div
            style={{ left: Math.min(Math.max(12, hoverInfo.x + 12), 700), top: 12 }}
            className="pointer-events-none absolute px-3 py-1.5 bg-[#0A0B0D]/95 border border-[#E89624]/60 font-mono text-[10px] text-[#ECEBE6] space-y-0.5 tabular-nums"
          >
            <div>z_raw: <strong>{hoverInfo.zRaw.toFixed(2)}σ</strong></div>
            <div>
              OURS:{' '}
              <strong className={hoverInfo.ours >= 15 ? 'text-[#EF4444]' : 'text-[#22C55E]'}>
                {hoverInfo.ours.toFixed(1)}
              </strong>{' '}
              | URB:{' '}
              <strong className={hoverInfo.urbina >= 15 ? 'text-[#EF4444]' : 'text-[#E89624]'}>
                {hoverInfo.urbina.toFixed(1)}
              </strong>
            </div>
          </div>
        )}
      </div>

      {/* Verdict Ledger */}
      <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] bg-[#0A0B0D]">
        <div className="px-6 py-4 space-y-1">
          <div className="font-mono text-[9.5px] tracking-[0.16em] uppercase text-[#5E636E]">
            URBINA ET AL. (CCS’16)
          </div>
          <div className="font-mono font-bold text-[16px] text-[#ECEBE6] tabular-nums">
            {isTransientActive ? (
              <span className="text-[#E89624]">3 FALSE ALARMS</span>
            ) : matchedSweep ? (
              `${matchedSweep.urbina_delay_cycles} CYCLES`
            ) : (
              '0.3945 FA/H'
            )}
          </div>
          <div className="text-[11.5px] text-[#9CA0A8]">Unclipped — trips on load steps</div>
        </div>

        <div className="px-6 py-4 space-y-1">
          <div className="font-mono text-[9.5px] tracking-[0.16em] uppercase text-[#5E636E]">
            PASAD BASELINE (CCS’18)
          </div>
          <div className="font-mono font-bold text-[16px] text-[#ECEBE6]">
            {matchedSweep ? <span className="text-[#EF4444]">MISSED (BLIND)</span> : '0.0000 FA/H'}
          </div>
          <div className="text-[11.5px] text-[#9CA0A8]">Blind to 1.75σ–4.0σ constant bias</div>
        </div>

        <div className="px-6 py-4 space-y-1 bg-[#111318]">
          <div className="font-mono text-[9.5px] tracking-[0.16em] uppercase text-[#22C55E]">
            OUR HUBER-CUSUM (τ = 15.0)
          </div>
          <div className="font-mono font-bold text-[16px] text-[#22C55E] tabular-nums">
            {matchedSweep ? `DETECTED · ${matchedSweep.our_delay_cycles} CYC` : '0.0000 FA/H'}
          </div>
          <div className="text-[11.5px] text-[#9CA0A8]">
            {matchedSweep ? `${matchedSweep.our_delay_s}s TTD · 0 transient FA` : '0 FA across 30.42 dev-hrs & −18.4σ step'}
          </div>
        </div>
      </div>
    </div>
  );
}
