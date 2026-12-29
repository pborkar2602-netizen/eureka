import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
  ReferenceArea,
} from 'recharts';
import type { TelemetryPoint } from '@/types/hackathon';

export interface CusumInvariantChartsProps {
  data: TelemetryPoint[];
  title?: string;
}

export function CusumInvariantCharts({ data, title }: CusumInvariantChartsProps) {
  const firstTransient = data.find((d) => d.isTransient)?.label;
  const lastTransient = [...data].reverse().find((d) => d.isTransient)?.label;
  const threshold = data[0]?.cusumThreshold ?? 15.0;

  const hasViolation = data.some((d) => d.isViolation);

  return (
    <div className="space-y-4">
      {title && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display font-semibold text-base text-[var(--text-primary)]">
            {title}
          </h3>
          <span
            className={`px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] border ${
              hasViolation
                ? 'bg-[#EF4444]/15 border-[#EF4444]/40 text-[#EF4444]'
                : 'bg-[#22C55E]/15 border-[#22C55E]/40 text-[#22C55E]'
            }`}
          >
            {hasViolation ? 'INVARIANT / DRIFT BREACH DETECTED' : 'WITHIN PHYSICAL ENVELOPE'}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left: Physical Register Invariant Envelope */}
        <div className="p-5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] min-w-0">
          <div className="flex items-start justify-between gap-2 mb-3">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#E89624] font-semibold">
                Layer 4 • Cross-Register Law
              </div>
              <div className="font-display font-semibold text-sm text-[var(--text-primary)] mt-0.5">
                IR[5] Value vs. Causal Safe Envelope
              </div>
            </div>
            <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
              [9,948, 12,085]
            </span>
          </div>

          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={data} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(236,235,230,0.14)" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: '#9CA0A8', fontFamily: 'JetBrains Mono' }}
                />
                <YAxis
                  domain={[3500, 13000]}
                  tick={{ fontSize: 10, fill: '#9CA0A8', fontFamily: 'JetBrains Mono' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0A0B0D',
                    border: '1px solid rgba(236,235,230,0.28)',
                    borderRadius: '0px',
                    fontFamily: 'JetBrains Mono',
                    fontSize: '11px',
                    color: '#ECEBE6',
                  }}
                />
                {firstTransient && lastTransient && (
                  <ReferenceArea
                    x1={firstTransient}
                    x2={lastTransient}
                    fill="#E89624"
                    fillOpacity={0.18}
                  />
                )}
                <ReferenceLine y={9948} stroke="#22C55E" strokeDasharray="4 4" label={{ value: 'Min Law', fill: '#22C55E', fontSize: 9, position: 'insideBottomRight' }} />
                <ReferenceLine y={12085} stroke="#22C55E" strokeDasharray="4 4" label={{ value: 'Max Law', fill: '#22C55E', fontSize: 9, position: 'insideTopRight' }} />
                <Area
                  type="monotone"
                  dataKey="expectedValue"
                  stroke="#9CA0A8"
                  strokeWidth={1.3}
                  strokeDasharray="3 3"
                  fill="rgba(156,160,168,0.10)"
                  name="Expected IR[5]"
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="actualValue"
                  stroke={hasViolation ? '#EF4444' : '#ECEBE6'}
                  strokeWidth={2.2}
                  isAnimationActive={false}
                  dot={(props) => {
                    const { cx, cy, payload } = props as { cx?: number; cy?: number; payload?: TelemetryPoint };
                    if (cx === undefined || cy === undefined) return <g key={`empty-${Math.random()}`} />;
                    return (
                      <circle
                        key={`pt-${payload?.step}`}
                        cx={cx}
                        cy={cy}
                        r={payload?.isViolation ? 4 : 2.2}
                        fill={payload?.isViolation ? '#EF4444' : payload?.isTransient ? '#E89624' : '#ECEBE6'}
                        stroke="#0A0B0D"
                        strokeWidth={1}
                      />
                    );
                  }}
                  name="Observed IR[5]"
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 font-mono text-[10px] text-[var(--text-muted)] flex flex-wrap gap-3">
            <span className="text-[#22C55E]">┄ Causal envelope (DI[5]=FALSE)</span>
            {firstTransient && <span className="text-[#E89624]">■ Benign -18.4σ transient</span>}
            {hasViolation && <span className="text-[#EF4444]">● Violation</span>}
          </div>
        </div>

        {/* Right: Two-Sided Huber-CUSUM Accumulator */}
        <div className="p-5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] min-w-0">
          <div className="flex items-start justify-between gap-2 mb-3">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#E89624] font-semibold">
                Layer 5 • Huber-Winsorized CUSUM
              </div>
              <div className="font-display font-semibold text-sm text-[var(--text-primary)] mt-0.5">
                Two-Sided max(S⁺, S⁻) vs. Threshold τ = {threshold.toFixed(1)}
              </div>
            </div>
            <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
              |z| ≤ 4.0σ · b = 1.5σ
            </span>
          </div>

          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={data} margin={{ top: 8, right: 12, left: -14, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(236,235,230,0.14)" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: '#9CA0A8', fontFamily: 'JetBrains Mono' }}
                />
                <YAxis
                  domain={[0, 28]}
                  tick={{ fontSize: 10, fill: '#9CA0A8', fontFamily: 'JetBrains Mono' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0A0B0D',
                    border: '1px solid rgba(236,235,230,0.28)',
                    borderRadius: '0px',
                    fontFamily: 'JetBrains Mono',
                    fontSize: '11px',
                    color: '#ECEBE6',
                  }}
                />
                {firstTransient && lastTransient && (
                  <ReferenceArea
                    x1={firstTransient}
                    x2={lastTransient}
                    fill="#E89624"
                    fillOpacity={0.18}
                  />
                )}
                <ReferenceLine
                  y={threshold}
                  stroke="#EF4444"
                  strokeWidth={1.6}
                  strokeDasharray="5 4"
                  label={{ value: `τ=${threshold.toFixed(1)}`, fill: '#EF4444', fontSize: 9, position: 'insideTopRight' }}
                />
                <Area
                  type="monotone"
                  dataKey="cusumPos"
                  stroke="#E89624"
                  strokeWidth={2.2}
                  fill="rgba(232,150,36,0.18)"
                  name="Huber-CUSUM max(S⁺, S⁻)"
                  isAnimationActive={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 font-mono text-[10px] text-[var(--text-muted)] flex flex-wrap gap-3">
            <span className="text-[#E89624]">━ Accumulator max(S⁺, S⁻)</span>
            <span className="text-[#EF4444]">┄ Alarm threshold τ = {threshold.toFixed(1)}</span>
            <span className="text-[#22C55E]">0 FA on benign switching</span>
          </div>
        </div>
      </div>
    </div>
  );
}
