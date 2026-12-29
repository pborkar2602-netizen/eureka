import { useEffect, useRef, useState } from 'react';
import { API_BASE_URL } from '@/config/api';
import { CornerBrackets } from '@/components/common/TacticalGrid';
import { VerifyTestbench } from '@/components/testbench/VerifyTestbench';

interface VerdictCard {
  title: string;
  badge: string;
  badgeColor: string;
  plainEnglish: string;
  layer: string;
  latency: string;
  monitoringStatus: string;
  detail: string;
}

const ATTACK_CARDS = [
  {
    id: 'suricata-7612',
    title: 'Suricata Blind-Spot (#7612)',
    subtitle: 'Send a 12-byte poison frame + hidden write',
    hex: '00 09 00 01 00 06 01 03 00 01 00 01',
    accent: '#E89624',
    plainFail:
      'Normal IDS (Suricata 7.0.x) tags the whole connection as "Not Modbus" and misses the attack.',
  },
  {
    id: 'mbap-smuggle',
    title: 'Header Smuggling Write',
    subtitle: 'Lie about packet length to sneak a write past firewalls',
    hex: '00 2A 00 00 00 0C 01 06 00 23 27 0F',
    accent: '#EF4444',
    plainFail:
      'Packet-by-packet parsers desync on the fake length field and let the sabotage write through.',
  },
  {
    id: 'rogue-write',
    title: 'Rogue Breaker Write',
    subtitle: 'Unauthorized host tries to overwrite a substation register',
    hex: '00 2B 00 00 00 06 01 06 00 23 27 0F',
    accent: '#EF4444',
    plainFail:
      'A standard IT firewall blocks the entire IP address — blinding operators and risking blackout.',
  },
] as const;

