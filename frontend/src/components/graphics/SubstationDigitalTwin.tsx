import { useEffect, useRef, useState, useCallback, type PointerEvent } from 'react';
import type { ScenarioId } from '@/types/hackathon';

type NodeId = 'scada' | 'attacker' | 'gateway' | 'ied-bus' | 'ied-gen' | 'ied-feeder';

interface NodeMeta {
  id: NodeId;
  label: string;
  role: string;
  ip: string;
  protectedAsset?: boolean;
  registers: { label: string; value: string }[];
}

interface WirePacket {
  id: number;
  kind: 'read' | 'write' | 'mimicry' | 'drift';
  targetIed: 0 | 1 | 2;
  progress: number; // 0..1 across full path (0..0.34 Z1->GW, 0.34..0.64 inside P1..P6, 0.64..1 GW->IED)
  speed: number;
  label: string;
  deflected: boolean;
  deflectT: number;
  deflectX: number;
  deflectY: number;
  deflectVx: number;
  deflectVy: number;
  alpha: number;
  lastBlade: number;
}

interface ImpactEffect {
  x: number;
  y: number;
  radius: number;
  alpha: number;
  color: string;
  label?: string;
}

interface WireTapEntry {
  id: number;
  src: string;
  dst: string;
  detail: string;
  verdict: 'PASS' | 'DROP' | 'BREACH';
}

export interface SubstationDigitalTwinProps {
  compact?: boolean;
  activeScenario?: ScenarioId | null;
  writeBlockEnabled?: boolean;
  onToggleWriteBlock?: () => void;
  onInjectAttack?: (scenario?: ScenarioId) => void;
  externalStats?: {
    passedPackets?: number;
    droppedWrites?: number;
    alertsCaught?: number;
  };
}

const NODE_META: Record<NodeId, NodeMeta> = {
  scada: {
    id: 'scada',
    label: 'SCADA Master / HMI',
    role: 'Authorized L2 Polling Controller',
    ip: '185.175.0.2',
    protectedAsset: true,
    registers: [
      { label: 'ROLE', value: 'PRIMARY MASTER' },
      { label: 'POLL', value: '2.0 Hz (FC 2/3/4)' },
      { label: 'INTERLOCK', value: 'PROTECTED' },
    ],
  },
  attacker: {
    id: 'attacker',
    label: 'Rogue Pivot Host',
    role: 'Unauthorized Lateral Source',
    ip: '185.175.0.99',
    protectedAsset: false,
    registers: [
      { label: 'ALLOWLIST', value: 'NOT LISTED' },
      { label: 'VECTOR', value: 'FC 05/06 · IR[5] SPOOF' },
    ],
  },
  gateway: {
    id: 'gateway',
    label: 'Inline 6-Stage IDS Tap',
    role: 'Deterministic Inspection & Surgical Write Gate',
    ip: 'tap://port-502',
    registers: [
      { label: 'P50', value: '62.7 µs' },
      { label: 'RATE', value: '11,302 p/s' },
      { label: 'HEAP', value: '0.99 MB' },
    ],
  },
  'ied-bus': {
    id: 'ied-bus',
    label: 'Bus / Transformer IED',
    role: 'Primary 138kV/13.8kV Protection Relay',
    ip: '185.175.0.5',
    protectedAsset: true,
    registers: [
      { label: 'DI[5]', value: 'FALSE (CLOSED)' },
      { label: 'IR[5]', value: '11,120 CNT' },
      { label: 'LAW', value: 'DI[5] ⇔ IR[5]' },
    ],
  },
  'ied-gen': {
    id: 'ied-gen',
    label: 'Generation Protection',
    role: 'Breaker & Sync Relay (CB-52B)',
    ip: '185.175.0.8',
    protectedAsset: true,
    registers: [
      { label: 'DI[8]', value: 'TRUE (OPEN)' },
      { label: 'IR[8]', value: '0 CNT' },
    ],
  },
  'ied-feeder': {
    id: 'ied-feeder',
    label: 'Feeder Switchgear RTU',
    role: 'Distribution Bay Controller (CB-52C)',
    ip: '185.175.0.4',
    protectedAsset: true,
    registers: [
      { label: 'HR[8]', value: '12 SETPT' },
      { label: 'IR[8]', value: '10,840 CNT' },
    ],
  },
};

const BLADE_CODES = ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'];
const BLADE_NAMES = ['TCP', 'MBAP', 'RULE', 'FSM', 'PHYS', 'GATE'];

function evalPolyline(pts: Array<{ x: number; y: number }>, u: number): { x: number; y: number } {
  if (pts.length === 0) return { x: 0, y: 0 };
  if (pts.length === 1 || u <= 0) return pts[0];
  if (u >= 1) return pts[pts.length - 1];
  let total = 0;
  const segs: number[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const len = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
    segs.push(len);
    total += len;
  }
  let target = u * total;
  for (let i = 0; i < segs.length; i++) {
    if (target <= segs[i] || i === segs.length - 1) {
      const f = segs[i] === 0 ? 0 : target / segs[i];
      return {
        x: pts[i].x + (pts[i + 1].x - pts[i].x) * f,
        y: pts[i].y + (pts[i + 1].y - pts[i].y) * f,
      };
    }
    target -= segs[i];
  }
  return pts[pts.length - 1];
}

