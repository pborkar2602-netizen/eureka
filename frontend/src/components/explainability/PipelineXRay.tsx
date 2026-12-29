import { useState } from 'react';
import { PIPELINE_LAYERS } from '@/data/benchmarks';
import { StageMicroSchematic } from '@/components/graphics/StageMicroSchematic';

export function PipelineXRay() {
  const [activeId, setActiveId] = useState<string>(PIPELINE_LAYERS[4].id);
  const active = PIPELINE_LAYERS.find((l) => l.id === activeId) ?? PIPELINE_LAYERS[0];
  const totalBudget = PIPELINE_LAYERS.reduce((acc, l) => acc + l.latencyUsP50, 0);

  return (
    <div className="space-y-6">
      {/* 62.7 µs End-to-End Microsecond Budget Waterfall */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
          <span>
            ISOLATED STAGE <span className="normal-case">p50</span> BUDGET WATERFALL (PIPELINE END-TO-END: 62.7{' '}
            <span className="normal-case">µs</span>)
          </span>
          <span className="tabular-nums text-[#E89624]">
            SUM: {totalBudget.toFixed(1)} <span className="normal-case">µs</span>
          </span>
        </div>
        <div className="flex w-full h-[14px] border border-[var(--border-subtle)] bg-[#07080A] gap-px p-[1px]">
          {PIPELINE_LAYERS.map((layer) => {
            const pct = Math.max(4, (layer.latencyUsP50 / totalBudget) * 100);
            const selected = layer.id === activeId;
            return (
              <button
                key={layer.id}
                type="button"
                title={`${layer.stage}: ${layer.latencyUsP50} µs`}
                onClick={() => setActiveId(layer.id)}
                style={{
                  width: `${pct}%`,
                  backgroundColor: selected ? '#E89624' : layer.accentVar,
                  opacity: selected ? 1 : 0.42,
                }}
                className="h-full transition-all duration-300 cursor-pointer border-0 p-0"
              />
            );
          })}
        </div>
      </div>

      {/* Sharp 1px Ruled Stage Tabs */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 border border-[var(--border-subtle)] divide-y md:divide-y-0 md:divide-x divide-[var(--border-subtle)] bg-[var(--bg-surface)]">
        {PIPELINE_LAYERS.map((layer) => {
          const isSelected = layer.id === activeId;
          return (
            <button
              key={layer.id}
              type="button"
              onClick={() => setActiveId(layer.id)}
              style={{
                boxShadow: isSelected ? 'inset 0 -2px 0 0 #E89624' : 'none',
              }}
              className={`px-4 py-4 text-left transition-colors cursor-pointer bg-transparent ${
                isSelected
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]/60 hover:text-[var(--text-primary)]'
              }`}
            >
              <div
                className={`font-mono text-[9.5px] tracking-[0.16em] uppercase mb-1 ${
                  isSelected ? 'text-[#E89624] font-bold' : 'text-[var(--text-muted)]'
                }`}
              >
                {layer.stage.replace('STAGE ', 'P')}
              </div>
              <div className="font-display font-semibold text-[13px] leading-snug">
                {layer.shortTitle}
              </div>
              <div className="font-mono text-[10px] text-[var(--text-muted)] mt-1 tabular-nums">
                {layer.latencyUsP50} <span className="normal-case">µs</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Specification Sheet + Live Kinetic Micro-Schematic */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-5">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)] mb-1.5">
              {active.stage} // {Math.round(active.throughputPps).toLocaleString()} PKTS/S
            </div>
            <h3 className="font-display font-semibold text-[24px] sm:text-[28px] tracking-[-0.025em] text-[var(--text-primary)]">
              {active.title}
            </h3>
          </div>

          <p className="text-[14.5px] leading-[1.6] text-[var(--text-secondary)] max-w-[600px]">
            {active.summary}
          </p>

          <StageMicroSchematic stageId={active.id} />

          <div className="p-4 bg-[#07080A] border border-[var(--border-ui)] text-[#ECEBE6] font-mono text-xs overflow-x-auto">
            <div className="text-[9.5px] text-[#E89624] uppercase tracking-[0.18em] mb-1.5">
              FORMAL INVARIANT / RULE
            </div>
            <code>{active.formulaOrRule}</code>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-5">
          <div className="grid grid-cols-3 border border-[var(--border-subtle)] divide-x divide-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <div className="p-4">
              <div className="font-mono font-bold text-lg text-[var(--text-primary)] tabular-nums">
                {active.latencyUsP50} <span className="text-xs font-normal normal-case">µs</span>
              </div>
              <div className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[var(--text-muted)] mt-0.5">
                P50 LATENCY
              </div>
            </div>
            <div className="p-4">
              <div className="font-mono font-bold text-lg text-[var(--text-primary)] tabular-nums">
                {active.latencyUsP99} <span className="text-xs font-normal normal-case">µs</span>
              </div>
              <div className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[var(--text-muted)] mt-0.5">
                P99 TAIL
              </div>
            </div>
            <div className="p-4">
              <div className="font-mono font-bold text-lg text-[#E89624] tabular-nums">
                {(active.throughputPps / 1000).toFixed(1)}k/s
              </div>
              <div className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[var(--text-muted)] mt-0.5">
                SINGLE-CORE
              </div>
            </div>
          </div>

          <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <div className="p-5 space-y-2">
              <div className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-[#EF4444] font-bold">
                LEGACY BLINDSPOT
              </div>
              <p className="text-[13.5px] leading-[1.6] text-[var(--text-secondary)]">
                {active.traditionalGap}
              </p>
            </div>
            <div className="p-5 space-y-2">
              <div className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-[#22C55E] font-bold">
                DETERMINISTIC PROOF
              </div>
              <p className="text-[13.5px] leading-[1.6] text-[var(--text-secondary)]">
                {active.ourAdvantage}
              </p>
            </div>
            <div className="p-5 space-y-2">
              <div className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-[#E89624] font-bold">
                DEFENDS AGAINST
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {active.catches.map((item) => (
                  <span
                    key={item}
                    className="px-2 py-1 border border-[var(--border-subtle)] bg-[#0A0B0D] font-mono text-[10px] text-[#ECEBE6]"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
