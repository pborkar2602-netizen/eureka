import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import type { Alert } from '@/types/contract';
import type { UseStreamReturn } from '@/hooks/useStream';
import { CountUp } from '@/design/motion-kit';
import { CusumInvariantCharts } from '@/components/graphics/CusumInvariantCharts';
import { buildScenarioTelemetry, classifyAlertLayer } from '@/data/scenarios';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';

interface ConsoleOverviewProps {
  stream: UseStreamReturn;
  onInspectAlert?: (alert: Alert) => void;
}

export function ConsoleOverview({ stream, onInspectAlert }: ConsoleOverviewProps) {
  const { packets, alerts, packetsPerSecond, connectionState } = stream;

  const openAlertsCount = useMemo(() => {
    return alerts.filter((a) => a.status === 'open').length;
  }, [alerts]);

  const uniqueSourcesCount = useMemo(() => {
    return new Set(packets.map((p) => p.src_ip)).size;
  }, [packets]);

  const highestSeverity = useMemo(() => {
    if (alerts.length === 0) return 'NOMINAL';
    const severities = alerts.map((a) => a.severity.toLowerCase());
    if (severities.includes('critical')) return 'CRITICAL';
    if (severities.includes('high')) return 'HIGH';
    if (severities.includes('medium')) return 'MEDIUM';
    if (severities.includes('low')) return 'LOW';
    return 'NOMINAL';
  }, [alerts]);

  // Live 6-Layer Pipeline Fusion counts computed strictly from stream
  const layerCounts = useMemo(() => {
    const lengthBad = packets.filter((p) => p.length_inconsistent).length + alerts.filter((a) => classifyAlertLayer(a) === 'P1').length;
    const ruleHits = alerts.filter((a) => classifyAlertLayer(a) === 'P2').length;
    const fsmHits = alerts.filter((a) => classifyAlertLayer(a) === 'P3').length;
    const transportHits = alerts.filter((a) => classifyAlertLayer(a) === 'P4').length;
    const physicsHits = alerts.filter((a) => classifyAlertLayer(a) === 'P5').length;
    const isolated = alerts.filter((a) => a.status === 'isolated').length;
    return [
      { code: 'P1', label: 'TCP + MBAP', count: lengthBad, unit: 'DESYNC', active: lengthBad > 0 },
      { code: 'P2', label: 'RULES R1–R9', count: ruleHits, unit: 'ALERTS', active: ruleHits > 0 },
      { code: 'P3', label: 'STALL FSM', count: fsmHits, unit: 'ALERTS', active: fsmHits > 0 },
      { code: 'P4', label: 'L3/L4 RTT', count: transportHits, unit: 'ALERTS', active: transportHits > 0 },
      { code: 'P5', label: 'PHYS + CUSUM', count: physicsHits, unit: 'ALERTS', active: physicsHits > 0 },
      { code: 'P6', label: 'SURGICAL GATE', count: isolated, unit: 'BLOCKED', active: isolated > 0 },
    ];
  }, [packets, alerts]);

  const fcData = useMemo(() => {
    if (packets.length === 0) return [];
    const counts: Record<number, number> = {};
    for (const p of packets) {
      counts[p.function_code] = (counts[p.function_code] || 0) + 1;
    }
    return Object.entries(counts)
      .map(([fc, count]) => ({
        fc: `FC ${fc}`,
        count,
      }))
      .sort((a, b) => b.count - a.count);
  }, [packets]);

  const trafficSeries = useMemo(() => {
    if (packets.length === 0) return [];
    const recent = packets.slice(0, 20).reverse();
    return recent.map((p, idx) => ({
      idx: idx + 1,
      len: p.payload_len,
      time: new Date(p.timestamp * 1000).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
    }));
  }, [packets]);

  const previewTelemetry = useMemo(() => buildScenarioTelemetry('cusum_drift'), []);

  return (
    <div className="space-y-6 min-w-0">
      {/* Live Lab Quick-Launch Banner */}
      <div className="p-5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#E89624] font-bold">
            Live Verification & Attack Lab
          </div>
          <div className="font-display font-semibold text-base text-[var(--text-primary)] mt-0.5">
            Replay real substation PCAPs or test surgical containment.
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/console/lab"
            className="px-4 py-2 bg-[var(--text-primary)] text-[var(--bg-base)] font-mono text-[10.5px] font-bold uppercase tracking-[0.12em] no-underline hover:bg-[#E89624] hover:text-[#0A0B0D] transition-colors"
          >
            Open Live Lab →
          </Link>
          <Link
            to="/console/topology"
            className="px-4 py-2 bg-[var(--bg-elevated)] border border-[var(--border-ui)] text-[var(--text-primary)] font-mono text-[10.5px] uppercase tracking-[0.12em] no-underline hover:border-[#E89624] transition-colors"
          >
            Digital Twin
          </Link>
        </div>
      </div>

      {/* Live 6-Layer Pipeline Fusion Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 border border-[var(--border-subtle)] divide-y md:divide-y-0 md:divide-x divide-[var(--border-subtle)] bg-[#0A0B0D] font-mono">
        {layerCounts.map((lc) => (
          <div
            key={lc.code}
            className="px-4 py-3 flex flex-col justify-between gap-1 relative overflow-hidden"
          >
            <div className="flex items-center justify-between text-[9px] tracking-[0.14em] uppercase">
              <span className={lc.active ? 'text-[#E89624] font-bold' : 'text-[#5E636E]'}>
                {lc.code}
              </span>
              <span
                className={`w-1.5 h-1.5 ${
                  lc.active
                    ? lc.code === 'P6'
                      ? 'bg-[#22C55E] animate-pulse'
                      : 'bg-[#EF4444] animate-pulse'
                    : 'bg-[#22C55E]/60'
                }`}
              />
            </div>
            <div className="text-[10.5px] text-[#ECEBE6] font-semibold truncate">
              {lc.label}
            </div>
            <div className="text-[11px] tabular-nums flex items-baseline gap-1.5">
              <span className={lc.active ? (lc.code === 'P6' ? 'text-[#22C55E] font-bold' : 'text-[#EF4444] font-bold') : 'text-[#9CA0A8]'}>
                {lc.count}
              </span>
              <span className="text-[8.5px] text-[#5E636E]">{lc.unit}</span>
            </div>
          </div>
        ))}
      </div>

      {/* 1. KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-[var(--border-subtle)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-[10px] tracking-[0.14em] text-[var(--text-muted)] font-mono">
            <span>PACKET INGESTION</span>
            <span className="w-1.5 h-1.5 bg-[#E89624]" />
          </div>
          <div className="my-3">
            {packets.length > 0 ? (
              <div className="font-mono text-3xl font-bold text-[var(--text-primary)] tabular-nums">
                <CountUp value={Math.max(0, packetsPerSecond)} formatter={(v) => Math.max(0, v).toFixed(1)} />{' '}
                <span className="text-xs font-normal text-[var(--text-muted)]">p/s</span>
              </div>
            ) : (
              <div className="font-mono text-sm text-[var(--text-muted)] italic">
                {connectionState === 'connecting' ? 'Listening...' : 'No data yet'}
              </div>
            )}
          </div>
          <div className="font-mono text-[10.5px] text-[var(--text-muted)]">Sliding 5s window</div>
        </div>

        <div className="p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-[10px] tracking-[0.14em] text-[var(--text-muted)] font-mono">
            <span>OPEN ALERTS</span>
            <span
              className={`w-1.5 h-1.5 ${
                openAlertsCount > 0 ? 'bg-[#EF4444] animate-pulse' : 'bg-[#22C55E]'
              }`}
            />
          </div>
          <div className="my-3">
            {alerts.length > 0 ? (
              <div className="font-mono text-3xl font-bold text-[#EF4444] tabular-nums">
                <CountUp value={openAlertsCount} />
              </div>
            ) : (
              <div className="font-mono text-sm text-[var(--text-muted)] italic">
                {connectionState === 'connecting' ? 'Listening...' : 'No alerts yet'}
              </div>
            )}
          </div>
          <div className="font-mono text-[10.5px] text-[var(--text-muted)]">Active threat queue</div>
        </div>

        <div className="p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-[10px] tracking-[0.14em] text-[var(--text-muted)] font-mono">
            <span>ACTIVE SOURCES</span>
            <span className="w-1.5 h-1.5 bg-[#9CA0A8]" />
          </div>
          <div className="my-3">
            {packets.length > 0 ? (
              <div className="font-mono text-3xl font-bold text-[var(--text-primary)] tabular-nums">
                <CountUp value={uniqueSourcesCount} />
              </div>
            ) : (
              <div className="font-mono text-sm text-[var(--text-muted)] italic">
                {connectionState === 'connecting' ? 'Listening...' : 'No data yet'}
              </div>
            )}
          </div>
          <div className="font-mono text-[10.5px] text-[var(--text-muted)]">Distinct transmitting IPs</div>
        </div>

        <div className="p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-[10px] tracking-[0.14em] text-[var(--text-muted)] font-mono">
            <span>SECURITY POSTURE</span>
            <span
              className="w-1.5 h-1.5"
              style={{
                backgroundColor:
                  highestSeverity === 'CRITICAL'
                    ? '#EF4444'
                    : highestSeverity === 'HIGH'
                      ? '#F97316'
                      : highestSeverity === 'MEDIUM'
                        ? '#E89624'
                        : '#22C55E',
              }}
            />
          </div>
          <div className="my-3">
            <div
              className="font-mono text-2xl font-bold"
              style={{
                color:
                  highestSeverity === 'CRITICAL'
                    ? '#EF4444'
                    : highestSeverity === 'HIGH'
                      ? '#F97316'
                      : highestSeverity === 'MEDIUM'
                        ? '#E89624'
                        : '#22C55E',
              }}
            >
              {highestSeverity}
            </div>
          </div>
          <div className="font-mono text-[10.5px] text-[var(--text-muted)]">Highest queue severity</div>
        </div>
      </div>

      {/* 2. CHARTS SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 bg-[var(--bg-surface)] border border-[var(--border-subtle)] min-w-0">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold font-display">Packet Payload Trend (Bytes)</h3>
              <p className="font-mono text-xs text-[var(--text-muted)]">Recent live frames</p>
            </div>
            <span className="font-mono text-[10px] px-2 py-0.5 bg-[#22C55E]/15 text-[#22C55E] font-bold">
              LIVE
            </span>
          </div>

          <div className="h-56 w-full">
            {trafficSeries.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trafficSeries} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(236,235,230,0.14)" />
                  <XAxis dataKey="time" stroke="#9CA0A8" fontSize={10} tickLine={false} />
                  <YAxis stroke="#9CA0A8" fontSize={10} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0A0B0D',
                      borderColor: 'rgba(236,235,230,0.28)',
                      borderRadius: '0px',
                      fontFamily: 'JetBrains Mono',
                      fontSize: '11px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="len"
                    stroke="#ECEBE6"
                    strokeWidth={2}
                    fill="#ECEBE6"
                    fillOpacity={0.14}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center font-mono text-xs text-[var(--text-muted)] italic">
                Initializing packet feed...
              </div>
            )}
          </div>
        </div>

        <div className="p-6 bg-[var(--bg-surface)] border border-[var(--border-subtle)] min-w-0">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold font-display">Function Code Histogram</h3>
              <p className="font-mono text-xs text-[var(--text-muted)]">Observed command distribution</p>
            </div>
            <span className="font-mono text-[10px] px-2 py-0.5 bg-[#E89624]/15 text-[#E89624] font-bold">
              CENSUS
            </span>
          </div>

          <div className="h-56 w-full">
            {fcData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={fcData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(236,235,230,0.14)" />
                  <XAxis dataKey="fc" stroke="#9CA0A8" fontSize={10} tickLine={false} />
                  <YAxis stroke="#9CA0A8" fontSize={10} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0A0B0D',
                      borderColor: 'rgba(236,235,230,0.28)',
                      borderRadius: '0px',
                      fontFamily: 'JetBrains Mono',
                      fontSize: '11px',
                    }}
                  />
                  <Bar dataKey="count" fill="#E89624" isAnimationActive={false} minPointSize={3} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center font-mono text-xs text-[var(--text-muted)] italic">
                No function codes observed yet
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3. LATEST ALERTS STREAM */}
      <div className="p-6 bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold font-display">Recent Anomaly Queue</h3>
            <p className="font-mono text-xs text-[var(--text-muted)]">
              Click any alert to open the byte-level XAI Drawer
            </p>
          </div>
          <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
            Buffer: {alerts.length} / 200
          </span>
        </div>

        {alerts.length > 0 ? (
          <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)]">
            {alerts.slice(0, 5).map((al) => {
              const sevColor =
                al.severity === 'critical'
                  ? '#EF4444'
                  : al.severity === 'high'
                    ? '#F97316'
                    : al.severity === 'medium'
                      ? '#E89624'
                      : '#22C55E';

              return (
                <button
                  key={al.id}
                  type="button"
                  onClick={() => onInspectAlert?.(al)}
                  className="w-full p-3.5 bg-[var(--bg-elevated)] hover:bg-[#1A1E26] flex flex-col sm:flex-row sm:items-center justify-between gap-2 font-mono text-xs text-left cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="px-2 py-0.5 font-bold uppercase text-[10px] border"
                      style={{ color: sevColor, backgroundColor: `${sevColor}15`, borderColor: `${sevColor}40` }}
                    >
                      {al.severity}
                    </span>
                    <span className="font-semibold text-[var(--text-primary)]">
                      {al.attack_type.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <div className="flex items-center gap-4 text-[var(--text-muted)] text-[11px] tabular-nums">
                    <span>
                      {al.src_ip} → {al.dst_ip}
                    </span>
                    <span>Conf: {(al.confidence * 100).toFixed(0)}%</span>
                    <span>{new Date(al.timestamp * 1000).toLocaleTimeString()}</span>
                    {onInspectAlert && <span className="text-[#E89624] font-bold">XAI →</span>}
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="py-12 text-center font-mono text-xs text-[var(--text-muted)] italic border border-dashed border-[var(--border-subtle)]">
            {connectionState === 'connecting'
              ? 'Listening for incoming alert stream...'
              : 'No alerts triggered yet. System nominal.'}
          </div>
        )}
      </div>

      {/* Physical Invariant & Huber-CUSUM Reference */}
      <CusumInvariantCharts
        data={previewTelemetry}
        title="Huber-Winsorized CUSUM & Invariant Envelope (Reference Scenario)"
      />
    </div>
  );
}