function strokePolyline(
  ctx: CanvasRenderingContext2D,
  pts: Array<{ x: number; y: number }>
) {
  if (pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();
}

function drawMiniSparkline(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  values: number[],
  color: string
) {
  if (values.length < 2) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(236,235,230,0.08)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);

  ctx.beginPath();
  for (let i = 0; i < values.length; i++) {
    const px = x + (i / (values.length - 1)) * w;
    const py = y + h - Math.max(0.08, Math.min(0.92, values[i])) * h;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.restore();
}

function drawCornerTicks(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  len = 6
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  // TL
  ctx.moveTo(x, y + len); ctx.lineTo(x, y); ctx.lineTo(x + len, y);
  // TR
  ctx.moveTo(x + w - len, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + len);
  // BL
  ctx.moveTo(x, y + h - len); ctx.lineTo(x, y + h); ctx.lineTo(x + len, y + h);
  // BR
  ctx.moveTo(x + w - len, y + h); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w, y + h - len);
  ctx.stroke();
  ctx.restore();
}

/**
 * High-density 60fps Cyber-Physical Substation & ANSI/IEEE 138kV Single-Line Schematic.
 * 3 IEC-62443 Purdue zones: Supervisory LAN -> Exploded 6-Blade Inline Tap -> IEDs + 138kV Bus.
 */