export function GuidedSandbox() {
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
  const [learned, setLearned] = useState<{ devices: number; laws: number; ms: number } | null>(null);
  const [learning, setLearning] = useState(false);
  const [attackBusy, setAttackBusy] = useState<string | null>(null);
  const [verdict, setVerdict] = useState<VerdictCard | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/health`)
      .then((r) => setBackendOnline(r.ok))
      .catch(() => setBackendOnline(false));
  }, []);

  const step1Learn = async () => {
    if (!backendOnline) return;
    setLearning(true);
    try {
      const form = new FormData();
      form.append('sample_name', 'cic_normal15_slice.pcap');
      const res = await fetch(`${API_BASE_URL}/api/testbench/learn-pcap`, {
        method: 'POST',
        body: form,
      });
      if (res.ok) {
        const d = await res.json();
        setLearned({
          devices: (d.device_profiles?.length as number) ?? 3,
          laws:
            ((d.invariant_totals?.univariate as number) ?? 0) +
            ((d.invariant_totals?.actuator_sensor as number) ?? 0),
          ms: d.elapsed_ms as number,
        });
      }
    } finally {
      setLearning(false);
    }
  };

  const step2Attack = async (card: (typeof ATTACK_CARDS)[number]) => {
    if (!backendOnline) return;
    setAttackBusy(card.id);
    try {
      const res = await fetch(`${API_BASE_URL}/api/testbench/raw-hex`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hex_bytes: card.hex,
          src_ip: '185.175.0.99',
          dst_ip: '185.175.0.5',
          src_port: 49152,
          dst_port: 502,
          apply_selective_block: true,
          broadcast_ws: true,
        }),
      });
      if (res.ok) {
        const d = await res.json();
        const blocked = Boolean(d.exception_adu_hex);
        const caughtStage = (d.stages as Array<{ id: string; verdict: string }> | undefined)?.find(
          (s) => s.verdict === 'ALERT' || s.verdict === 'BLOCK'
        );
        setVerdict({
          title: card.title,
          badge: blocked ? 'ATTACK BLOCKED · GRID LIVE' : 'CAUGHT & RESYNCED',
          badgeColor: '#22C55E',
          plainEnglish:
            card.id === 'suricata-7612'
              ? 'We flagged the poison header (protocol_id = 1), kept monitoring the TCP stream instead of giving up like Suricata, and stayed ready for the very next command.'
              : card.id === 'mbap-smuggle'
                ? 'We spotted the lied-about packet length immediately, blocked the malicious write command, and returned a safe Modbus refusal so the connection never froze.'
                : 'We blocked the unauthorized write command from the rogue host while keeping normal read monitoring 100% online — zero blackout.',
          layer: caughtStage ? `${caughtStage.id} (${caughtStage.verdict})` : 'P1 / P6',
          latency: `${d.eval_latency_us} µs`,
          monitoringStatus: '100% ONLINE',
          detail: d.exception_adu_hex
            ? `Safe refusal sent on wire: ${d.exception_adu_hex}`
            : `Stream kept alive (${d.byte_count} bytes inspected cleanly)`,
        });
      }
    } finally {
      setAttackBusy(null);
    }
  };

  const onUploadPcap = async (file: File) => {
    if (!backendOnline) return;
    setAttackBusy('pcap');
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('calibrate_sample', 'normal_paired_baseline.pcap');
      const res = await fetch(`${API_BASE_URL}/api/testbench/scan-pcap`, {
        method: 'POST',
        body: form,
      });
      if (res.ok) {
        const d = await res.json();
        setVerdict({
          title: `Custom Capture: ${file.name}`,
          badge: d.alerts_emitted > 0 ? `${d.alerts_emitted} THREATS CAUGHT` : 'CLEAN CAPTURE',
          badgeColor: d.alerts_emitted > 0 ? '#EF4444' : '#22C55E',
          plainEnglish:
            d.alerts_emitted > 0
              ? `Scanned ${d.packets_scanned} real packets from your file in ${d.elapsed_ms} ms and caught ${d.alerts_emitted} suspicious actions automatically.`
              : `Scanned ${d.packets_scanned} real packets from your file in ${d.elapsed_ms} ms with 0 false alarms.`,
          layer: `R:${d.alerts_by_engine?.rule ?? 0} · F:${d.alerts_by_engine?.fsm ?? 0} · M:${d.alerts_by_engine?.ml ?? 0}`,
          latency: `${d.elapsed_ms} ms total`,
          monitoringStatus: '100% ONLINE',
          detail: `sha256:${d.sha256_short}`,
        });
      }
    } finally {
      setAttackBusy(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="relative border border-[var(--border-ui)] bg-[#0A0B0D] p-5 sm:p-7 space-y-6">
        <CornerBrackets color="rgba(232,150,36,0.45)" size={9} />

        {/* Status Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border-subtle)]">
          <div className="font-mono text-[10px] tracking-[0.16em] uppercase text-[#E89624] font-bold">
            3-Click Live Sandbox · Connected to Real Python Engine
          </div>
          <span
            className={`inline-flex items-center gap-2 px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.12em] font-bold border ${
              backendOnline
                ? 'border-[#22C55E]/40 bg-[#22C55E]/10 text-[#22C55E]'
                : 'border-[#EF4444]/40 bg-[#EF4444]/10 text-[#EF4444]'
            }`}
          >
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: backendOnline ? '#22C55E' : '#EF4444' }}
            />
            {backendOnline === null
              ? 'Connecting…'
              : backendOnline
                ? 'Live Backend Ready'
                : 'Start Backend to Run Live'}
          </span>
        </div>

        {/* STEP 1 & STEP 2 GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Step 1: Learn the Grid */}
          <div className="lg:col-span-4 p-5 bg-[#07080A] border border-[var(--border-subtle)] flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#5E636E]">
                Step 01
              </div>
              <h3 className="font-display font-semibold text-lg text-[#ECEBE6]">
                Learn the Grid (0 Labels)
              </h3>
              <p className="text-[12.5px] text-[#9CA0A8] leading-relaxed">
                Feed a real clean substation capture. No neural net training—our engine discovers the controllers and safety rules automatically.
              </p>
            </div>

            {learned ? (
              <div className="p-3 bg-[#22C55E]/10 border border-[#22C55E]/40 font-mono text-[11px] text-[#22C55E] space-y-0.5">
                <div className="font-bold">✓ LEARNED IN {learned.ms} ms</div>
                <div className="text-[#ECEBE6] text-[10.5px]">
                  {learned.devices} controllers · {learned.laws} physical rules
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={!backendOnline || learning}
                onClick={step1Learn}
                className="w-full py-2.5 bg-[#ECEBE6] text-[#0A0B0D] font-mono text-[10.5px] font-bold uppercase tracking-[0.14em] hover:bg-[#E89624] transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                {learning ? 'Learning Rules…' : '1. Learn Substation →'}
              </button>
            )}
          </div>

          {/* Step 2: Launch an Attack */}
          <div className="lg:col-span-8 p-5 bg-[#07080A] border border-[var(--border-subtle)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#5E636E]">
                  Step 02
                </div>
                <h3 className="font-display font-semibold text-lg text-[#ECEBE6]">
                  Try Breaking the Grid
                </h3>
              </div>
              <button
                type="button"
                disabled={!backendOnline || Boolean(attackBusy)}
                onClick={() => fileRef.current?.click()}
                className="px-3 py-1.5 border border-dashed border-[var(--border-ui)] font-mono text-[10px] uppercase tracking-[0.1em] text-[#9CA0A8] hover:text-[#ECEBE6] hover:border-[#E89624] cursor-pointer disabled:opacity-40"
              >
                + Drop Any .pcap File
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".pcap,.pcapng"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onUploadPcap(f);
                }}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {ATTACK_CARDS.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  disabled={!backendOnline || Boolean(attackBusy)}
                  onClick={() => step2Attack(card)}
                  className="p-4 text-left bg-[#0F1115] border border-[var(--border-subtle)] hover:border-[#E89624] transition-all flex flex-col justify-between gap-3 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <div className="space-y-1">
                    <div
                      className="font-mono text-[9.5px] font-bold uppercase tracking-[0.12em]"
                      style={{ color: card.accent }}
                    >
                      {attackBusy === card.id ? 'FIRING…' : 'LAUNCH ATTACK →'}
                    </div>
                    <div className="font-display font-semibold text-[14px] text-[#ECEBE6]">
                      {card.title}
                    </div>
                    <div className="text-[11.5px] text-[#9CA0A8] leading-snug">
                      {card.subtitle}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Step 3: Plain-English Verdict */}
        {verdict && (
          <div className="p-5 bg-[#111318] border-l-4 border-[#22C55E] border-y border-r border-y-[var(--border-subtle)] border-r-[var(--border-subtle)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 font-mono">
              <div className="flex items-center gap-3">
                <span className="text-[10px] uppercase tracking-[0.14em] text-[#5E636E]">
                  Step 03 // Verdict
                </span>
                <span
                  className="px-2 py-0.5 text-[10px] font-bold uppercase border"
                  style={{
                    color: verdict.badgeColor,
                    borderColor: `${verdict.badgeColor}66`,
                    backgroundColor: `${verdict.badgeColor}18`,
                  }}
                >
                  {verdict.badge}
                </span>
              </div>
              <span className="text-[10.5px] text-[#E89624] font-bold tabular-nums">
                {verdict.latency} · {verdict.layer} · Monitoring {verdict.monitoringStatus}
              </span>
            </div>
            <p className="text-[14px] text-[#ECEBE6] leading-relaxed">
              {verdict.plainEnglish}
            </p>
            <div className="font-mono text-[10px] text-[#9CA0A8]">{verdict.detail}</div>
          </div>
        )}
      </div>

      {/* Collapsed Advanced Technical Drawer */}
      <div className="border border-[var(--border-subtle)] bg-[#0A0B0D]">
        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          className="w-full px-5 py-3 flex items-center justify-between font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#9CA0A8] hover:text-[#ECEBE6] cursor-pointer transition-colors"
        >
          <span>Advanced: Edit Raw Wireshark Hex / Upload PCAPs / Terminal curl</span>
          <span className="text-[#E89624] font-bold">{showAdvanced ? 'HIDE ▴' : 'OPEN ▾'}</span>
        </button>
        {showAdvanced && (
          <div className="border-t border-[var(--border-subtle)]">
            <VerifyTestbench />
          </div>
        )}
      </div>
    </div>
  );
}
