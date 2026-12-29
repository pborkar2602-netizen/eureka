import { useState } from 'react';
import { SubstationDigitalTwin } from '@/components/graphics/SubstationDigitalTwin';
import type { QuarantinePolicy } from '@/types/hackathon';

const PROTECTED_ASSETS = [
  { ip: '185.175.0.2', role: 'SCADA Master / HMI', critical: 'Primary polling controller' },
  { ip: '185.175.0.5', role: 'Bus / Transformer IED', critical: 'DI[5] ↔ IR[5] coupled relay' },
  { ip: '185.175.0.8', role: 'Generation Protection IED', critical: 'DI[8] ↔ IR[8] sync protection' },
  { ip: '185.175.0.4', role: 'Feeder Switchgear IED', critical: 'HR[8] / IR[8] breaker RTU' },
];

export function ConsoleTopology() {
  const [writeBlockEnabled, setWriteBlockEnabled] = useState(true);
  const [activeAttack, setActiveAttack] = useState(false);
  const [log, setLog] = useState<Array<{ time: string; kind: 'ok' | 'refused'; msg: string }>>([]);

  const pushLog = (kind: 'ok' | 'refused', msg: string) => {
    setLog((prev) => [
      { time: new Date().toLocaleTimeString(), kind, msg },
      ...prev.slice(0, 9),
    ]);
  };

  const testQuarantine = async (ip: string, policy: QuarantinePolicy) => {
    try {
      const res = await fetch('http://127.0.0.1:8000/api/mitigation/isolate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ src_ip: ip, policy, reason: 'Digital Twin Safety Interlock test' }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.blocked_by_safety_interlock) {
          pushLog('refused', `LIVE INTERLOCK REFUSED ${policy} on ${ip}: ${data.reason || 'Protected OT Asset'}`);
          return;
        }
        pushLog('ok', `LIVE GATEWAY applied ${policy} on ${ip}`);
        return;
      }
    } catch {
      // Offline demo fallback
    }

    const isProtected = PROTECTED_ASSETS.some((a) => a.ip === ip);
    if (isProtected && policy === 'FULL_HOST_QUARANTINE') {
      pushLog('refused', `INTERLOCK REFUSED (Demo) FULL_HOST_QUARANTINE on ${ip} — self-DoS blackout prevented!`);
    } else {
      pushLog('ok', `Applied (Demo) ${policy} on ${ip} — ${policy === 'SELECTIVE_WRITE_BLOCK' ? 'writes dropped, reads alive' : 'host isolated'}`);
    }
  };

  return (
    <div className="space-y-6 min-w-0">
      <div>
        <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#E89624] font-bold mb-1">
          Interactive OT Topology
        </div>
        <h1 className="font-display font-semibold text-2xl sm:text-3xl tracking-[-0.03em] text-[var(--text-primary)]">
          Substation Digital Twin & Safety Interlock
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Inspect protected IEDs, visualize causal coupling links, and stress-test the inline surgical quarantine gateway.
        </p>
      </div>

      <SubstationDigitalTwin
        activeScenario={activeAttack ? 'adaptive_mimicry' : null}
        writeBlockEnabled={writeBlockEnabled}
        onToggleWriteBlock={() => setWriteBlockEnabled((p) => !p)}
        onInjectAttack={() => setActiveAttack((p) => !p)}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Protected Asset Matrix */}
        <div className="lg:col-span-7 bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--border-subtle)]">
            <h2 className="font-display font-semibold text-sm text-[var(--text-primary)]">
              Safety Interlock Protected Asset Registry
            </h2>
          </div>
          <div className="divide-y divide-[var(--border-subtle)]">
            {PROTECTED_ASSETS.map((asset) => (
              <div
                key={asset.ip}
                className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#E89624]">{asset.ip}</span>
                    <span className="font-display font-semibold text-sm text-[var(--text-primary)]">{asset.role}</span>
                  </div>
                  <div className="font-mono text-[10px] text-[var(--text-muted)] mt-0.5">{asset.critical}</div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => testQuarantine(asset.ip, 'FULL_HOST_QUARANTINE')}
                    className="px-3 py-1.5 bg-[#E89624]/15 border border-[#E89624]/50 text-[#FCD34D] font-mono text-[10px] font-bold uppercase tracking-[0.1em] hover:bg-[#E89624]/25 transition-colors cursor-pointer"
                  >
                    Test Full Block
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Interlock Audit Log */}
        <div className="lg:col-span-5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-sm text-[var(--text-primary)]">
              Gateway Interlock Audit Log
            </h2>
            <button
              type="button"
              onClick={() => testQuarantine('185.175.0.99', 'SELECTIVE_WRITE_BLOCK')}
              className="px-2.5 py-1 bg-[#22C55E]/15 border border-[#22C55E]/50 text-[#22C55E] font-mono text-[10px] font-bold uppercase tracking-[0.1em] cursor-pointer hover:bg-[#22C55E]/25 transition-colors"
            >
              Block Rogue .99
            </button>
          </div>
          {log.length === 0 ? (
            <p className="font-mono text-xs text-[var(--text-muted)] italic py-6 text-center">
              Click “Test Full Block” on any protected asset to verify the Safety Interlock refuses self-DoS quarantine.
            </p>
          ) : (
            <div className="space-y-2 max-h-[240px] overflow-y-auto">
              {log.map((entry, idx) => (
                <div
                  key={idx}
                  className={`p-3 border font-mono text-[11px] leading-relaxed ${
                    entry.kind === 'refused'
                      ? 'bg-[#E89624]/10 border-[#E89624]/45 text-[#FCD34D]'
                      : 'bg-[#22C55E]/10 border-[#22C55E]/45 text-[#86EFAC]'
                  }`}
                >
                  <span className="opacity-60 mr-2">[{entry.time}]</span>
                  {entry.msg}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
