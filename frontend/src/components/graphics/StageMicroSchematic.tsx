import { useEffect, useRef } from 'react';

export interface StageMicroSchematicProps {
  stageId: string;
}

export function StageMicroSchematic({ stageId }: StageMicroSchematicProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef(stageId);

  useEffect(() => {
    stageRef.current = stageId;
  }, [stageId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    const height = 190;

    const resize = () => {
      const nw = Math.max(260, Math.round(canvas.parentElement?.clientWidth || 640));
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

    const drawGrid = () => {
      ctx.strokeStyle = 'rgba(236,235,230,0.06)';
      ctx.lineWidth = 1;
      for (let x = 0; x < width; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += 38) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
    };

    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      t += dt;
      ctx.clearRect(0, 0, width, height);
      drawGrid();

      const id = stageRef.current;
      const cy = height / 2;

      ctx.font = '600 9px "JetBrains Mono", monospace';
      ctx.fillStyle = '#5E636E';
      ctx.textAlign = 'left';

      if (id === 'tcp-reassembler') {
        ctx.fillText('LIVE SCHEMATIC // 260B BOUNDED OOO STREAM ASSEMBLER', 14, 18);
        const bufX = width * 0.5 - 120;
        const bufW = 240;
        ctx.strokeStyle = '#E89624';
        ctx.strokeRect(bufX, cy - 26, bufW, 52);
        ctx.fillStyle = 'rgba(232,150,36,0.08)';
        ctx.fillRect(bufX, cy - 26, bufW, 52);

        const segs = [
          { label: 'SEQ+0', off: 0, w: 68, col: '#22C55E', delay: 0 },
          { label: 'SEQ+6 (OOO)', off: 132, w: 74, col: '#E89624', delay: 0.4 },
          { label: 'OVERLAP', off: 64, w: 72, col: '#EF4444', delay: 0.8 },
        ];
        segs.forEach((s, i) => {
          const p = (t * 0.45 + s.delay) % 1;
          const ease = p < 0.7 ? p / 0.7 : 1;
          const sx = 24 + (bufX + 10 + s.off - 24) * ease;
          const sy = cy - 58 + i * 32 + (cy - 14 - (cy - 58 + i * 32)) * ease;
          ctx.fillStyle = `${s.col}28`;
          ctx.fillRect(sx, sy, s.w, 24);
          ctx.strokeStyle = s.col;
          ctx.strokeRect(sx, sy, s.w, 24);
          ctx.fillStyle = s.col;
          ctx.fillText(s.label, sx + 6, sy + 15);
        });
        ctx.fillStyle = '#ECEBE6';
        ctx.fillText('MBAP OK · 50/50 TSHARK', bufX + 48, cy + 44);
      } else if (id === 'rules-engine') {
        ctx.fillText('LIVE SCHEMATIC // DETERMINISTIC RULE GATES R1–R9 (208.3k p/s)', 14, 18);
        const startX = 28;
        const gateSpan = width - 56;
        for (let r = 0; r < 9; r++) {
          const gx = startX + (r / 8) * gateSpan;
          const active = Math.floor(t * 6) % 9 === r;
          ctx.strokeStyle = active ? '#E89624' : 'rgba(236,235,230,0.28)';
          ctx.lineWidth = active ? 2 : 1;
          ctx.beginPath();
          ctx.moveTo(gx, 46);
          ctx.lineTo(gx, 134);
          ctx.stroke();
          ctx.fillStyle = active ? '#E89624' : '#9CA0A8';
          ctx.textAlign = 'center';
          ctx.fillText(`R${r + 1}`, gx, 152);
        }
        for (let k = 0; k < 5; k++) {
          const p = (t * 0.55 + k * 0.2) % 1;
          const hostile = k === 2;
          const px = startX + p * gateSpan;
          const deflected = hostile && p > 0.35;
          const py = deflected ? cy - (p - 0.35) * 90 : cy - 12 + (k % 3) * 12;
          ctx.fillStyle = hostile ? '#EF4444' : '#22C55E';
          ctx.fillRect(px - 5, py - 3, 10, 6);
        }
        ctx.textAlign = 'left';
        ctx.fillStyle = '#EF4444';
        ctx.fillText('R9: MBAP LEN!=6 -> DROP', 14, 174);
      } else if (id === 'fsm-engine') {
        ctx.fillText('LIVE SCHEMATIC // STALL-AWARE FSM & TID REPLAY RING (88 STALLS)', 14, 18);
        const states = [
          { lbl: 'IDLE', x: width * 0.16, col: '#9CA0A8' },
          { lbl: 'REQ', x: width * 0.38, col: '#E89624' },
          { lbl: 'STALL', x: width * 0.62, col: '#E89624' },
          { lbl: 'RESP', x: width * 0.84, col: '#22C55E' },
        ];
        ctx.strokeStyle = 'rgba(236,235,230,0.22)';
        ctx.beginPath();
        ctx.moveTo(states[0].x, cy);
        ctx.lineTo(states[3].x, cy);
        ctx.stroke();

        const currIdx = Math.floor(t * 2) % 4;
        states.forEach((s, i) => {
          const on = i === currIdx;
          ctx.fillStyle = on ? `${s.col}30` : '#0F1115';
          ctx.fillRect(s.x - 32, cy - 18, 64, 36);
          ctx.strokeStyle = on ? s.col : 'rgba(236,235,230,0.25)';
          ctx.lineWidth = on ? 2 : 1;
          ctx.strokeRect(s.x - 32, cy - 18, 64, 36);
          ctx.fillStyle = on ? '#ECEBE6' : '#9CA0A8';
          ctx.textAlign = 'center';
          ctx.fillText(s.lbl, s.x, cy + 4);
        });
        ctx.textAlign = 'left';
        ctx.fillStyle = '#EF4444';
        ctx.fillText('TID 0x1092 DUP (¬RETRANS) -> REPLAY ALERT', 14, 168);
      } else if (id === 'transport-telemetry') {
        ctx.fillText('LIVE SCHEMATIC // L3/L4 FLOOD WAVE & +500ms RTT IQR MONITOR', 14, 18);
        ctx.beginPath();
        for (let x = 16; x < width - 16; x += 4) {
          const nx = x / width;
          const burst = Math.exp(-Math.pow((nx - ((t * 0.35) % 1)) * 10, 2)) * 42;
          const y = cy + 16 - Math.sin(x * 0.08 + t * 5) * 10 - burst;
          if (x === 16) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = '#E89624';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = '#EF4444';
        ctx.beginPath();
        ctx.moveTo(16, cy - 18);
        ctx.lineTo(width - 16, cy - 18);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#EF4444';
        ctx.fillText('+500 ms RTT / SYN FLOOD THRESHOLD', 16, cy - 24);
        ctx.fillStyle = '#22C55E';
        ctx.fillText('66/66 (100%) HELD-OUT DDoS RECALL', 16, 170);
      } else if (id === 'physical-invariants') {
        ctx.fillText('LIVE SCHEMATIC // DI[5] ⇔ IR[5] PHASE LOCK & HUBER-CUSUM (τ=15.0)', 14, 18);
        ctx.fillStyle = 'rgba(34,197,94,0.14)';
        ctx.fillRect(20, cy - 26, width * 0.56, 52);
        ctx.strokeStyle = '#22C55E';
        ctx.strokeRect(20, cy - 26, width * 0.56, 52);
        ctx.fillStyle = '#22C55E';
        ctx.fillText('SAFE BAND [9,948 .. 12,085]', 28, cy - 32);

        const dotY = cy + Math.sin(t * 2.2) * 16;
        ctx.fillStyle = '#ECEBE6';
        ctx.fillRect(width * 0.3 + Math.cos(t * 1.4) * 55, dotY - 3, 6, 6);

        // Mini CUSUM ramp on right
        const rx = width * 0.64;
        const rw = width * 0.32;
        ctx.strokeStyle = 'rgba(239,68,68,0.6)';
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(rx, cy - 20);
        ctx.lineTo(rx + rw, cy - 20);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = '#E89624';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i <= 20; i++) {
          const px = rx + (i / 20) * rw;
          const v = Math.min(1, ((i / 20) * ((t * 0.4) % 1 + 0.5)));
          const py = cy + 28 - v * 62;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.fillStyle = '#EF4444';
        ctx.fillText('τ = 15.0', rx, cy - 26);
        ctx.fillStyle = '#E89624';
        ctx.fillText('|z| ≤ 4.0σ CLIP', rx, 170);
      } else {
        // surgical-containment
        ctx.fillText('LIVE SCHEMATIC // 0.8 µs INLINE SURGICAL WRITE GATE', 14, 18);
        const gx = width * 0.5;
        ctx.fillStyle = 'rgba(232,150,36,0.12)';
        ctx.fillRect(gx - 28, 36, 56, 118);
        ctx.strokeStyle = '#E89624';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(gx - 28, 36, 56, 118);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#E89624';
        ctx.fillText('GATE', gx, cy + 4);

        for (let k = 0; k < 4; k++) {
          const p = (t * 0.5 + k * 0.25) % 1;
          const xRead = 20 + p * (width - 40);
          ctx.fillStyle = '#22C55E';
          ctx.fillRect(xRead - 6, 56, 12, 8);

          const xWrite = 20 + Math.min(p, 0.46) * (width - 40);
          const deflect = p > 0.46 ? (p - 0.46) * 90 : 0;
          ctx.fillStyle = '#EF4444';
          ctx.fillRect(xWrite - 6, 122 + deflect * 0.45, 12, 8);
        }
        ctx.textAlign = 'left';
        ctx.fillStyle = '#22C55E';
        ctx.fillText('FC 1–4 READS → 100% PASS', 18, 46);
        ctx.fillStyle = '#EF4444';
        ctx.fillText('FC 5/6 WRITES → 0x86 0x01 EXC', 18, 170);
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <div className="relative h-[190px] w-full bg-[#07080A] border border-[var(--border-subtle)] overflow-hidden">
      <canvas ref={canvasRef} className="absolute inset-0 block" />
    </div>
  );
}
