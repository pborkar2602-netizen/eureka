import { useEffect, useRef, useState, type PointerEvent } from 'react';

export type SliceMode = 'nominal' | 'suricata' | 'mimicry' | 'surgical';

const PLANE_PLAIN_ENGLISH: Record<string, string> = {
  p1: 'Rebuilds scrambled network packets and refuses to go blind on junk headers (survives Suricata Bug #7612).',
  p2: 'Checks that the packet’s declared size actually matches the real bytes on the wire.',
  p3: 'Acts like a bouncer: only approved controllers can send approved commands to each device.',
  p4: 'Matches every question with its answer so attackers cannot replay old commands out of order.',
  p5: 'Checks physical reality: if the breaker switch is closed, a fake “low voltage” report is caught immediately.',
  p6: 'Blocks sabotage write commands while keeping live read monitoring 100% online — zero blackout.',
};

interface PlaneSpec {
  id: string;
  code: string;
  shortName: string;
  name: string;
  latency: string;
  throughput: string;
  rule: string;
  z: number;
  w: number;
  h: number;
  labelSide: 'top' | 'bottom';
  labelOffsetY: number;
}

const PLANES: PlaneSpec[] = [
  {
    id: 'p1',
    code: 'P1',
    shortName: 'TCP OOO',
    name: 'TCP OOO REASSEMBLER',
    latency: '54.6 µs',
    throughput: '14.8k p/s',
    rule: 'Ptacek–Newsham merge · 310/310 PCAPs',
    z: -265,
    w: 176,
    h: 112,
    labelSide: 'bottom',
    labelOffsetY: 22,
  },
  {
    id: 'p2',
    code: 'P2',
    shortName: 'MBAP',
    name: 'MBAP / PDU WIRE PARSER',
    latency: '6.1 µs',
    throughput: '146.6k p/s',
    rule: 'assert mbap_len == len(pdu) + 1',
    z: -180,
    w: 176,
    h: 112,
    labelSide: 'bottom',
    labelOffsetY: 44,
  },
  {
    id: 'p3',
    code: 'P3',
    shortName: 'RULES',
    name: 'PROTOCOL RULES R1–R10',
    latency: '5.1 µs',
    throughput: '208.3k p/s',
    rule: 'src ∈ M_d ∧ fc ∈ FC_d ∧ addr ∈ [a,b]',
    z: -95,
    w: 176,
    h: 112,
    labelSide: 'bottom',
    labelOffsetY: 22,
  },
  {
    id: 'p4',
    code: 'P4',
    shortName: 'FSM',
    name: 'STALL-AWARE FSM & TID',
    latency: '9.1 µs',
    throughput: '85.5k p/s',
    rule: '88 stalls tracked · 0 replay FA',
    z: -10,
    w: 176,
    h: 112,
    labelSide: 'bottom',
    labelOffsetY: 44,
  },
  {
    id: 'p5',
    code: 'P5',
    shortName: 'PHYSICS',
    name: 'INVARIANTS & CUSUM',
    latency: '4.8+2.2 µs',
    throughput: '70.2k p/s',
    rule: 'DI[5] ⇔ IR[5] · −83.42% stealth cut',
    z: 75,
    w: 188,
    h: 120,
    labelSide: 'bottom',
    labelOffsetY: 22,
  },
  {
    id: 'p6',
    code: 'P6',
    shortName: 'GATE',
    name: 'OT SURGICAL WRITE GATE',
    latency: '<1.5 µs',
    throughput: 'Inline',
    rule: 'Drop FC 5/6/15/16 · Keep FC 1–4',
    z: 160,
    w: 188,
    h: 120,
    labelSide: 'bottom',
    labelOffsetY: 44,
  },
];

const IED_MONOLITHS = [
  { ip: '185.175.0.5', label: 'BUS IED', x: -120, y: 12, z: 365 },
  { ip: '185.175.0.8', label: 'GEN PROT', x: 0, y: 12, z: 365 },
  { ip: '185.175.0.4', label: 'FEEDER RTU', x: 120, y: 12, z: 365 },
];

interface BeamPacket {
  z: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  speed: number;
  hostile: boolean;
  targetIedIdx: number;
  deflected: boolean;
  interceptedAtP5: boolean;
  alpha: number;
  fcTag: string;
}

interface IntersectionRing {
  x: number;
  y: number;
  z: number;
  size: number;
  alpha: number;
  color: string;
}

interface Pt2 {
  x: number;
  y: number;
  scale: number;
  cz: number;
}

const DEFAULT_YAW = 0.56;   // ~32 deg — wide separation between all 6 planes
const DEFAULT_PITCH = 0.24; // ~14 deg elevation

function seedBeams(mode: SliceMode): BeamPacket[] {
  const list: BeamPacket[] = [];
  for (let i = 0; i < 12; i++) {
    const z = -325 + i * 48;
    const isHostile =
      mode === 'suricata'
        ? i % 2 === 0 && z < -180
        : mode === 'mimicry'
          ? i % 2 === 0 && z < 75
          : mode === 'surgical'
            ? i % 2 === 0 && z < 160
            : false;
    list.push({
      z,
      x: ((i * 37) % 68) - 34,
      y: ((i * 23) % 38) - 19,
      vx: 0,
      vy: 0,
      speed: isHostile ? 165 : 145,
      hostile: isHostile,
      targetIedIdx: i % 3,
      deflected: false,
      interceptedAtP5: false,
      alpha: 1,
      fcTag: isHostile ? (mode === 'mimicry' ? 'IR5:4500' : 'FC06') : i % 3 === 0 ? 'FC04' : 'FC03',
    });
  }
  return list;
}