export function SubstationDigitalTwin({
  compact = false,
  activeScenario = null,
  writeBlockEnabled: controlledWriteBlock,
  onToggleWriteBlock,
  onInjectAttack,
  externalStats,
}: SubstationDigitalTwinProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<NodeId>('gateway');
  const [localAttackMode, setLocalAttackMode] = useState<boolean>(false);
  const [localWriteBlock, setLocalWriteBlock] = useState<boolean>(true);
  const [counters, setCounters] = useState({ passed: 1420, dropped: 0, caught: 0 });
  const [lastWireEvent, setLastWireEvent] = useState<WireTapEntry>({
    id: 0,
    src: '185.175.0.2',
    dst: '185.175.0.5',
    detail: 'FC04 IR[5]=11120',
    verdict: 'PASS',
  });

  const isAttacking = localAttackMode || Boolean(activeScenario);
  const writeBlock = controlledWriteBlock ?? localWriteBlock;

  // Store clickable hitboxes computed during render for crisp interactive selection
  const hitboxesRef = useRef<Array<{ id: NodeId; x: number; y: number; w: number; h: number }>>([]);

  const stateRef = useRef({
    isAttacking,
    writeBlock,
    activeScenario,
    selectedNodeId: 'gateway' as NodeId,
    packets: [] as WirePacket[],
    effects: [] as ImpactEffect[],
    bladeFlash: [0, 0, 0, 0, 0, 0],
    bladeColor: ['#22C55E', '#22C55E', '#22C55E', '#22C55E', '#22C55E', '#22C55E'],
    scadaSpark: Array.from({ length: 24 }, (_, i) => 0.45 + Math.sin(i * 0.6) * 0.2),
    busSpark: Array.from({ length: 24 }, (_, i) => 0.72 + Math.cos(i * 0.4) * 0.08),
    feederSpark: Array.from({ length: 24 }, (_, i) => 0.65 + Math.sin(i * 0.5) * 0.09),
    nextId: 1,
    tidHex: 0x24a0,
    spawnTimer: 0,
    sparkTimer: 0,
    breachFlash: 0,
    tick: 0,
  });

  useEffect(() => {
    stateRef.current.isAttacking = isAttacking;
    stateRef.current.writeBlock = writeBlock;
    stateRef.current.activeScenario = activeScenario;
  }, [isAttacking, writeBlock, activeScenario]);

  useEffect(() => {
    stateRef.current.selectedNodeId = selectedNodeId;
  }, [selectedNodeId]);

  const handleToggleBlock = useCallback(() => {
    if (onToggleWriteBlock) onToggleWriteBlock();
    else setLocalWriteBlock((prev) => !prev);
  }, [onToggleWriteBlock]);

  const handleAttackClick = useCallback(() => {
    if (onInjectAttack) {
      setLocalAttackMode((prev) => !prev);
      onInjectAttack(activeScenario ?? 'adaptive_mimicry');
    } else {
      setLocalAttackMode((prev) => !prev);
    }
  }, [onInjectAttack, activeScenario]);

  const handleStageClick = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    for (const hb of hitboxesRef.current) {
      if (mx >= hb.x && mx <= hb.x + hb.w && my >= hb.y && my <= hb.y + hb.h) {
        setSelectedNodeId(hb.id);
        return;
      }
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;

    const applySize = () => {
      const rect = stage.getBoundingClientRect();
      const nw = Math.max(320, Math.round(rect.width));
      const nh = Math.max(320, Math.round(rect.height));
      if (nw === width && nh === height) return;
      width = nw;
      height = nh;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    applySize();
    const ro = new ResizeObserver(() => requestAnimationFrame(applySize));
    ro.observe(stage);

    // Pre-seed live packets so frame 0 is bustling with telemetry
    if (stateRef.current.packets.length === 0) {
      for (let i = 0; i < 6; i++) {
        stateRef.current.packets.push({
          id: stateRef.current.nextId++,
          kind: 'read',
          targetIed: (i % 3) as 0 | 1 | 2,
          progress: (i * 0.16) % 0.92,
          speed: 0.24,
          label: i % 2 === 0 ? 'FC04' : 'FC03',
          deflected: false,
          deflectT: 0,
          deflectX: 0,
          deflectY: 0,
          deflectVx: 0,
          deflectVy: 0,
          alpha: 1,
          lastBlade: -1,
        });
      }
    }

    let last = performance.now();
    let passedAcc = 0;
    let droppedAcc = 0;
    let caughtAcc = 0;
    let flushTimer = 0;
    let pendingEvent: WireTapEntry | null = null;

    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (width === 0 || height === 0) {
        rafId = requestAnimationFrame(draw);
        return;
      }

      const st = stateRef.current;
      st.tick += dt;
      st.breachFlash = Math.max(0, st.breachFlash - dt * 1.4);

      const showSLD = width >= 820;
      const pad = 16;

      // Zone x boundaries
      const z1Right = showSLD ? width * 0.255 : width * 0.30;
      const z2Right = showSLD ? width * 0.565 : width * 0.64;

      // Card geometry computed dynamically to prevent ANY overlap at all widths
      const z1CardW = Math.min(220, z1Right - pad * 2);
      const z1CardX = (z1Right - z1CardW) * 0.5;
      const cardH1 = 92;
      const scadaY = height * 0.29 - cardH1 * 0.5;
      const atkY = height * 0.72 - cardH1 * 0.5;

      // Exploded 6-Blade Inline IDS Core in Zone 02
      const gwW = Math.min(296, z2Right - z1Right - 28);
      const gwH = 152;
      const gwX = z1Right + (z2Right - z1Right - gwW) * 0.5;
      const gwY = height * 0.51 - gwH * 0.5;

      // Zone 03 IEDs
      const iedW = showSLD ? Math.min(198, (width - z2Right) * 0.49) : Math.min(210, width - z2Right - 28);
      const iedX = showSLD ? z2Right + 34 : z2Right + (width - z2Right - iedW) * 0.5;
      const iedH = 74;
      const iedYs = [height * 0.24 - iedH * 0.5, height * 0.51 - iedH * 0.5, height * 0.78 - iedH * 0.5];

      // SLD 138kV Primary Busbar X (right side of Zone 03)
      const sldStartX = iedX + iedW + 26;
      const sldBusX = showSLD ? Math.min(width - 42, sldStartX + (width - sldStartX) * 0.62) : width - 20;

      hitboxesRef.current = [
        { id: 'scada', x: z1CardX, y: scadaY, w: z1CardW, h: cardH1 },
        { id: 'attacker', x: z1CardX, y: atkY, w: z1CardW, h: cardH1 },
        { id: 'gateway', x: gwX, y: gwY, w: gwW, h: gwH },
        { id: 'ied-bus', x: iedX, y: iedYs[0], w: iedW, h: iedH },
        { id: 'ied-gen', x: iedX, y: iedYs[1], w: iedW, h: iedH },
        { id: 'ied-feeder', x: iedX, y: iedYs[2], w: iedW, h: iedH },
      ];

      // Clear & draw subtle drafting dot grid
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = 'rgba(236, 235, 230, 0.08)';
      for (let x = 14; x < width; x += 26) {
        for (let y = 14; y < height; y += 26) {
          ctx.fillRect(x, y, 1, 1);
        }
      }

      // Zone 01/02/03 Structural Dividers & Micro-Headers
      ctx.save();
      ctx.setLineDash([3, 5]);
      ctx.strokeStyle = 'rgba(236, 235, 230, 0.14)';
      ctx.lineWidth = 1;
      for (const zx of [z1Right, z2Right]) {
        ctx.beginPath();
        ctx.moveTo(zx, 10);
        ctx.lineTo(zx, height - 10);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      ctx.font = '600 9px "JetBrains Mono", monospace';
      ctx.fillStyle = '#6B7280';
      ctx.fillText('ZONE 01 // SUPERVISORY LAN (L2)', 14, 20);
      ctx.fillText('ZONE 02 // INLINE 6-STAGE TAP (DMZ)', z1Right + 12, 20);
      ctx.fillText(
        showSLD ? 'ZONE 03 // IED BAY & 138kV PROCESS BUS (L1/L0)' : 'ZONE 03 // PROTECTED IEDS',
        z2Right + 12,
        20
      );
      ctx.restore();

      // Update live sparklines periodically
      st.sparkTimer += dt;
      if (st.sparkTimer >= 0.18) {
        st.sparkTimer = 0;
        st.tidHex = (st.tidHex + 1) & 0xffff;
        st.scadaSpark.shift();
        st.scadaSpark.push(0.45 + Math.sin(st.tick * 3.1) * 0.18 + (Math.random() - 0.5) * 0.12);
        const busBreached = st.isAttacking && !st.writeBlock;
        st.busSpark.shift();
        st.busSpark.push(busBreached ? 0.24 + Math.random() * 0.14 : 0.72 + Math.sin(st.tick * 2.2) * 0.08);
        st.feederSpark.shift();
        st.feederSpark.push(0.66 + Math.cos(st.tick * 1.9) * 0.09);
      }

      // Compute 45°-chamfered PCB / schematic busway polylines
      const scadaOut = { x: z1CardX + z1CardW, y: scadaY + cardH1 * 0.5 };
      const atkOut = { x: z1CardX + z1CardW, y: atkY + cardH1 * 0.5 };
      const gwInTop = { x: gwX, y: gwY + gwH * 0.34 };
      const gwInBot = { x: gwX, y: gwY + gwH * 0.68 };
      const gwOutMid = { x: gwX + gwW, y: gwY + gwH * 0.5 };
      const gwOutTop = { x: gwX + gwW, y: gwY + gwH * 0.28 };
      const gwOutBot = { x: gwX + gwW, y: gwY + gwH * 0.72 };

      const scadaPath = [
        scadaOut,
        { x: z1Right - 8, y: scadaOut.y },
        { x: z1Right + 10, y: gwInTop.y },
        gwInTop,
      ];
      const atkPath = [
        atkOut,
        { x: z1Right - 8, y: atkOut.y },
        { x: z1Right + 10, y: gwInBot.y },
        gwInBot,
      ];
      const iedPaths: Array<Array<{ x: number; y: number }>> = [
        [
          gwOutTop,
          { x: z2Right + 4, y: gwOutTop.y },
          { x: z2Right + 22, y: iedYs[0] + iedH * 0.5 },
          { x: iedX, y: iedYs[0] + iedH * 0.5 },
        ],
        [
          gwOutMid,
          { x: iedX, y: iedYs[1] + iedH * 0.5 },
        ],
        [
          gwOutBot,
          { x: z2Right + 4, y: gwOutBot.y },
          { x: z2Right + 22, y: iedYs[2] + iedH * 0.5 },
          { x: iedX, y: iedYs[2] + iedH * 0.5 },
        ],
      ];

      // Draw multi-trace parallel conductor busways
      const drawBus = (pts: Array<{ x: number; y: number }>, color: string, lw: number) => {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = lw;
        strokePolyline(ctx, pts);
        // Terminal solder pins
        ctx.fillStyle = color;
        for (const p of [pts[0], pts[pts.length - 1]]) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      };

      drawBus(scadaPath, 'rgba(236, 235, 230, 0.36)', 1.8);
      drawBus(atkPath, st.isAttacking ? 'rgba(239, 68, 68, 0.72)' : 'rgba(236, 235, 230, 0.16)', st.isAttacking ? 2 : 1.3);
      for (const ip of iedPaths) {
        drawBus(ip, 'rgba(34, 197, 94, 0.34)', 1.6);
      }

      // ─── ZONE 03: ANSI/IEEE 138kV Single-Line Physical Grid Diagram ───────
      if (showSLD) {
        const busTopY = iedYs[0] - 12;
        const busBotY = iedYs[2] + iedH + 12;
        const gridColor = st.isAttacking && !st.writeBlock ? '#EF4444' : '#E89624';

        // Vertical energized 138kV Primary Busbar
        ctx.save();
        ctx.strokeStyle = gridColor;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(sldBusX, busTopY);
        ctx.lineTo(sldBusX, busBotY);
        ctx.stroke();

        // Busbar voltage tag
        ctx.font = '700 8.5px "JetBrains Mono", monospace';
        ctx.fillStyle = gridColor;
        ctx.textAlign = 'center';
        ctx.fillText('138kV BUS', sldBusX, busTopY - 6);
        ctx.fillText('60.0 Hz', sldBusX, busBotY + 12);
        ctx.textAlign = 'left';

        // Animated AC power-flow chevrons gliding down the busbar
        ctx.strokeStyle = st.isAttacking && !st.writeBlock ? 'rgba(255,150,150,0.9)' : 'rgba(255,240,200,0.85)';
        ctx.lineWidth = 1.2;
        for (let k = 0; k < 5; k++) {
          const cy = busTopY + (((st.tick * 48 + k * 56) % (busBotY - busTopY)));
          ctx.beginPath();
          ctx.moveTo(sldBusX - 5, cy - 3);
          ctx.lineTo(sldBusX, cy + 2);
          ctx.lineTo(sldBusX + 5, cy - 3);
          ctx.stroke();
        }

        // Feeders connecting each IED to ANSI Circuit Breakers & 138kV Bus
        const cbLabels = ['CB-52A', 'CB-52B', 'CB-52C'];
        const cbClosed = [true, false, true]; // DI[5]=closed, DI[8]=open, Feeder=closed
        for (let i = 0; i < 3; i++) {
          const yMid = iedYs[i] + iedH * 0.5;
          const x0 = iedX + iedW;
          const cbX = x0 + (sldBusX - x0) * 0.48;
          const isClosed = i === 0 && st.isAttacking && !st.writeBlock ? false : cbClosed[i];

          // Control wire
          ctx.strokeStyle = isClosed ? 'rgba(34, 197, 94, 0.55)' : 'rgba(232, 150, 36, 0.48)';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(x0, yMid);
          ctx.lineTo(cbX - 10, yMid);
          ctx.moveTo(cbX + 10, yMid);
          ctx.lineTo(sldBusX, yMid);
          ctx.stroke();

          // ANSI Circuit Breaker Box (Square with X/open contact)
          ctx.fillStyle = isClosed ? 'rgba(34, 197, 94, 0.16)' : 'rgba(232, 150, 36, 0.12)';
          ctx.strokeStyle = i === 0 && st.isAttacking && !st.writeBlock ? '#EF4444' : isClosed ? '#22C55E' : '#E89624';
          ctx.lineWidth = 1.4;
          ctx.fillRect(cbX - 9, yMid - 9, 18, 18);
          ctx.strokeRect(cbX - 9, yMid - 9, 18, 18);

          if (isClosed) {
            ctx.beginPath();
            ctx.moveTo(cbX - 5, yMid - 5); ctx.lineTo(cbX + 5, yMid + 5);
            ctx.moveTo(cbX + 5, yMid - 5); ctx.lineTo(cbX - 5, yMid + 5);
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.moveTo(cbX - 5, yMid + 3); ctx.lineTo(cbX + 4, yMid - 4);
            ctx.stroke();
          }

          ctx.font = '600 8px "JetBrains Mono", monospace';
          ctx.fillStyle = '#9CA0A8';
          ctx.textAlign = 'center';
          ctx.fillText(cbLabels[i], cbX, yMid + 19);
          ctx.textAlign = 'left';

          // Dual-winding Transformer symbol on Bus IED feeder
          if (i === 0) {
            const txX = cbX + (sldBusX - cbX) * 0.56;
            ctx.strokeStyle = gridColor;
            ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.arc(txX - 4, yMid, 6.5, 0, Math.PI * 2); ctx.stroke();
            ctx.beginPath(); ctx.arc(txX + 4, yMid, 6.5, 0, Math.PI * 2); ctx.stroke();
          }
        }

        // Causal Coupling Law Bracket connecting Bus IED & Gen IED
        const brX = iedX - 10;
        const breached = st.isAttacking && !st.writeBlock;
        ctx.strokeStyle = breached ? '#EF4444' : 'rgba(232, 150, 36, 0.55)';
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        ctx.moveTo(brX, iedYs[0] + iedH * 0.7);
        ctx.lineTo(brX - 7, iedYs[0] + iedH * 0.7);
        ctx.lineTo(brX - 7, iedYs[1] + iedH * 0.3);
        ctx.lineTo(brX, iedYs[1] + iedH * 0.3);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // ─── ZONE 02: Exploded 6-Blade Inline IDS Gateway Core ───────────────
      for (let i = 0; i < 6; i++) {
        st.bladeFlash[i] = Math.max(0, st.bladeFlash[i] - dt * 2.6);
      }

      ctx.save();
      const gwSelected = st.selectedNodeId === 'gateway';
      ctx.fillStyle = '#0D1016';
      ctx.strokeStyle = gwSelected ? '#E89624' : 'rgba(236, 235, 230, 0.30)';
      ctx.lineWidth = gwSelected ? 1.5 : 1.1;
      ctx.fillRect(gwX, gwY, gwW, gwH);
      ctx.strokeRect(gwX, gwY, gwW, gwH);
      drawCornerTicks(ctx, gwX, gwY, gwW, gwH, gwSelected ? '#E89624' : 'rgba(236,235,230,0.45)', 7);

      // Core header bar
      ctx.fillStyle = 'rgba(236,235,230,0.04)';
      ctx.fillRect(gwX + 1, gwY + 1, gwW - 2, 24);
      ctx.font = '700 9.5px "JetBrains Mono", monospace';
      ctx.fillStyle = '#ECEBE6';
      ctx.fillText('INLINE 6-STAGE TAP', gwX + 10, gwY + 16);
      ctx.fillStyle = st.writeBlock ? '#22C55E' : '#EF4444';
      ctx.textAlign = 'right';
      ctx.fillText(st.writeBlock ? 'GATE: ARMED' : 'GATE: BYPASS', gwX + gwW - 10, gwY + 16);
      ctx.textAlign = 'left';

      // 6 vertical inspection blades (P1..P6)
      const bladePad = 10;
      const bladeGap = 6;
      const bladeW = (gwW - bladePad * 2 - bladeGap * 5) / 6;
      const bladeY = gwY + 36;
      const bladeH = gwH - 68;
      const bladeXs: number[] = [];

      for (let i = 0; i < 6; i++) {
        const bx = gwX + bladePad + i * (bladeW + bladeGap);
        bladeXs.push(bx + bladeW * 0.5);
        const f = st.bladeFlash[i];
        const isGate = i === 5;
        const isPhys = i === 4;
        const col = isGate && st.writeBlock && st.isAttacking
          ? '#22C55E'
          : isPhys && st.isAttacking
            ? '#EF4444'
            : st.bladeColor[i];

        ctx.fillStyle = f > 0.05 ? `${col}33` : 'rgba(255,255,255,0.03)';
        ctx.strokeStyle = f > 0.05 ? col : isGate && st.writeBlock ? 'rgba(34,197,94,0.45)' : 'rgba(236,235,230,0.18)';
        ctx.lineWidth = f > 0.2 ? 1.5 : 1;
        ctx.fillRect(bx, bladeY, bladeW, bladeH);
        ctx.strokeRect(bx, bladeY, bladeW, bladeH);

        ctx.font = '700 9px "JetBrains Mono", monospace';
        ctx.fillStyle = f > 0.15 ? col : '#ECEBE6';
        ctx.textAlign = 'center';
        ctx.fillText(BLADE_CODES[i], bx + bladeW * 0.5, bladeY + 18);
        ctx.font = '500 7.5px "JetBrains Mono", monospace';
        ctx.fillStyle = '#9CA0A8';
        ctx.fillText(BLADE_NAMES[i], bx + bladeW * 0.5, bladeY + 32);

        // Live LED strip inside each blade
        ctx.fillStyle = f > 0.1 ? col : 'rgba(236,235,230,0.14)';
        ctx.fillRect(bx + 5, bladeY + bladeH - 12, bladeW - 10, 3);
      }
      ctx.textAlign = 'left';

      // Bottom core micro-spec strip
      ctx.font = '500 8.5px "JetBrains Mono", monospace';
      ctx.fillStyle = '#9CA0A8';
      ctx.fillText('P50 62.7µs  ·  11.3k p/s  ·  0.99MB HEAP', gwX + 10, gwY + gwH - 10);
      ctx.restore();

      // ─── ZONE 01: SCADA Master & Rogue Host Hardware Cards ───────────────
      const drawHostCard = (
        id: NodeId,
        x: number,
        y: number,
        w: number,
        h: number,
        title: string,
        ip: string,
        accent: string,
        statusLabel: string,
        spark?: number[],
        subLine?: string
      ) => {
        const sel = st.selectedNodeId === id;
        ctx.save();
        ctx.fillStyle = '#0F1115';
        ctx.strokeStyle = sel ? '#E89624' : accent;
        ctx.lineWidth = sel ? 1.5 : 1.1;
        ctx.fillRect(x, y, w, h);
        ctx.strokeRect(x, y, w, h);
        drawCornerTicks(ctx, x, y, w, h, sel ? '#E89624' : accent, 5);

        ctx.fillStyle = accent;
        ctx.fillRect(x + 8, y + 10, 5, 5);
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.fillStyle = '#ECEBE6';
        ctx.fillText(title, x + 19, y + 16);

        ctx.font = '500 9px "JetBrains Mono", monospace';
        ctx.fillStyle = '#9CA0A8';
        ctx.fillText(ip, x + 8, y + 31);

        ctx.font = '700 8px "JetBrains Mono", monospace';
        ctx.fillStyle = accent;
        ctx.textAlign = 'right';
        ctx.fillText(statusLabel, x + w - 8, y + 31);
        ctx.textAlign = 'left';

        if (spark) {
          drawMiniSparkline(ctx, x + 8, y + 42, w - 16, 26, spark, accent);
        }
        if (subLine) {
          ctx.font = '500 8.5px "JetBrains Mono", monospace';
          ctx.fillStyle = '#9CA0A8';
          ctx.fillText(subLine, x + 8, y + h - 9);
        }
        ctx.restore();
      };

      drawHostCard(
        'scada',
        z1CardX,
        scadaY,
        z1CardW,
        cardH1,
        'SCADA MASTER',
        '185.175.0.2',
        '#22C55E',
        'PROTECTED',
        st.scadaSpark,
        `TID 0x${st.tidHex.toString(16).toUpperCase().padStart(4, '0')} · 2.0Hz POLL`
      );

      drawHostCard(
        'attacker',
        z1CardX,
        atkY,
        z1CardW,
        cardH1,
        'ROGUE PIVOT',
        '185.175.0.99',
        st.isAttacking ? '#EF4444' : '#6B7280',
        st.isAttacking ? (st.writeBlock ? 'BLOCKED' : 'ACTIVE') : 'IDLE',
        st.isAttacking ? st.scadaSpark.map((v) => Math.min(0.92, v * 1.15)) : undefined,
        st.isAttacking
          ? st.writeBlock
            ? 'WRITE-BLOCK ENFORCED'
            : 'INJECTING FC 06 / IR[5]'
          : 'UNLISTED SOURCE'
      );

      // ─── ZONE 03: IED Cards with Live Analog Bars ────────────────────────
      const busBreached = st.isAttacking && !st.writeBlock;
      const iedConfigs = [
        {
          id: 'ied-bus' as NodeId,
          title: 'BUS / XFMR IED',
          ip: '185.175.0.5',
          tag: busBreached ? 'DESYNC!' : 'DI[5]:CLOSED',
          valText: busBreached ? 'IR[5]=4,500' : `IR[5]=${11080 + Math.round(Math.sin(st.tick * 2) * 80)}`,
          barPct: busBreached ? 0.34 : 0.85 + Math.sin(st.tick * 1.8) * 0.03,
          color: busBreached ? '#EF4444' : '#22C55E',
        },
        {
          id: 'ied-gen' as NodeId,
          title: 'GEN PROTECTION',
          ip: '185.175.0.8',
          tag: 'DI[8]:OPEN',
          valText: 'IR[8]=0 CNT',
          barPct: 0.08,
          color: '#E89624',
        },
        {
          id: 'ied-feeder' as NodeId,
          title: 'FEEDER RTU',
          ip: '185.175.0.4',
          tag: 'HR[8]:12',
          valText: `IR[8]=${10800 + Math.round(Math.cos(st.tick * 1.5) * 60)}`,
          barPct: 0.83 + Math.cos(st.tick * 1.6) * 0.02,
          color: '#22C55E',
        },
      ];

      for (let i = 0; i < 3; i++) {
        const cfg = iedConfigs[i];
        const y = iedYs[i];
        const sel = st.selectedNodeId === cfg.id;
        ctx.save();
        ctx.fillStyle = busBreached && i === 0 ? 'rgba(239,68,68,0.10)' : '#0F1115';
        ctx.strokeStyle = sel ? '#E89624' : busBreached && i === 0 ? '#EF4444' : 'rgba(236,235,230,0.28)';
        ctx.lineWidth = sel || (busBreached && i === 0) ? 1.5 : 1;
        ctx.fillRect(iedX, y, iedW, iedH);
        ctx.strokeRect(iedX, y, iedW, iedH);
        drawCornerTicks(ctx, iedX, y, iedW, iedH, sel ? '#E89624' : cfg.color, 5);

        ctx.font = '700 9.5px "JetBrains Mono", monospace';
        ctx.fillStyle = '#ECEBE6';
        ctx.fillText(cfg.title, iedX + 8, y + 16);

        ctx.font = '500 8.5px "JetBrains Mono", monospace';
        ctx.fillStyle = '#9CA0A8';
        ctx.fillText(cfg.ip, iedX + 8, y + 30);

        ctx.font = '700 8px "JetBrains Mono", monospace';
        ctx.fillStyle = cfg.color;
        ctx.textAlign = 'right';
        ctx.fillText(cfg.tag, iedX + iedW - 8, y + 30);
        ctx.textAlign = 'left';

        // Analog load bar
        ctx.fillStyle = 'rgba(236,235,230,0.08)';
        ctx.fillRect(iedX + 8, y + 40, iedW - 16, 6);
        ctx.fillStyle = cfg.color;
        ctx.fillRect(iedX + 8, y + 40, Math.max(4, (iedW - 16) * cfg.barPct), 6);

        ctx.font = '600 8.5px "JetBrains Mono", monospace';
        ctx.fillStyle = busBreached && i === 0 ? '#FCA5A5' : '#ECEBE6';
        ctx.fillText(cfg.valText, iedX + 8, y + 61);
        ctx.restore();
      }

      // ─── Spawn & Animate Live Packets ────────────────────────────────────
      st.spawnTimer += dt;
      const interval = st.isAttacking ? 0.36 : 0.62;
      if (st.spawnTimer >= interval) {
        st.spawnTimer = 0;
        const tIdx = (st.nextId % 3) as 0 | 1 | 2;
        st.packets.push({
          id: st.nextId++,
          kind: 'read',
          targetIed: tIdx,
          progress: 0,
          speed: 0.28 + Math.random() * 0.05,
          label: tIdx === 0 ? 'FC04' : tIdx === 1 ? 'FC02' : 'FC03',
          deflected: false,
          deflectT: 0,
          deflectX: 0,
          deflectY: 0,
          deflectVx: 0,
          deflectVy: 0,
          alpha: 1,
          lastBlade: -1,
        });
        if (st.isAttacking) {
          const isDrift = st.activeScenario === 'cusum_drift';
          const isMimic = st.activeScenario === 'adaptive_mimicry' || !st.activeScenario;
          st.packets.push({
            id: st.nextId++,
            kind: isDrift ? 'drift' : isMimic ? 'mimicry' : 'write',
            targetIed: 0,
            progress: 0,
            speed: isDrift ? 0.24 : 0.34,
            label: isDrift ? 'DRIFT' : isMimic ? 'SPOOF' : 'FC06!',
            deflected: false,
            deflectT: 0,
            deflectX: 0,
            deflectY: 0,
            deflectVx: 0,
            deflectVy: 0,
            alpha: 1,
            lastBlade: -1,
          });
        }
      }

      const nextPackets: WirePacket[] = [];
      for (const p of st.packets) {
        if (p.deflected) {
          p.deflectX += p.deflectVx * dt;
          p.deflectY += p.deflectVy * dt;
          p.alpha -= dt * 1.9;
          if (p.alpha <= 0) continue;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.fillStyle = p.kind === 'drift' ? '#E89624' : '#EF4444';
          ctx.fillRect(p.deflectX - 3, p.deflectY - 3, 6, 6);
          ctx.restore();
          nextPackets.push(p);
          continue;
        }

        p.progress += p.speed * dt;
        const hostile = p.kind !== 'read';
        let pt: { x: number; y: number };

        if (p.progress < 0.33) {
          const u = p.progress / 0.33;
          pt = evalPolyline(hostile ? atkPath : scadaPath, u);
        } else if (p.progress < 0.67) {
          const u = (p.progress - 0.33) / 0.34;
          const bIdx = Math.min(5, Math.floor(u * 6));
          if (bIdx !== p.lastBlade) {
            p.lastBlade = bIdx;
            st.bladeFlash[bIdx] = 1;
            st.bladeColor[bIdx] = hostile ? (bIdx >= 4 ? '#EF4444' : '#E89624') : '#22C55E';
          }
          pt = {
            x: gwX + bladePad + u * (gwW - bladePad * 2),
            y: gwY + (hostile ? gwH * 0.66 : gwH * 0.44),
          };

          // Intercept at P6 Gate when writeBlock is ON
          if (hostile && st.writeBlock && bIdx === 5) {
            p.deflected = true;
            p.deflectX = bladeXs[5];
            p.deflectY = pt.y;
            p.deflectVx = 28;
            p.deflectVy = 120;
            st.effects.push({
              x: bladeXs[5],
              y: pt.y,
              radius: 5,
              alpha: 0.95,
              color: p.kind === 'drift' ? '#E89624' : '#EF4444',
              label: `DROP ${p.label}`,
            });
            droppedAcc += 1;
            caughtAcc += 1;
            pendingEvent = {
              id: p.id,
              src: '185.175.0.99',
              dst: '185.175.0.5',
              detail: p.kind === 'mimicry' ? 'IR[5]=4500 ≠ DI[5]' : p.kind === 'drift' ? 'S⁺ > 65.0 DRIFT' : 'FC06 WRITE',
              verdict: 'DROP',
            };
            nextPackets.push(p);
            continue;
          }
        } else {
          const u = (p.progress - 0.67) / 0.33;
          pt = evalPolyline(iedPaths[p.targetIed], u);
        }

        if (p.progress >= 1) {
          if (hostile) {
            st.breachFlash = 1;
            caughtAcc += 1;
            pendingEvent = {
              id: p.id,
              src: '185.175.0.99',
              dst: '185.175.0.5',
              detail: 'UNBLOCKED BREACH',
              verdict: 'BREACH',
            };
          } else {
            passedAcc += 1;
            pendingEvent = {
              id: p.id,
              src: '185.175.0.2',
              dst: p.targetIed === 0 ? '185.175.0.5' : p.targetIed === 1 ? '185.175.0.8' : '185.175.0.4',
              detail: `${p.label} NOMINAL`,
              verdict: 'PASS',
            };
          }
          continue;
        }

        const color = p.kind === 'read' ? '#ECEBE6' : p.kind === 'drift' ? '#E89624' : '#EF4444';
        ctx.save();
        ctx.fillStyle = color;
        ctx.shadowBlur = 8;
        ctx.shadowColor = color;
        ctx.fillRect(pt.x - 3, pt.y - 3, 6, 6);
        ctx.shadowBlur = 0;
        ctx.font = '700 8px "JetBrains Mono", monospace';
        ctx.fillStyle = color;
        ctx.fillText(p.label, pt.x + 6, pt.y - 5);
        ctx.restore();

        nextPackets.push(p);
      }
      st.packets = nextPackets;

      // Draw crisp diamond reticle & drop callout effects
      const nextEffects: ImpactEffect[] = [];
      for (const ef of st.effects) {
        ef.radius += 34 * dt;
        ef.alpha -= 1.5 * dt;
        if (ef.alpha <= 0) continue;
        ctx.save();
        ctx.globalAlpha = ef.alpha;
        ctx.strokeStyle = ef.color;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(ef.x, ef.y - ef.radius);
        ctx.lineTo(ef.x + ef.radius, ef.y);
        ctx.lineTo(ef.x, ef.y + ef.radius);
        ctx.lineTo(ef.x - ef.radius, ef.y);
        ctx.closePath();
        ctx.stroke();

        if (ef.label) {
          ctx.font = '700 8px "JetBrains Mono", monospace';
          ctx.fillStyle = ef.color;
          ctx.fillText(ef.label, ef.x - 20, ef.y + 22);
        }
        ctx.restore();
        nextEffects.push(ef);
      }
      st.effects = nextEffects;

      // Flush counters at ~3Hz
      flushTimer += dt;
      if (flushTimer >= 0.3 && (passedAcc || droppedAcc || caughtAcc || pendingEvent)) {
        const dp = passedAcc;
        const dd = droppedAcc;
        const dc = caughtAcc;
        const ev = pendingEvent;
        passedAcc = 0;
        droppedAcc = 0;
        caughtAcc = 0;
        pendingEvent = null;
        flushTimer = 0;
        if (dp || dd || dc) {
          setCounters((c) => ({ passed: c.passed + dp, dropped: c.dropped + dd, caught: c.caught + dc }));
        }
        if (ev) setLastWireEvent(ev);
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const selected = NODE_META[selectedNodeId];
  const displayPassed = externalStats?.passedPackets ?? counters.passed;
  const displayDropped = externalStats?.droppedWrites ?? counters.dropped;
  const displayCaught = externalStats?.alertsCaught ?? counters.caught;

  return (
    <div className="bg-[#0B0D10] border border-[var(--border-ui)] overflow-hidden">
      {/* Top Control Header */}
      <div className="px-5 py-3 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-4 bg-[#0A0B0D]">
        <div className="flex items-center gap-3">
          <span
            className={`w-1.5 h-1.5 ${
              isAttacking ? (writeBlock ? 'bg-[#22C55E]' : 'bg-[#EF4444] animate-pulse') : 'bg-[#ECEBE6]/70'
            }`}
          />
          <span className="font-mono text-[11px] font-bold tracking-[0.12em] uppercase text-[#ECEBE6]">
            CYBER-PHYSICAL SUBSTATION // SLD & 6-STAGE TAP
          </span>
        </div>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={handleToggleBlock}
            className="flex items-center gap-2.5 cursor-pointer bg-transparent border-0 p-0 group"
          >
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#9CA0A8] group-hover:text-white transition-colors">
              Write Block
            </span>
            <span
              className={`w-8 h-[16px] p-0.5 transition-colors flex items-center border ${
                writeBlock ? 'bg-[#22C55E]/25 border-[#22C55E] justify-end' : 'bg-white/5 border-white/20 justify-start'
              }`}
            >
              <span className={`w-2.5 h-2.5 ${writeBlock ? 'bg-[#22C55E]' : 'bg-[#9CA0A8]'}`} />
            </span>
          </button>

          <button
            type="button"
            onClick={handleAttackClick}
            className={`px-3.5 py-1.5 font-mono text-[10px] font-bold tracking-[0.12em] uppercase transition-colors cursor-pointer ${
              isAttacking
                ? 'bg-[#EF4444] text-white'
                : 'bg-[#ECEBE6] text-[#0A0B0D] hover:bg-[#E89624]'
            }`}
          >
            {isAttacking ? 'Stop Simulation' : 'Simulate Intrusion'}
          </button>
        </div>
      </div>

      {/* High-Density Canvas Stage */}
      <div
        ref={stageRef}
        onPointerDown={handleStageClick}
        className={`relative w-full overflow-hidden select-none cursor-pointer bg-[#07080A] ${
          compact ? 'h-[400px] sm:h-[430px]' : 'h-[440px] sm:h-[480px]'
        }`}
      >
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />
      </div>

      {/* Live Wire-Tap Tape + Selected Node Inspector */}
      <div className="border-t border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)] bg-[#0A0B0D]">
        {/* 1-line Wire-Tap Event Tape */}
        <div className="px-5 py-2 flex flex-wrap items-center justify-between gap-3 font-mono text-[10.5px] bg-[#0F1115]">
          <div className="flex items-center gap-3 min-w-0 truncate">
            <span className="text-[#5E636E] uppercase tracking-[0.12em]">WIRE-TAP</span>
            <span className="text-[#ECEBE6] tabular-nums">
              {lastWireEvent.src} → {lastWireEvent.dst}
            </span>
            <span className="text-[#E89624]">{lastWireEvent.detail}</span>
          </div>
          <span
            className={`font-bold uppercase tracking-[0.12em] ${
              lastWireEvent.verdict === 'PASS'
                ? 'text-[#22C55E]'
                : lastWireEvent.verdict === 'DROP'
                  ? 'text-[#E89624]'
                  : 'text-[#EF4444]'
            }`}
          >
            [{lastWireEvent.verdict === 'PASS' ? 'PASS · 61µs' : lastWireEvent.verdict === 'DROP' ? 'DROPPED @ P6' : 'BREACH'}]
          </span>
        </div>

        {/* Selected Node Details & Tabular Counters */}
        <div className="px-5 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 min-w-0">
            <div>
              <span className="font-display text-[13px] font-semibold text-[#ECEBE6]">
                {selected.label}
              </span>
              <span className="font-mono text-[10.5px] text-[#5E636E] ml-2">
                {selected.ip}
              </span>
            </div>
            <div className="hidden md:flex items-center gap-3.5 font-mono text-[10.5px] text-[#9CA0A8]">
              {selected.registers.map((reg) => (
                <span key={reg.label}>
                  <span className="text-[#5E636E]">{reg.label}</span> {reg.value}
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-center divide-x divide-[var(--border-subtle)] font-mono text-[10.5px] tabular-nums">
            <div className="pr-3.5 text-[#9CA0A8]">
              <span className="text-[#5E636E] mr-1.5">READS</span>
              <span className="text-[#ECEBE6]">{displayPassed.toLocaleString()}</span>
            </div>
            <div className="px-3.5 text-[#9CA0A8]">
              <span className="text-[#5E636E] mr-1.5">DROPPED</span>
              <span className={displayDropped > 0 ? 'text-[#22C55E]' : 'text-[#ECEBE6]'}>
                {displayDropped.toLocaleString()}
              </span>
            </div>
            <div className="pl-3.5 text-[#9CA0A8]">
              <span className="text-[#5E636E] mr-1.5">FLAGGED</span>
              <span className={displayCaught > 0 ? 'text-[#EF4444]' : 'text-[#ECEBE6]'}>
                {displayCaught.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
