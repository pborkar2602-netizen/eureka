import { useEffect, useRef, useState } from 'react';
import { CornerBrackets } from '@/components/common/TacticalGrid';

/**
 * Side-by-side 5-second gut-punch visualization:
 *   LEFT:  Legacy IT Firewall / IPS (FULL_HOST_QUARANTINE) -> Self-DoS Blackout
 *   RIGHT: MODBUS // IDS (0.8 µs Surgical Write Gate + Safety Interlock) -> 100% Visibility
 */
export function SurgicalContainmentDuel() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'nominal' | 'attack' | 'contained'>('contained');
  const attackTimeRef = useRef(1.2); // Start mid-demo so frame 0 immediately tells the story

  const triggerAttack = () => {
    attackTimeRef.current = 0;
    setPhase('attack');
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    const height = 250;

    const resize = () => {
      const nw = Math.max(300, Math.round(canvas.parentElement?.clientWidth || 960));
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
    let lastPhase: 'nominal' | 'attack' | 'contained' = 'contained';

    const drawLaneHeader = (x: number, w: number, title: string, tag: string, color: string) => {
      ctx.fillStyle = '#5E636E';
      ctx.font = '600 9.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(title, x + 16, 22);
      ctx.fillStyle = color;
      ctx.textAlign = 'right';
      ctx.fillText(tag, x + w - 16, 22);
    };

    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      t += dt;
      attackTimeRef.current = (attackTimeRef.current + dt) % 7.5;
      const at = attackTimeRef.current;

      const isAttacking = at >= 0.4 && at < 6.4;
      const isTripped = at >= 1.0 && at < 6.6;
      const nextPhase: 'nominal' | 'attack' | 'contained' = !isAttacking
        ? 'nominal'
        : isTripped
          ? 'contained'
          : 'attack';
      if (nextPhase !== lastPhase) {
        lastPhase = nextPhase;
        setPhase(nextPhase);
      }

      ctx.clearRect(0, 0, width, height);

      const half = Math.floor(width / 2);

      // Subtle drafting grid
      ctx.strokeStyle = 'rgba(236,235,230,0.06)';
      ctx.lineWidth = 1;
      for (let x = 0; x < width; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 34; y < height; y += 36) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Vertical center divider
      ctx.strokeStyle = 'rgba(236,235,230,0.22)';
      ctx.beginPath();
      ctx.moveTo(half, 0);
      ctx.lineTo(half, height);
      ctx.stroke();

      // ================================================================
      // LEFT LANE: LEGACY IT FIREWALL / IPS (FULL_HOST_QUARANTINE)
      // ================================================================
      drawLaneHeader(
        0,
        half,
        'LEGACY IT IPS // FULL_HOST_QUARANTINE',
        isTripped ? 'SELF-DoS BLACKOUT' : 'MONITORING',
        isTripped ? '#EF4444' : '#9CA0A8'
      );

      const leftGateX = half * 0.46;
      const midY = 126;

      // IPS Drop Wall
      ctx.fillStyle = isTripped ? 'rgba(239,68,68,0.18)' : 'rgba(156,160,168,0.08)';
      ctx.fillRect(leftGateX - 18, 44, 36, 130);
      ctx.strokeStyle = isTripped ? '#EF4444' : 'rgba(156,160,168,0.35)';
      ctx.lineWidth = isTripped ? 2 : 1;
      ctx.strokeRect(leftGateX - 18, 44, 36, 130);
      ctx.font = '700 8.5px "JetBrains Mono", monospace';
      ctx.fillStyle = isTripped ? '#EF4444' : '#9CA0A8';
      ctx.textAlign = 'center';
      ctx.fillText(isTripped ? 'DROP' : 'IPS', leftGateX, midY - 12);
      ctx.fillText(isTripped ? 'ALL IP' : 'PASS', leftGateX, midY);

      // Left Read Waveform (Severed / Flatline during quarantine!)
      ctx.save();
      ctx.beginPath();
      for (let x = 16; x < half - 18; x += 3) {
        const blockedRegion = isTripped && x > leftGateX + 18;
        const y = blockedRegion
          ? midY + 46 + (Math.random() - 0.5) * 0.8
          : midY - 14 + Math.sin(x * 0.055 - t * 5.2) * 14 + Math.cos(x * 0.11 - t * 3.1) * 5;
        if (x === 16) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = isTripped ? '#EF4444' : '#22C55E';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      // Left Rogue Write Bursts hitting the wall
      if (isAttacking) {
        for (let k = 0; k < 3; k++) {
          const p = (t * 0.8 + k * 0.33) % 1;
          const px = 20 + Math.min(p, 0.9) * (leftGateX - 42);
          ctx.fillStyle = '#EF4444';
          ctx.fillRect(px - 5, midY + 26, 10, 6);
        }
      }

      // Left Status Banner
      if (isTripped) {
        const blink = Math.sin(t * 9) > -0.2;
        ctx.fillStyle = 'rgba(239,68,68,0.16)';
        ctx.fillRect(leftGateX + 26, 54, Math.max(100, half - leftGateX - 42), 54);
        ctx.strokeStyle = blink ? '#EF4444' : 'rgba(239,68,68,0.45)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(leftGateX + 26, 54, Math.max(100, half - leftGateX - 42), 54);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#FCA5A5';
        ctx.font = '700 9.5px "JetBrains Mono", monospace';
        ctx.fillText('OPERATOR BLIND', leftGateX + 36, 74);
        ctx.fillStyle = '#EF4444';
        ctx.font = '600 9px "JetBrains Mono", monospace';
        ctx.fillText('0.0% HMI VISIBILITY', leftGateX + 36, 92);
      }

      // Left Bottom Readout
      ctx.textAlign = 'left';
      ctx.font = '600 9px "JetBrains Mono", monospace';
      ctx.fillStyle = isTripped ? '#EF4444' : '#9CA0A8';
      ctx.fillText(
        isTripped ? 'SCADA POLLING: SEVERED (TIMEOUT)' : 'SCADA POLLING: ONLINE',
        16,
        height - 20
      );

      // ================================================================
      // RIGHT LANE: MODBUS // IDS (0.8 µs SURGICAL WRITE GATE)
      // ================================================================
      drawLaneHeader(
        half,
        width - half,
        'MODBUS // IDS · 0.8 µs SURGICAL GATE',
        isTripped ? '100.0% VISIBILITY' : 'INLINE ACTIVE',
        '#22C55E'
      );

      const rightGateX = half + (width - half) * 0.46;

      // Surgical Gate Split Column
      ctx.fillStyle = 'rgba(232,150,36,0.12)';
      ctx.fillRect(rightGateX - 20, 44, 40, 130);
      ctx.strokeStyle = '#E89624';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(rightGateX - 20, 44, 40, 130);
      ctx.font = '700 8.5px "JetBrains Mono", monospace';
      ctx.fillStyle = '#E89624';
      ctx.textAlign = 'center';
      ctx.fillText('GATE', rightGateX, midY - 12);
      ctx.fillText('0.8µs', rightGateX, midY);

      // Right SCADA Read Stream — NEVER DROPS (100.0% LIVE!)
      ctx.save();
      ctx.beginPath();
      for (let x = half + 16; x < width - 16; x += 3) {
        const y = midY - 40 + Math.sin((x - half) * 0.055 - t * 5.2) * 14 + Math.cos((x - half) * 0.11 - t * 3.1) * 5;
        if (x === half + 16) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = '#22C55E';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();

      // Right Green Read Tokens passing smoothly through
      for (let k = 0; k < 3; k++) {
        const p = (t * 0.55 + k * 0.33) % 1;
        const rx = half + 18 + p * (width - half - 44);
        ctx.fillStyle = '#22C55E';
        ctx.fillRect(rx - 5, midY - 43, 10, 6);
      }

      // Right Rogue Write Tokens Shattering & Returning 0x86 0x01 EXC ACK
      if (isAttacking) {
        for (let k = 0; k < 3; k++) {
          const p = (t * 0.8 + k * 0.33) % 1;
          const hitX = rightGateX - 24;
          const wx = half + 20 + Math.min(p, 0.72) / 0.72 * (hitX - (half + 20));
          const shattered = p >= 0.72;
          const wy = shattered ? midY + 34 + (p - 0.72) * 95 : midY + 34;
          ctx.fillStyle = shattered ? '#E89624' : '#EF4444';
          ctx.fillRect(wx - 5, wy, shattered ? 6 : 10, shattered ? 6 : 6);
        }

        // Amber ACK tag
        ctx.textAlign = 'left';
        ctx.fillStyle = '#FCD34D';
        ctx.font = '700 8.5px "JetBrains Mono", monospace';
        ctx.fillText('← 0x86 0x01 EXC ACK', half + 22, midY + 58);

        // Green Safety Interlock badge on right side
        ctx.fillStyle = 'rgba(34,197,94,0.12)';
        ctx.fillRect(rightGateX + 28, 128, Math.max(100, width - rightGateX - 44), 46);
        ctx.strokeStyle = 'rgba(34,197,94,0.55)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(rightGateX + 28, 128, Math.max(100, width - rightGateX - 44), 46);
        ctx.fillStyle = '#86EFAC';
        ctx.font = '700 9px "JetBrains Mono", monospace';
        ctx.fillText('500/500 WRITES DROPPED', rightGateX + 36, 147);
        ctx.fillStyle = '#22C55E';
        ctx.font = '600 8.5px "JetBrains Mono", monospace';
        ctx.fillText('24,958/24,958 READS LIVE', rightGateX + 36, 163);
      }

      // Right Bottom Readout
      ctx.textAlign = 'left';
      ctx.font = '600 9px "JetBrains Mono", monospace';
      ctx.fillStyle = '#22C55E';
      ctx.fillText('SAFETY INTERLOCK: 3/3 PLC BLACKOUTS REFUSED', half + 16, height - 20);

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

      <div className="px-6 py-3.5 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#E89624] font-bold">
            OT CONTAINMENT DUEL // WHY FIREWALLS CAUSE GRID BLACKOUTS
          </div>
          <div className="font-mono text-[11px] text-[#9CA0A8]">
            Same compromised-HMI FC 06 write burst — Legacy IP quarantine vs. our inline surgical write gate.
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#5E636E]">
            STATE: <strong className={phase === 'contained' ? 'text-[#22C55E]' : phase === 'attack' ? 'text-[#EF4444]' : 'text-[#ECEBE6]'}>{phase}</strong>
          </span>
          <button
            type="button"
            onClick={triggerAttack}
            className="px-3.5 py-2 bg-[#EF4444] text-white font-mono text-[10px] font-bold uppercase tracking-[0.12em] hover:brightness-110 cursor-pointer transition-all"
          >
            [FIRE FC06 ATTACK]
          </button>
        </div>
      </div>

      <div className="relative h-[250px] w-full bg-[#07080A] overflow-hidden">
        <canvas ref={canvasRef} className="absolute inset-0 block" />
      </div>
      <div className="px-6 py-2.5 border-t border-[var(--border-subtle)] bg-[#0A0B0D] flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-[#9CA0A8]">
        <span>
          IN-MEMORY POLICY LOOKUP: <strong className="text-[#ECEBE6]">0.8 µs p50</strong> (1.9 µs p99)
        </span>
        <span>
          FULL L7 OS TCP SOCKET PROXY RTT: <strong className="text-[#22C55E]">171.2 µs EXC / 344.4 µs READ</strong> (&lt;0.4% of 100 ms PLC cycle)
        </span>
      </div>
    </div>
  );
}
