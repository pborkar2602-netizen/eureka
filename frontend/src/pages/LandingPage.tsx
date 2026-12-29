import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PacketSlice3D, type SliceMode } from '@/components/graphics/PacketSlice3D';
import { PhysicsLieSimulator } from '@/components/landing/PhysicsLieSimulator';
import { SuricataBugSpotlight } from '@/components/landing/SuricataBugSpotlight';
import { GuidedSandbox } from '@/components/landing/GuidedSandbox';
import { SurgicalContainmentDuel } from '@/components/graphics/SurgicalContainmentDuel';
import { ProvenanceModal } from '@/components/credibility/ProvenanceModal';
import { GridRuleRow } from '@/components/common/TacticalGrid';

export function LandingPage() {
  const [sliceMode, setSliceMode] = useState<SliceMode>('mimicry');
  const [provenanceOpen, setProvenanceOpen] = useState(false);
  const [provenanceKey, setProvenanceKey] = useState('canonical');
  const [scrollPct, setScrollPct] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setScrollPct(Math.max(0, Math.min(100, (window.scrollY / max) * 100)));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const openProvenance = (key = 'canonical') => {
    setProvenanceKey(key);
    setProvenanceOpen(true);
  };

  return (
    <div className="min-h-screen bg-[var(--bg-base)] text-[var(--text-primary)]">
      {/* Top razor-thin scroll progress rail */}
      <div className="fixed top-0 left-0 right-0 h-[2px] z-[60] pointer-events-none">
        <div className="h-full bg-[#E89624]" style={{ width: `${scrollPct}%` }} />
      </div>

      {/* ================================================================= */}
      {/* FULL-SCREEN INTERACTIVE 3D HERO (100vh, 60fps fly-in intro)       */}
      {/* ================================================================= */}
      <section id="hero" className="relative w-full bg-[#07080A] border-b border-[var(--border-subtle)] overflow-hidden">
        <PacketSlice3D mode={sliceMode} onModeChange={setSliceMode} fullScreen />

        {/* Compact, non-overlapping top-left HUD (pointer-events-none so 100% of 3D responds to cursor) */}
        <div className="pointer-events-none absolute top-6 left-6 sm:left-10 max-w-[380px] z-10 space-y-3">
          <div className="font-mono text-[9.5px] tracking-[0.2em] uppercase text-[#E89624] font-bold flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#E89624]" />
            Critical Infra Security · Port 502
          </div>
          <h1 className="font-display font-bold text-[clamp(1.65rem,2.6vw,2.35rem)] leading-[1.06] tracking-[-0.03em] text-[#ECEBE6]">
            Defend the power grid — without turning out the lights.
          </h1>
          <div className="flex flex-wrap items-center gap-2.5 pt-1 pointer-events-auto">
            <a
              href="#sandbox"
              className="px-4 py-2 rounded-full bg-[#ECEBE6] text-[#0A0B0D] font-mono text-[10px] font-bold uppercase tracking-[0.12em] no-underline hover:bg-[#E89624] transition-colors shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
            >
              Try Live Sandbox →
            </a>
            <Link
              to="/console"
              className="px-4 py-2 rounded-full border border-white/20 bg-[#0A0B0D]/55 backdrop-blur-md text-[#ECEBE6] font-mono text-[10px] font-bold uppercase tracking-[0.12em] no-underline hover:border-[#E89624] hover:text-[#E89624] transition-colors"
            >
              Open Console
            </Link>
          </div>
        </div>
      </section>

      {/* Main Content Container (4 crisp, non-OT-friendly beats) */}
      <div className="max-w-[1360px] mx-auto border-x border-[var(--border-subtle)]">
        {/* ================================================================= */}
        {/* BEAT 01 — THE STAKES (10-SECOND HOOK)                             */}
        {/* ================================================================= */}
        <section id="stakes" className="bg-[var(--bg-base)]">
          <div className="p-7 sm:p-10 lg:px-12 border-b border-[var(--border-subtle)] max-w-[820px] space-y-2.5">
            <div className="font-mono text-[10px] tracking-[0.18em] uppercase text-[#E89624] font-bold">
              01 // Why This Matters
            </div>
            <h2 className="font-display font-semibold text-[clamp(1.75rem,3.2vw,2.6rem)] tracking-[-0.03em]">
              An office firewall causes a blackout on a power grid.
            </h2>
            <p className="text-[14.5px] leading-relaxed text-[var(--text-secondary)]">
              Normal cybersecurity assumes you can lock down a laptop and reboot it later. Critical infrastructure doesn’t work that way.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <div className="p-7 sm:p-10 space-y-3">
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#9CA0A8]">
                Office IT Security
              </div>
              <div className="font-display font-semibold text-xl text-[var(--text-primary)]">
                “Suspicious IP? Block everything and reboot.”
              </div>
              <p className="text-[13.5px] text-[var(--text-secondary)] leading-relaxed">
                Encrypted traffic, modern logins, and dropping a connection for 5 minutes is just a minor annoyance.
              </p>
            </div>
            <div className="p-7 sm:p-10 space-y-3 bg-[#111318]">
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#EF4444] font-bold">
                Power Grid OT Security
              </div>
              <div className="font-display font-semibold text-xl text-[#ECEBE6]">
                “Block the controller = blind the operator = blackout.”
              </div>
              <p className="text-[13.5px] text-[#9CA0A8] leading-relaxed">
                Modbus TCP has <strong className="text-[#ECEBE6]">no passwords and no encryption</strong>. A fake sensor reading can damage a transformer while the screen says everything is fine.
              </p>
            </div>
          </div>
        </section>

        <GridRuleRow />

        {/* ================================================================= */}
        {/* BEAT 02 — TWO VISUAL "AHA!" STORIES                               */}
        {/* ================================================================= */}
        <section id="aha" className="bg-[var(--bg-base)]">
          <div className="p-7 sm:p-10 lg:px-12 border-b border-[var(--border-subtle)] max-w-[820px] space-y-2.5">
            <div className="font-mono text-[10px] tracking-[0.18em] uppercase text-[#E89624] font-bold">
              02 // How It Works (No PhD Required)
            </div>
            <h2 className="font-display font-semibold text-[clamp(1.75rem,3.2vw,2.6rem)] tracking-[-0.03em]">
              Two ideas that keep the grid safe.
            </h2>
          </div>

          <div className="p-6 sm:p-10 lg:px-12 space-y-8">
            <PhysicsLieSimulator />
            <SurgicalContainmentDuel />
          </div>
        </section>

        <GridRuleRow />

        {/* ================================================================= */}
        {/* BEAT 03 — CREDIBILITY WALL (BUG #7612 + REAL-WORLD SCALE)         */}
        {/* ================================================================= */}
        <section id="credibility" className="bg-[var(--bg-base)]">
          <div className="p-7 sm:p-10 lg:px-12 border-b border-[var(--border-subtle)] flex flex-wrap items-end justify-between gap-6">
            <div className="space-y-2.5 max-w-[740px]">
              <div className="font-mono text-[10px] tracking-[0.18em] uppercase text-[#22C55E] font-bold">
                03 // Real Proof — Not a Simulation
              </div>
              <h2 className="font-display font-semibold text-[clamp(1.75rem,3.2vw,2.6rem)] tracking-[-0.03em]">
                Verified on 310 real grid captures — and an upstream Suricata bug.
              </h2>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <button
                type="button"
                onClick={() => openProvenance('canonical')}
                className="px-4 py-2.5 bg-[var(--text-primary)] text-[var(--bg-base)] font-mono text-[10px] font-bold tracking-[0.14em] uppercase hover:bg-[#E89624] hover:text-[#0A0B0D] transition-colors cursor-pointer"
              >
                Inspect SHA-256 Proofs
              </button>
              <Link
                to="/benchmarks"
                className="px-4 py-2.5 border border-[var(--border-ui)] text-[var(--text-primary)] font-mono text-[10px] font-bold tracking-[0.14em] uppercase no-underline hover:border-[#E89624] hover:text-[#E89624] transition-colors"
              >
                Deep Benchmarks →
              </Link>
            </div>
          </div>

          <div className="p-6 sm:p-10 lg:px-12 space-y-6">
            <SuricataBugSpotlight />

            {/* Clean 4-Number Proof Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 border border-[var(--border-subtle)] divide-x divide-y lg:divide-y-0 divide-[var(--border-subtle)] bg-[#0A0B0D]">
              {[
                { num: '310', label: 'Real Industrial Captures', sub: '1.65M responses matched' },
                { num: '0.00', label: 'False Alarms / Hour', sub: 'Across 97,072 clean packets' },
                { num: '50 / 50', label: 'Wireshark Byte Match', sub: 'Verified vs. TShark 4.6.9' },
                { num: '99.85%', label: 'Compromised-HMI Recall', sub: 'Even when IP rules fail' },
              ].map((stat) => (
                <div key={stat.label} className="p-6">
                  <div className="font-mono font-bold text-2xl sm:text-3xl text-[#22C55E] tabular-nums">
                    {stat.num}
                  </div>
                  <div className="font-display font-semibold text-[14px] text-[#ECEBE6] mt-1">
                    {stat.label}
                  </div>
                  <div className="font-mono text-[10px] text-[#5E636E] mt-0.5">{stat.sub}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <GridRuleRow />

        {/* ================================================================= */}
        {/* BEAT 04 — 3-CLICK GUIDED LIVE SANDBOX                             */}
        {/* ================================================================= */}
        <section id="sandbox" className="bg-[var(--bg-base)]">
          <div className="p-7 sm:p-10 lg:px-12 border-b border-[var(--border-subtle)] flex flex-wrap items-end justify-between gap-6">
            <div className="space-y-2.5 max-w-[740px]">
              <div className="font-mono text-[10px] tracking-[0.18em] uppercase text-[#E89624] font-bold">
                04 // Try Breaking It Yourself
              </div>
              <h2 className="font-display font-semibold text-[clamp(1.75rem,3.2vw,2.6rem)] tracking-[-0.03em]">
                Three clicks. Real Python engine.
              </h2>
              <p className="text-[14px] text-[var(--text-secondary)]">
                No confusing menus. Learn a real substation with zero labels, launch an attack, and read the instant plain-English verdict.
              </p>
            </div>
            <Link
              to="/console/lab"
              className="px-4 py-2.5 border border-[var(--border-ui)] text-[var(--text-primary)] font-mono text-[10px] font-bold tracking-[0.14em] uppercase no-underline hover:border-[#E89624] hover:text-[#E89624] transition-colors shrink-0"
            >
              Full Attack Lab →
            </Link>
          </div>

          <div className="p-6 sm:p-10 lg:px-12">
            <GuidedSandbox />
          </div>
        </section>

        {/* Minimal Footer */}
        <footer className="border-t border-[var(--border-subtle)] px-7 sm:px-12 py-8 bg-[#07080A] flex flex-wrap items-center justify-between gap-4 font-mono text-[10px] uppercase tracking-[0.14em] text-[#5E636E]">
          <span>MODBUS // IDS — Physical-Aware Critical Infrastructure Defense</span>
          <div className="flex items-center gap-6">
            <Link to="/benchmarks" className="text-[#9CA0A8] hover:text-[#ECEBE6] no-underline">
              Benchmarks
            </Link>
            <Link to="/console" className="text-[#9CA0A8] hover:text-[#ECEBE6] no-underline">
              Live Console
            </Link>
            <a
              href="https://redmine.openinfosecfoundation.org/issues/7612"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#E89624] hover:underline no-underline"
            >
              OISF #7612 ↗
            </a>
          </div>
        </footer>
      </div>

      <ProvenanceModal
        open={provenanceOpen}
        onClose={() => setProvenanceOpen(false)}
        initialArtifactKey={provenanceKey}
      />
    </div>
  );
}