/** Exact convex quad hit-test in 2D screen space (ray-free plane picking). */
function pointInQuad(px: number, py: number, quad: Pt2[]): boolean {
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const a = quad[i];
    const b = quad[(i + 1) % 4];
    const cross = (b.x - a.x) * (py - a.y) - (b.y - a.y) * (px - a.x);
    if (Math.abs(cross) < 1e-4) continue;
    const s = cross > 0 ? 1 : -1;
    if (sign === 0) sign = s;
    else if (s !== sign) return false;
  }
  return sign !== 0;
}

/**
 * High-precision interactive 3D perspective inspection stack.
 * Supports direct 3D slab hovering/clicking, drag-orbit camera, packet freeze,
 * etched layer-specific schematics, extruded 3D ADU prisms, and collision-free HUD badges.
 */
export function PacketSlice3D({
  mode: externalMode,
  onModeChange,
  fullScreen = false,
}: {
  mode?: SliceMode;
  onModeChange?: (m: SliceMode) => void;
  fullScreen?: boolean;
}) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [internalMode, setInternalMode] = useState<SliceMode>('mimicry');
  const [pinnedPlaneId, setPinnedPlaneId] = useState<string>('p5');
  const [hoveredPlaneId, setHoveredPlaneId] = useState<string | null>(null);
  const [frozen, setFrozen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [showMath, setShowMath] = useState(false);
  const [hudAngles, setHudAngles] = useState({ yaw: 32, pitch: 14 });

  const mode = externalMode ?? internalMode;
  const setMode = (m: SliceMode) => {
    if (onModeChange) onModeChange(m);
    else setInternalMode(m);
    if (m === 'suricata') setPinnedPlaneId('p1');
    else if (m === 'mimicry') setPinnedPlaneId('p5');
    else if (m === 'surgical') setPinnedPlaneId('p6');
  };

  const stateRef = useRef({
    mode,
    pinnedPlaneId,
    hoveredPlaneId: null as string | null,
    frozen: false,
    yaw: DEFAULT_YAW,
    pitch: DEFAULT_PITCH,
    baseYaw: DEFAULT_YAW,
    basePitch: DEFAULT_PITCH,
    hoverParallaxX: 0,
    hoverParallaxY: 0,
    dragging: false,
    dragMoved: false,
    dragStartX: 0,
    dragStartY: 0,
    dragStartYaw: DEFAULT_YAW,
    dragStartPitch: DEFAULT_PITCH,
    pointerX: -999,
    pointerY: -999,
    hoverLift: [0, 0, 0, 0, 0, 0],
    planeFlash: [0.2, 0.3, 0.15, 0.25, 0.7, 0.4],
    beams: seedBeams(mode),
    rings: [] as IntersectionRing[],
    screenQuads: [] as Array<{ id: string; cz: number; quad: Pt2[] }>,
    spawnTimer: 0,
    tick: 0,
    introT: 0,
    introRingFired: [false, false, false, false, false, false],
    zSpread: 1,
  });

  useEffect(() => {
    stateRef.current.mode = mode;
    stateRef.current.beams = seedBeams(mode);
    stateRef.current.rings = [];
  }, [mode]);

  useEffect(() => {
    stateRef.current.pinnedPlaneId = pinnedPlaneId;
  }, [pinnedPlaneId]);

  useEffect(() => {
    stateRef.current.frozen = frozen;
  }, [frozen]);

  const resetCamera = () => {
    stateRef.current.baseYaw = DEFAULT_YAW;
    stateRef.current.basePitch = DEFAULT_PITCH;
    stateRef.current.hoverParallaxX = 0;
    stateRef.current.hoverParallaxY = 0;
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const st = stateRef.current;
    st.dragging = true;
    st.dragMoved = false;
    st.dragStartX = e.clientX;
    st.dragStartY = e.clientY;
    st.dragStartYaw = st.baseYaw;
    st.dragStartPitch = st.basePitch;
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const lx = e.clientX - rect.left;
    const ly = e.clientY - rect.top;
    const st = stateRef.current;
    st.pointerX = lx;
    st.pointerY = ly;

    if (st.dragging) {
      const dx = e.clientX - st.dragStartX;
      const dy = e.clientY - st.dragStartY;
      if (Math.hypot(dx, dy) > 4) st.dragMoved = true;
      st.baseYaw = Math.max(-0.92, Math.min(0.95, st.dragStartYaw + dx * 0.0055));
      st.basePitch = Math.max(0.06, Math.min(0.62, st.dragStartPitch - dy * 0.0045));
      return;
    }

    // Effortless cursor-driven 3D orbit (no drag required)
    if (e.pointerType !== 'touch') {
      const nx = (lx / (rect.width || 1)) * 2 - 1;
      const ny = (ly / (rect.height || 1)) * 2 - 1;
      st.hoverParallaxX = nx * 0.36;
      st.hoverParallaxY = -ny * 0.20;
    }

    // Direct 3D quad picking (front-to-back)
    const frontToBack = [...st.screenQuads].sort((a, b) => a.cz - b.cz);
    let hit: string | null = null;
    for (const item of frontToBack) {
      if (pointInQuad(lx, ly, item.quad)) {
        hit = item.id;
        break;
      }
    }
    if (hit !== st.hoveredPlaneId) {
      st.hoveredPlaneId = hit;
      setHoveredPlaneId(hit);
    }
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const st = stateRef.current;
    const wasClick = st.dragging && !st.dragMoved;
    st.dragging = false;
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    if (wasClick && st.hoveredPlaneId) {
      setPinnedPlaneId(st.hoveredPlaneId);
    }
  };

  const handlePointerLeave = () => {
    const st = stateRef.current;
    if (!st.dragging) {
      st.hoverParallaxX = 0;
      st.hoverParallaxY = 0;
      st.hoveredPlaneId = null;
      setHoveredPlaneId(null);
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
      const nw = Math.max(240, Math.round(rect.width));
      const nh = Math.max(240, Math.round(rect.height));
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

    let last = performance.now();
    let hudTimer = 0;

    const draw = (now: number) => {
      const rawDt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (width === 0 || height === 0) {
        rafId = requestAnimationFrame(draw);
        return;
      }

      const st = stateRef.current;
      st.introT = Math.min(1, st.introT + rawDt / 1.45);
      const introEase = 1 - Math.pow(1 - st.introT, 3);
      // Bullet-time slow-motion when hovering a slab for effortless inspection
      const simDt = st.frozen ? 0 : rawDt * (st.hoveredPlaneId ? 0.38 : 1.0);
      st.tick += rawDt;

      // Smooth accordion spread on Z-axis when hovering any slab
      const targetSpread = st.hoveredPlaneId ? 1.06 : 1.0;
      st.zSpread += (targetSpread - st.zSpread) * Math.min(1, rawDt * 6.5);
      const zSpread = st.zSpread;

      const targetYaw = st.baseYaw + st.hoverParallaxX;
      const targetPitch = st.basePitch + st.hoverParallaxY;
      st.yaw += (targetYaw - st.yaw) * Math.min(1, rawDt * 7.5);
      st.pitch += (targetPitch - st.pitch) * Math.min(1, rawDt * 7.5);

      const yaw = st.yaw;
      const pitch = st.pitch;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);

      // Symmetric, unclipped 3D framing for 1280x600 laptop viewports through 1440x900
      const fov = Math.min(width * 0.62, height * 1.28);
      const camDist = 460 + (625 - 460) * introEase;
      const cxScreen = width * 0.48;
      const cyScreen = height * 0.55;

      const project = (x: number, y: number, z: number): Pt2 => {
        const rx = x * cosY - z * sinY;
        const rz = x * sinY + z * cosY;
        const ry = y * cosP - rz * sinP;
        const rz2 = y * sinP + rz * cosP;
        const cz = rz2 + camDist;
        const scale = fov / Math.max(90, cz);
        return { x: cxScreen + rx * scale, y: cyScreen + ry * scale, scale, cz };
      };

      const drawPoly = (pts: Pt2[], stroke: string, fill?: string, lw = 1) => {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.closePath();
        if (fill) {
          ctx.fillStyle = fill;
          ctx.fill();
        }
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lw;
        ctx.stroke();
      };

      ctx.clearRect(0, 0, width, height);

      // Subtle atmospheric focus radial
      const focusGlow = ctx.createRadialGradient(
        cxScreen,
        cyScreen,
        20,
        cxScreen,
        cyScreen,
        Math.max(width, height) * 0.58
      );
      focusGlow.addColorStop(
        0,
        st.mode === 'mimicry'
          ? 'rgba(239, 68, 68, 0.11)'
          : st.mode === 'surgical'
            ? 'rgba(34, 197, 94, 0.10)'
            : 'rgba(232, 150, 36, 0.08)'
      );
      focusGlow.addColorStop(1, 'rgba(7, 8, 10, 0)');
      ctx.fillStyle = focusGlow;
      ctx.fillRect(0, 0, width, height);

      // Subtle radial cursor spotlight so the 3D scene breathes under the mouse
      if (st.pointerX >= 0 && st.pointerY >= 0 && st.pointerX <= width && st.pointerY <= height) {
        const spot = ctx.createRadialGradient(
          st.pointerX,
          st.pointerY,
          0,
          st.pointerX,
          st.pointerY,
          240
        );
        spot.addColorStop(0, 'rgba(232, 150, 36, 0.10)');
        spot.addColorStop(1, 'rgba(232, 150, 36, 0)');
        ctx.fillStyle = spot;
        ctx.fillRect(0, 0, width, height);
      }

      // 1. 3D CAD Ground Datum Floor
      const floorY = 108;
      ctx.save();
      ctx.strokeStyle = 'rgba(236, 235, 230, 0.11)';
      ctx.lineWidth = 1;
      for (let gx = -220; gx <= 220; gx += 55) {
        const a = project(gx, floorY, -340);
        const b = project(gx, floorY, 390);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      for (let gz = -330; gz <= 390; gz += 60) {
        const a = project(-220, floorY, gz);
        const b = project(220, floorY, gz);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.restore();

      // 2. Central Z-Spine Datum Axis
      const spA = project(0, 0, -340);
      const spB = project(0, 0, 345);
      ctx.save();
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = 'rgba(232, 150, 36, 0.35)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(spA.x, spA.y);
      ctx.lineTo(spB.x, spB.y);
      ctx.stroke();
      ctx.restore();

      // Spawn 3D ADU beams
      if (!st.frozen) {
        st.spawnTimer += simDt;
        const spawnInterval = st.mode === 'nominal' ? 0.52 : 0.40;
        if (st.spawnTimer >= spawnInterval) {
          st.spawnTimer = 0;
          const idx = Math.floor(Math.random() * 3);
          const isHostile =
            st.mode === 'suricata'
              ? Math.random() < 0.58
              : st.mode === 'mimicry'
                ? Math.random() < 0.65
                : st.mode === 'surgical'
                  ? Math.random() < 0.62
                  : false;
          st.beams.push({
            z: -340,
            x: (Math.random() - 0.5) * 68,
            y: (Math.random() - 0.5) * 38,
            vx: 0,
            vy: 0,
            speed: isHostile ? 185 : 155,
            hostile: isHostile,
            targetIedIdx: idx,
            deflected: false,
            interceptedAtP5: false,
            alpha: 1,
            fcTag: isHostile ? (st.mode === 'mimicry' ? 'IR5:4500' : 'FC06') : idx === 0 ? 'FC04' : 'FC03',
          });
        }
      }

      for (let i = 0; i < 6; i++) {
        st.planeFlash[i] = Math.max(0, st.planeFlash[i] - rawDt * 1.8);
        const isActive = PLANES[i].id === st.hoveredPlaneId || PLANES[i].id === st.pinnedPlaneId;
        const targetLift = PLANES[i].id === st.hoveredPlaneId ? 14 : isActive ? 7 : 0;
        st.hoverLift[i] += (targetLift - st.hoverLift[i]) * Math.min(1, rawDt * 10);
      }

      // 3. Downstream 3D Wireframe IED Monoliths (pushed back cleanly to z=345)
      const iedLabels: Array<{ x: number; y: number; label: string; ip: string }> = [];
      for (const m of IED_MONOLITHS) {
        const bw = 28;
        const bh = 46;
        const bd = 16;
        const front = [
          project(m.x - bw, m.y - bh, m.z - bd),
          project(m.x + bw, m.y - bh, m.z - bd),
          project(m.x + bw, m.y + bh, m.z - bd),
          project(m.x - bw, m.y + bh, m.z - bd),
        ];
        const back = [
          project(m.x - bw, m.y - bh, m.z + bd),
          project(m.x + bw, m.y - bh, m.z + bd),
          project(m.x + bw, m.y + bh, m.z + bd),
          project(m.x - bw, m.y + bh, m.z + bd),
        ];
        ctx.strokeStyle = 'rgba(236, 235, 230, 0.30)';
        ctx.lineWidth = 1;
        for (let c = 0; c < 4; c++) {
          ctx.beginPath();
          ctx.moveTo(front[c].x, front[c].y);
          ctx.lineTo(back[c].x, back[c].y);
          ctx.stroke();
        }
        drawPoly(back, 'rgba(236, 235, 230, 0.22)', 'rgba(18, 20, 26, 0.65)', 1);
        drawPoly(front, 'rgba(236, 235, 230, 0.55)', 'rgba(22, 26, 34, 0.88)', 1.15);

        const ledL = project(m.x - 14, m.y - bh + 10, m.z - bd);
        const ledR = project(m.x + 14, m.y - bh + 10, m.z - bd);
        ctx.strokeStyle = '#22C55E';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ledL.x, ledL.y);
        ctx.lineTo(ledR.x, ledR.y);
        ctx.stroke();

        const top = project(m.x, m.y - bh - 12, m.z);
        iedLabels.push({ x: top.x, y: top.y, label: m.label, ip: m.ip });
      }

      // 4. Machined 3D Inspection Slabs with Fly-In Intro & Etched Layer Schematics
      const nextQuads: Array<{ id: string; cz: number; quad: Pt2[] }> = [];
      const sortedPlanes = PLANES.map((p, idx) => {
        const localT = Math.max(0, Math.min(1, (st.introT - idx * 0.085) / 0.55));
        const pEase = 1 - Math.pow(1 - localT, 3);
        const flyZ = -260 * (1 - pEase);
        const flyY = 70 * (1 - pEase);
        const pz = p.z * zSpread + flyZ;
        if (localT >= 0.99 && !st.introRingFired[idx]) {
          st.introRingFired[idx] = true;
          st.planeFlash[idx] = 0.85;
          st.rings.push({
            x: 0,
            y: 0,
            z: pz,
            size: 26,
            alpha: 0.72,
            color: idx === 4 ? '#EF4444' : idx === 5 ? '#22C55E' : '#E89624',
          });
        }
        return {
          spec: p,
          idx,
          pz,
          flyY,
          pAlpha: pEase,
          center: project(0, -st.hoverLift[idx] + flyY, pz),
        };
      }).sort((a, b) => b.center.cz - a.center.cz);

      for (const { spec, idx, pz, flyY, pAlpha } of sortedPlanes) {
        if (pAlpha <= 0.01) continue;
        const hw = spec.w * 0.5;
        const hh = spec.h * 0.5;
        const yOff = -st.hoverLift[idx] + flyY;
        const slabThick = 6;

        const front = [
          project(-hw, -hh + yOff, pz),
          project(hw, -hh + yOff, pz),
          project(hw, hh + yOff, pz),
          project(-hw, hh + yOff, pz),
        ];
        const back = [
          project(-hw, -hh + yOff, pz + slabThick),
          project(hw, -hh + yOff, pz + slabThick),
          project(hw, hh + yOff, pz + slabThick),
          project(-hw, hh + yOff, pz + slabThick),
        ];

        nextQuads.push({ id: spec.id, cz: project(0, yOff, pz).cz, quad: front });

        const isHovered = spec.id === st.hoveredPlaneId;
        const isPinned = spec.id === st.pinnedPlaneId;
        const isP1Resync = spec.id === 'p1' && st.mode === 'suricata';
        const isP5Alert = spec.id === 'p5' && st.mode === 'mimicry';
        const isP6Gate = spec.id === 'p6' && st.mode === 'surgical';
        const flash = st.planeFlash[idx];

        let strokeColor = `rgba(236, 235, 230, ${0.38 + flash * 0.3})`;
        let fillColor = `rgba(18, 22, 30, ${0.28 + flash * 0.14})`;
        let accentHex = '#CBD5E1';

        if (isP1Resync) {
          strokeColor = `rgba(232, 150, 36, ${0.9 + flash * 0.1})`;
          fillColor = `rgba(232, 150, 36, ${0.13 + flash * 0.1})`;
          accentHex = '#FBBF24';
        } else if (isP5Alert) {
          strokeColor = `rgba(239, 68, 68, ${0.88 + flash * 0.12})`;
          fillColor = `rgba(239, 68, 68, ${0.11 + flash * 0.12})`;
          accentHex = '#FF6B6B';
        } else if (isP6Gate) {
          strokeColor = `rgba(34, 197, 94, ${0.88 + flash * 0.12})`;
          fillColor = `rgba(34, 197, 94, ${0.10 + flash * 0.12})`;
          accentHex = '#4ADE80';
        } else if (isHovered || isPinned) {
          strokeColor = isHovered ? 'rgba(251, 191, 36, 0.98)' : 'rgba(232, 150, 36, 0.9)';
          fillColor = `rgba(232, 150, 36, ${isHovered ? 0.13 : 0.08})`;
          accentHex = '#FBBF24';
        }

        ctx.save();
        ctx.globalAlpha = pAlpha;

        // Back bevel face + connecting thickness struts
        drawPoly(back, 'rgba(236,235,230,0.12)', 'rgba(8,10,14,0.35)', 0.7);
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 0.8;
        for (let c = 0; c < 4; c++) {
          ctx.beginPath();
          ctx.moveTo(front[c].x, front[c].y);
          ctx.lineTo(back[c].x, back[c].y);
          ctx.stroke();
        }
        drawPoly(front, strokeColor, fillColor, isHovered || isPinned || isP5Alert || isP6Gate ? 1.8 : 1.1);

        // Layer-Specific Etched Internal Schematic
        ctx.save();
        ctx.strokeStyle = isP5Alert
          ? 'rgba(239, 68, 68, 0.34)'
          : isP6Gate
            ? 'rgba(34, 197, 94, 0.34)'
            : isHovered || isPinned
              ? 'rgba(232, 150, 36, 0.32)'
              : 'rgba(236, 235, 230, 0.14)';
        ctx.lineWidth = 0.95;

        if (spec.id === 'p1') {
          for (let r = -1; r <= 1; r++) {
            const pA = project(-52, r * 24 + yOff, pz);
            const pB = project(-10, r * 24 + yOff, pz);
            const pC = project(12, r * 24 + yOff, pz);
            const pD = project(52, r * 24 + yOff, pz);
            ctx.beginPath(); ctx.moveTo(pA.x, pA.y); ctx.lineTo(pB.x, pB.y); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(pC.x, pC.y); ctx.lineTo(pD.x, pD.y); ctx.stroke();
          }
        } else if (spec.id === 'p2') {
          for (const bx of [-58, -26, 6, 38, 58]) {
            const t1 = project(bx, -26 + yOff, pz);
            const t2 = project(bx, 26 + yOff, pz);
            ctx.beginPath(); ctx.moveTo(t1.x, t1.y); ctx.lineTo(t2.x, t2.y); ctx.stroke();
          }
        } else if (spec.id === 'p3') {
          for (let gx = -1; gx <= 1; gx++) {
            const a = project(gx * 42, -38 + yOff, pz);
            const b = project(gx * 42, 38 + yOff, pz);
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
          for (let gy = -1; gy <= 1; gy++) {
            const a = project(-64, gy * 24 + yOff, pz);
            const b = project(64, gy * 24 + yOff, pz);
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        } else if (spec.id === 'p4') {
          ctx.beginPath();
          for (let k = 0; k <= 24; k++) {
            const ang = (k / 24) * Math.PI * 2;
            const pt = project(Math.cos(ang) * 38, Math.sin(ang) * 26 + yOff, pz);
            if (k === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          }
          ctx.stroke();
        } else if (spec.id === 'p5') {
          ctx.beginPath();
          for (let k = -6; k <= 6; k++) {
            const x = k * 11;
            const y = Math.sin(k * 0.7 + st.tick * 2) * 18 + yOff;
            const pt = project(x, y, pz);
            if (k === -6) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          }
          ctx.stroke();
          if (isP5Alert) {
            const c = project(0, yOff, pz);
            const rad = 18 + Math.sin(st.tick * 5) * 3;
            ctx.strokeStyle = '#EF4444';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(c.x, c.y - rad);
            ctx.lineTo(c.x + rad, c.y);
            ctx.lineTo(c.x, c.y + rad);
            ctx.lineTo(c.x - rad, c.y);
            ctx.closePath();
            ctx.stroke();
          }
        } else if (spec.id === 'p6') {
          const midL = project(-hw + 14, yOff, pz);
          const midR = project(hw - 14, yOff, pz);
          ctx.beginPath(); ctx.moveTo(midL.x, midL.y); ctx.lineTo(midR.x, midR.y); ctx.stroke();
        }
        ctx.restore();

        // Crisp minimal micro-label directly at top-left corner of the 3D glass slab (no hanging wires!)
        const cornerPt = project(-hw + 8, -hh + 13 + yOff, pz);
        ctx.font = `${isHovered || isPinned ? '700' : '600'} 8.5px "JetBrains Mono", monospace`;
        ctx.fillStyle = accentHex;
        ctx.textAlign = 'left';
        ctx.fillText(spec.code, cornerPt.x, cornerPt.y);

        ctx.restore();
      }
      st.screenQuads = nextQuads;

      // 5. 3D Extruded Modbus ADU Prisms & Intersection Shock-Squares
      const nextBeams: BeamPacket[] = [];
      for (const b of st.beams) {
        const prevZ = b.z;
        if (!st.frozen) {
          b.z += b.speed * simDt;
          b.x += b.vx * simDt;
          b.y += b.vy * simDt;

          for (let i = 0; i < PLANES.length; i++) {
            const pz = PLANES[i].z * zSpread;
            if (prevZ < pz && b.z >= pz) {
              st.planeFlash[i] = 1;
              st.rings.push({
                x: b.x,
                y: b.y - st.hoverLift[i],
                z: pz,
                size: 5,
                alpha: 0.9,
                color: b.hostile ? (i >= 4 ? '#EF4444' : '#E89624') : '#22C55E',
              });
            }
          }

          if (b.hostile && st.mode === 'suricata' && !b.interceptedAtP5 && b.z >= PLANES[0].z * zSpread) {
            b.interceptedAtP5 = true;
            b.speed = 8;
            b.vx = (b.x >= 0 ? 1 : -1) * 145;
            b.vy = -75;
          }
          if (b.hostile && st.mode === 'mimicry' && !b.interceptedAtP5 && b.z >= PLANES[4].z * zSpread) {
            b.interceptedAtP5 = true;
            b.speed = 10;
            b.vx = (b.x >= 0 ? 1 : -1) * 145;
            b.vy = -80;
          }
          if (b.hostile && st.mode === 'surgical' && !b.deflected && b.z >= PLANES[5].z * zSpread) {
            b.deflected = true;
            b.speed = 6;
            b.vx = (b.x >= 0 ? 1 : -1) * 170;
            b.vy = 85;
          }
          if (b.interceptedAtP5 || b.deflected) b.alpha -= simDt * 1.9;
          if (!b.hostile && b.z > 160) {
            const tIed = IED_MONOLITHS[b.targetIedIdx];
            b.x += (tIed.x - b.x) * Math.min(1, simDt * 5);
            b.y += (tIed.y - b.y) * Math.min(1, simDt * 5);
          }
        }

        if (b.z > 348 || b.alpha <= 0) continue;

        const color = b.hostile ? '#FF4D4D' : st.mode === 'surgical' ? '#4ADE80' : '#F8FAFC';
        const head = project(b.x, b.y, b.z);
        const mid = project(b.x - b.vx * 0.04, b.y - b.vy * 0.04, b.z - 14);
        const tail = project(b.x - b.vx * 0.09, b.y - b.vy * 0.09, b.z - 32);

        // Extruded 3D ADU prism trail (MBAP | FC | DATA)
        ctx.save();
        ctx.globalAlpha = Math.max(0, b.alpha);
        ctx.strokeStyle = color;
        ctx.lineWidth = b.hostile ? 2.6 : 1.9;
        ctx.beginPath();
        ctx.moveTo(tail.x, tail.y);
        ctx.lineTo(mid.x, mid.y);
        ctx.stroke();

        ctx.lineWidth = b.hostile ? 4.2 : 3.0;
        ctx.beginPath();
        ctx.moveTo(mid.x, mid.y);
        ctx.lineTo(head.x, head.y);
        ctx.stroke();

        const sz = Math.max(3.5, 5.8 * head.scale * 0.85);
        ctx.fillStyle = color;
        ctx.fillRect(head.x - sz * 0.5, head.y - sz * 0.5, sz, sz);
        ctx.restore();

        nextBeams.push(b);
      }
      st.beams = nextBeams;

      // 3D intersection shock-squares on plane crossing
      const nextRings: IntersectionRing[] = [];
      for (const rg of st.rings) {
        if (!st.frozen) {
          rg.size += 38 * simDt;
          rg.alpha -= 1.8 * simDt;
        }
        if (rg.alpha <= 0) continue;
        const pts = [
          project(rg.x - rg.size, rg.y - rg.size, rg.z),
          project(rg.x + rg.size, rg.y - rg.size, rg.z),
          project(rg.x + rg.size, rg.y + rg.size, rg.z),
          project(rg.x - rg.size, rg.y + rg.size, rg.z),
        ];
        ctx.save();
        ctx.globalAlpha = Math.max(0, rg.alpha);
        drawPoly(pts, rg.color, undefined, 1.2);
        ctx.restore();
        nextRings.push(rg);
      }
      st.rings = nextRings;

      // 6. Clean IED Monolith tags only (zero hanging wires or diagonal sky leaders)
      for (const il of iedLabels) {
        ctx.save();
        ctx.font = '700 8.5px "JetBrains Mono", monospace';
        const tw = ctx.measureText(il.label).width;
        ctx.fillStyle = 'rgba(7,8,10,0.82)';
        ctx.fillRect(il.x - tw * 0.5 - 4, il.y - 10, tw + 8, 22);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ECEBE6';
        ctx.fillText(il.label, il.x, il.y - 1);
        ctx.font = '500 7.5px "JetBrains Mono", monospace';
        ctx.fillStyle = '#9CA0A8';
        ctx.fillText(il.ip, il.x, il.y + 9);
        ctx.restore();
      }
      ctx.textAlign = 'left';

      hudTimer += rawDt;
      if (hudTimer >= 0.14) {
        hudTimer = 0;
        setHudAngles({
          yaw: Math.round((yaw * 180) / Math.PI),
          pitch: Math.round((pitch * 180) / Math.PI),
        });
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const activePlaneId = hoveredPlaneId ?? pinnedPlaneId;
  const activePlane = PLANES.find((p) => p.id === activePlaneId) ?? PLANES[4];

  return (
    <div
      className={`relative w-full flex flex-col bg-[#07080A] overflow-hidden select-none ${
        fullScreen ? 'h-[100dvh] min-h-[540px]' : 'h-[540px] lg:h-[620px]'
      }`}
    >
      {/* Top Tactical HUD Bar — hidden in fullScreen hero for zero chrome clutter */}
      {!fullScreen && (
        <div className="relative z-10 px-4 sm:px-5 py-2.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3 font-mono text-[10px] tracking-[0.12em] text-[var(--text-secondary)] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`w-2 h-2 shrink-0 ${
                mode === 'mimicry'
                  ? 'bg-[#EF4444] animate-pulse'
                  : mode === 'surgical'
                    ? 'bg-[#22C55E]'
                    : 'bg-[#ECEBE6]'
              }`}
            />
            <span className="text-[var(--text-primary)] font-semibold uppercase truncate">
              3D PACKET SLICE // PORT 502
            </span>
          </div>

          <div className="flex items-center gap-3 tabular-nums shrink-0">
            <span className="hidden md:inline text-[var(--text-muted)]">
              YAW {hudAngles.yaw >= 0 ? `+${hudAngles.yaw}` : hudAngles.yaw}° · PITCH {hudAngles.pitch >= 0 ? `+${hudAngles.pitch}` : hudAngles.pitch}°
            </span>
            <span className="text-[#E89624] font-bold normal-case">62.7 µs</span>
            <button
              type="button"
              onClick={() => setFrozen((f) => !f)}
              className={`px-2 py-0.5 border text-[9px] font-bold uppercase tracking-[0.1em] cursor-pointer transition-colors ${
                frozen
                  ? 'border-[#E89624] bg-[#E89624] text-[#0A0B0D]'
                  : 'border-[var(--border-ui)] text-[var(--text-secondary)] hover:text-white'
              }`}
            >
              {frozen ? 'PLAY' : 'FREEZE'}
            </button>
            <button
              type="button"
              onClick={resetCamera}
              className="hidden sm:inline-block px-2 py-0.5 border border-[var(--border-ui)] text-[9px] uppercase tracking-[0.1em] text-[var(--text-secondary)] hover:text-white cursor-pointer"
            >
              RESET
            </button>
          </div>
        </div>
      )}

      {/* Interactive 3D Stage (Cursor Orbit + Hover Bullet-Time + Drag) */}
      <div
        ref={stageRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerLeave}
        className={`relative flex-1 min-h-0 w-full overflow-hidden ${
          isDragging ? 'cursor-grabbing' : hoveredPlaneId ? 'cursor-pointer' : 'cursor-grab'
        }`}
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full block"
        />

        {/* Plane Selector Rail — hidden in fullScreen hero to remove left clutter */}
        {!fullScreen && (
          <div className="hidden sm:flex absolute left-3.5 top-1/2 -translate-y-1/2 flex-col gap-px bg-[var(--border-ui)] border border-[var(--border-ui)] z-10">
            {PLANES.map((p) => {
              const active = p.id === activePlaneId;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPinnedPlaneId(p.id);
                  }}
                  className={`px-2 py-1.5 font-mono text-[9.5px] tracking-[0.1em] transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#E89624] text-[#0A0B0D] font-bold'
                      : 'bg-[#0A0B0D]/90 text-[#CBD5E1] hover:text-white'
                  }`}
                >
                  {p.code}
                </button>
              );
            })}
          </div>
        )}

        {/* Live Stage Inspection HUD Card — Plain English First, Optional Math */}
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute right-5 top-5 max-w-[290px] px-4 py-3 rounded-xl bg-[#0E1117]/75 backdrop-blur-xl border border-white/[0.12] shadow-[0_16px_40px_rgba(0,0,0,0.55)] space-y-1.5 z-10"
        >
          <div className="flex items-center justify-between gap-3 font-mono text-[9.5px]">
            <span className="text-[#E89624] font-bold tracking-[0.14em]">
              {activePlane.code} // {activePlane.shortName}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowMath((v) => !v);
              }}
              className="text-[#9CA0A8] hover:text-[#ECEBE6] underline bg-transparent border-0 p-0 cursor-pointer text-[9px] uppercase"
            >
              {showMath ? 'Plain' : 'View Math'}
            </button>
          </div>
          {showMath ? (
            <div className="font-mono space-y-1 text-[9.5px]">
              <div className="text-[#ECEBE6] font-bold">{activePlane.name}</div>
              <div className="text-[#ECEBE6] tabular-nums">
                p50 <span className="normal-case">{activePlane.latency}</span> · {activePlane.throughput}
              </div>
              <div className="text-[#9CA0A8] text-[9px]">{activePlane.rule}</div>
            </div>
          ) : (
            <p className="text-[12px] leading-snug text-[#ECEBE6]/90">
              {PLANE_PLAIN_ENGLISH[activePlane.id]}
            </p>
          )}
        </div>

        {/* Subtle interaction hint when non-fullscreen */}
        {!fullScreen && (
          <div className="hidden sm:block absolute left-3.5 bottom-1.5 font-mono text-[8.5px] tracking-[0.12em] uppercase text-[#5E636E] pointer-events-none z-10">
            SWEEP OR DRAG TO ORBIT · HOVER ANY SLAB
          </div>
        )}
      </div>

      {/* Centered Floating Glass Story Mode Pill Bar — outside stageRef so pointer capture never steals clicks */}
      {fullScreen && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute bottom-5 left-1/2 -translate-x-1/2 z-30 flex flex-wrap justify-center items-center gap-1 p-1.5 rounded-full bg-[#12151C]/75 backdrop-blur-2xl border border-white/[0.14] shadow-[0_18px_50px_rgba(0,0,0,0.7)] max-w-[calc(100vw-32px)]"
        >
          {(
            [
              { id: 'nominal', code: '01', label: 'Healthy Grid', color: '#ECEBE6' },
              { id: 'suricata', code: '02', label: 'Blind Suricata (#7612)', color: '#E89624' },
              { id: 'mimicry', code: '03', label: 'Fake Sensor Lie', color: '#EF4444' },
              { id: 'surgical', code: '04', label: 'Surgical Shield', color: '#22C55E' },
            ] as const
          ).map((item) => {
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setMode(item.id);
                }}
                className={`px-3.5 py-2 rounded-full font-mono text-[10px] tracking-[0.08em] uppercase transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap ${
                  active
                    ? 'bg-white/[0.14] text-white font-bold shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]'
                    : 'bg-transparent text-[#9CA0A8] hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: active ? item.color : 'rgba(255,255,255,0.22)' }}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Bottom Sharp 4-Story Switcher (non-fullscreen only) */}
      {!fullScreen && (
        <div className="relative z-10 grid grid-cols-2 lg:grid-cols-4 border-t border-[var(--border-subtle)] divide-x divide-y lg:divide-y-0 divide-[var(--border-subtle)] bg-[#0A0B0D] shrink-0">
          {(
            [
              { id: 'nominal', code: '01', label: 'HEALTHY GRID' },
              { id: 'suricata', code: '02', label: 'BLIND SURICATA (#7612)' },
              { id: 'mimicry', code: '03', label: 'FAKE SENSOR LIE' },
              { id: 'surgical', code: '04', label: 'SURGICAL SHIELD' },
            ] as const
          ).map((item) => {
            const active = mode === item.id;
            const accent =
              item.id === 'mimicry'
                ? '#EF4444'
                : item.id === 'suricata'
                  ? '#E89624'
                  : item.id === 'surgical'
                    ? '#22C55E'
                    : '#ECEBE6';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setMode(item.id)}
                style={{
                  boxShadow: active ? `inset 0 2px 0 0 ${accent}` : 'none',
                }}
                className={`px-3 sm:px-4 py-3 text-left font-mono text-[10px] tracking-[0.11em] uppercase transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#15181E] text-[#ECEBE6] font-bold'
                    : 'bg-transparent text-[#9CA0A8] hover:text-white hover:bg-[#0F1115]'
                }`}
              >
                <span className="opacity-60 mr-1.5">[{item.code}]</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
