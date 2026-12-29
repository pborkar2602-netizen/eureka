import { useState } from 'react';
import { CornerBrackets } from '@/components/common/TacticalGrid';

/**
 * Plain-English spotlight of the upstream bug filed in Suricata 7.0.x
 * (OISF Redmine #7612 + suricata-verify reproducer bug-7612-01).
 */
export function SuricataBugSpotlight() {
  const [step, setStep] = useState<'seg0' | 'seg1'>('seg1');

  return (
    <div className="relative border border-[#E89624]/40 bg-[#0A0B0D] p-6 sm:p-8 space-y-6">
      <CornerBrackets color="#E89624" size={10} />

      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 border border-[#E89624]/50 bg-[#E89624]/10 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#E89624]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#E89624] animate-pulse" />
            Upstream Vulnerability Reported · OISF Redmine #7612
          </div>
          <h3 className="font-display font-semibold text-xl sm:text-2xl tracking-[-0.02em] text-[#ECEBE6]">
            We found a 12-byte blind spot in Suricata 7.0.x — and engineered around it.
          </h3>
          <p className="text-[13.5px] leading-relaxed text-[#9CA0A8]">
            Suricata is one of the world’s most widely deployed network security tools. While fuzzing our own parser, we discovered a way a single junk frame permanently blinds Suricata’s Modbus detector for the rest of a power-grid connection—while real PLCs keep listening and execute the attack right behind it.
          </p>
        </div>

        <a
          href="https://redmine.openinfosecfoundation.org/issues/7612"
          target="_blank"
          rel="noopener noreferrer"
          className="px-4 py-2 border border-[#E89624] text-[#E89624] font-mono text-[10px] font-bold uppercase tracking-[0.14em] no-underline hover:bg-[#E89624] hover:text-[#0A0B0D] transition-colors shrink-0"
        >
          View Ticket #7612 ↗
        </a>
      </div>

      {/* Step Toggle */}
      <div className="flex flex-wrap gap-2 font-mono text-[10px] uppercase tracking-[0.12em]">
        <button
          type="button"
          onClick={() => setStep('seg0')}
          className={`px-3.5 py-2 border cursor-pointer transition-colors ${
            step === 'seg0'
              ? 'bg-[#E89624] text-[#0A0B0D] border-[#E89624] font-bold'
              : 'bg-[#111318] text-[#9CA0A8] border-[var(--border-subtle)] hover:text-[#ECEBE6]'
          }`}
        >
          Step 1: Send 12-Byte Poison Frame
        </button>
        <button
          type="button"
          onClick={() => setStep('seg1')}
          className={`px-3.5 py-2 border cursor-pointer transition-colors ${
            step === 'seg1'
              ? 'bg-[#EF4444] text-white border-[#EF4444] font-bold'
              : 'bg-[#111318] text-[#9CA0A8] border-[var(--border-subtle)] hover:text-[#ECEBE6]'
          }`}
        >
          Step 2: Send Hidden Write Command
        </button>
      </div>

      {/* Side-by-Side Plain English Visual Comparison */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono">
        {/* Suricata */}
        <div className="p-5 bg-[#07080A] border border-[#EF4444]/40 space-y-3">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em]">
            <span className="text-[#9CA0A8] font-bold">Suricata 7.0.x (Unpatched)</span>
            <span className="text-[#EF4444] font-bold">
              {step === 'seg0' ? 'PARSER DISABLED' : '0 ALERTS · BLIND'}
            </span>
          </div>
          <div className="p-3 bg-[#111318] border border-[var(--border-subtle)] text-[11px] text-[#ECEBE6] leading-relaxed font-sans">
            {step === 'seg0' ? (
              <>
                Sees one unexpected header flag (<code className="font-mono text-[#E89624]">protocol_id ≠ 0</code>).
                Its probe gives up and tags the entire TCP connection as <strong className="text-[#EF4444]">“Not Modbus.”</strong>
              </>
            ) : (
              <>
                Because it gave up on Step 1, it <strong className="text-[#EF4444]">ignores the malicious write command</strong> sent right after—emitting <strong className="text-[#EF4444]">0 Modbus events and 0 alerts</strong> while the PLC executes it.
              </>
            )}
          </div>
          <div className="text-[10px] text-[#5E636E]">
            Reproducer added to <span className="text-[#ECEBE6]">suricata-verify/tests/bug-7612-01</span>
          </div>
        </div>

        {/* Our Engine */}
        <div className="p-5 bg-[#07080A] border border-[#22C55E]/40 space-y-3">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em]">
            <span className="text-[#9CA0A8] font-bold">Modbus // IDS (P1 Resync)</span>
            <span className="text-[#22C55E] font-bold">
              {step === 'seg0' ? 'FLAGGED + RESYNCED' : 'WRITE CAUGHT & BLOCKED'}
            </span>
          </div>
          <div className="p-3 bg-[#111318] border border-[var(--border-subtle)] text-[11px] text-[#ECEBE6] leading-relaxed font-sans">
            {step === 'seg0' ? (
              <>
                Drops only the malformed 12-byte buffer, increments <code className="font-mono text-[#E89624]">skipped_bad_protocol_id</code>, and <strong className="text-[#22C55E]">keeps watching the next byte on the wire</strong>.
              </>
            ) : (
              <>
                Because <strong className="text-[#22C55E]">P1 never gives up on the stream</strong>, it decodes the trailing write command normally, fires the alert, and blocks it at the surgical gate.
              </>
            )}
          </div>
          <div className="text-[10px] text-[#22C55E]">
            Result: 100% flow visibility · Zero attacker blind spots
          </div>
        </div>
      </div>
    </div>
  );
}
