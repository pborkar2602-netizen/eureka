import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Alert, ModbusPacket } from '@/types/contract';
import type {
  InterlockDemoResult,
  ScenarioId,
  ScenarioRunResult,
  TelemetryPoint,
} from '@/types/hackathon';
import {
  SCENARIO_MAP,
  buildScenarioTelemetry,
  simulateScenarioRun,
} from '@/data/scenarios';
import { explainAlertInPlainEnglish } from '@/data/plainExplain';
import { SubstationDigitalTwin } from '@/components/graphics/SubstationDigitalTwin';
import { RedTeamPacketForger } from '@/components/console/RedTeamPacketForger';
import { VerifyTestbench } from '@/components/testbench/VerifyTestbench';
import { API_BASE_URL } from '@/config/api';

export interface ConsoleAttackLabProps {
  onScenarioResult: (result: ScenarioRunResult) => void;
  onInspectAlert: (alert: Alert) => void;
  onInspectPacket: (packet: ModbusPacket) => void;
  apiBaseUrl?: string;
}

const PLAIN_MISSIONS: Array<{
  id: ScenarioId;
  num: string;
  title: string;
  summary: string;
  accent: string;
}> = [
  {
    id: 'adaptive_mimicry',
    num: '01',
    title: 'Fake Sensor Lie',
    summary: 'Hacker sends a normal-looking number (4,500) that disagrees with the real breaker switch.',
    accent: '#EF4444',
  },
  {
    id: 'cusum_drift',
    num: '02',
    title: 'Slow Stealth Drift',
    summary: 'Tiny voltage lie hidden inside normal noise—stays quiet until errors add up.',
    accent: '#E89624',
  },
  {
    id: 'tcp_ooo_evasion',
    num: '03',
    title: 'Packet Smuggling & Replay',
    summary: 'Lies about header length and repeats old commands to slip past simple firewalls.',
    accent: '#E89624',
  },
  {
    id: 'surgical_containment',
    num: '04',
    title: 'Firewall Blackout Trap',
    summary: 'Proves we block rogue writes while keeping live operator monitoring 100% online.',
    accent: '#22C55E',
  },
];

export function ConsoleAttackLab({
  onScenarioResult,
  onInspectAlert,
  onInspectPacket,
  apiBaseUrl = API_BASE_URL,
}: ConsoleAttackLabProps) {
  const [searchParams] = useSearchParams();
  const initialParam = searchParams.get('scenario') as ScenarioId | null;
  const initialId: ScenarioId =
    initialParam && SCENARIO_MAP[initialParam] ? initialParam : 'adaptive_mimicry';

  const [activeId, setActiveId] = useState<ScenarioId>(initialId);
  const [running, setRunning] = useState(false);
  const [telemetry, setTelemetry] = useState<TelemetryPoint[]>(() =>
    buildScenarioTelemetry(initialId)
  );
  const [lastResult, setLastResult] = useState<ScenarioRunResult | null>(null);
  const [writeBlockEnabled, setWriteBlockEnabled] = useState(true);
  const [interlockBanner, setInterlockBanner] = useState<InterlockDemoResult | null>(null);
  const [showCustomLab, setShowCustomLab] = useState(false);

  const runScenario = async (scenarioId: ScenarioId) => {
    setActiveId(scenarioId);
    setRunning(true);
    setInterlockBanner(null);

    const freshTelemetry = buildScenarioTelemetry(scenarioId);
    setTelemetry(freshTelemetry);

    let result: ScenarioRunResult | null = null;
    try {
      const res = await fetch(`${apiBaseUrl}/api/demo/scenario/${scenarioId}`, {
        method: 'POST',
      });
      if (res.ok) {
        const json = await res.json();
        result = {
          is_mock: false,
          scenario_id: scenarioId,
          packets: (json.packets as ModbusPacket[]) ?? [],
          alerts: (json.alerts as Alert[]) ?? [],
          telemetry: freshTelemetry,
          interlock_demo: (json.interlock_demo as InterlockDemoResult | null) ?? null,
        };
      }
    } catch {
      // Backend offline -> honest simulated demo fallback
    }

    if (!result) {
      result = simulateScenarioRun(scenarioId);
    }

    setLastResult(result);
    if (result.interlock_demo) {
      setInterlockBanner(result.interlock_demo);
      setWriteBlockEnabled(result.interlock_demo.applied_policy === 'SELECTIVE_WRITE_BLOCK');
    }
    onScenarioResult(result);
    setRunning(false);
  };

  useEffect(() => {
    if (!lastResult) {
      runScenario(initialId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const primaryAlert = lastResult?.alerts[0] ?? null;
  const primaryStory = primaryAlert ? explainAlertInPlainEnglish(primaryAlert) : null;

  return (
    <div className="space-y-6 min-w-0">
      {/* Clean Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#E89624] font-bold mb-1">
            INTERACTIVE DEMO
          </div>
          <h1 className="font-display font-semibold text-2xl sm:text-3xl tracking-[-0.03em] text-[var(--text-primary)]">
            Attack & Containment Lab
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Pick an attack below. Watch it hit the live substation on the left and read the plain-English verdict on the right.
          </p>
        </div>

        {lastResult && (
          <span
            className={`px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em] border ${
              lastResult.is_mock
                ? 'bg-[#E89624]/15 border-[#E89624]/50 text-[#E89624]'
                : 'bg-[#22C55E]/15 border-[#22C55E]/50 text-[#22C55E]'
            }`}
          >
            {lastResult.is_mock ? 'DEMO MODE' : 'LIVE PYTHON ENGINE'}
          </span>
        )}
      </div>

      {/* 4 Plain-English Mission Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 border border-[var(--border-subtle)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)] bg-[var(--bg-surface)]">
        {PLAIN_MISSIONS.map((m) => {
          const isSelected = m.id === activeId;
          return (
            <button
              key={m.id}
              type="button"
              disabled={running}
              onClick={() => runScenario(m.id)}
              style={{ boxShadow: isSelected ? `inset 0 -2px 0 0 ${m.accent}` : 'none' }}
              className={`p-5 text-left transition-colors cursor-pointer flex flex-col justify-between gap-3 ${
                isSelected ? 'bg-[var(--bg-elevated)]' : 'hover:bg-[var(--bg-elevated)]/50'
              }`}
            >
              <div className="space-y-1.5">
                <div className="font-mono text-[10px] font-bold tracking-[0.14em]" style={{ color: m.accent }}>
                  ATTACK {m.num}
                </div>
                <div className="font-display font-semibold text-[15px] text-[var(--text-primary)]">
                  {m.title}
                </div>
                <p className="text-[12px] text-[var(--text-secondary)] leading-relaxed">
                  {m.summary}
                </p>
              </div>
              <div className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#ECEBE6]">
                {running && isSelected ? 'RUNNING…' : 'LAUNCH →'}
              </div>
            </button>
          );
        })}
      </div>

      {/* Center 2-Column Split: Digital Twin (Left) + Plain-English Verdict (Right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-7 min-w-0">
          <SubstationDigitalTwin
            compact
            activeScenario={lastResult?.scenario_id ?? activeId}
            writeBlockEnabled={writeBlockEnabled}
            onToggleWriteBlock={() => setWriteBlockEnabled((p) => !p)}
            onInjectAttack={(id) => runScenario(id ?? activeId)}
          />
        </div>

        {/* Right: Plain-English Live Verdict Card */}
        <div className="xl:col-span-5 p-6 bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex flex-col justify-between gap-5">
          {primaryAlert && primaryStory ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.14em]">
                <span className="text-[#22C55E] font-bold">● THREAT CAUGHT</span>
                <span className="text-[#9CA0A8]">{primaryStory.caughtLayer}</span>
              </div>

              <h2 className="font-display font-semibold text-xl text-[var(--text-primary)]">
                {primaryStory.headline}
              </h2>

              <p className="text-[13.5px] text-[var(--text-secondary)] leading-relaxed">
                {primaryStory.whatHackerTried}
              </p>

              {/* 2-Box Contradiction Proof */}
              <div className="space-y-2 bg-[#07080A] border border-[var(--border-subtle)] p-4">
                <div className="p-2.5 bg-[#0F1115] border border-[#22C55E]/35">
                  <div className="font-mono text-[9px] uppercase text-[#22C55E]">{primaryStory.visualLeftLabel}</div>
                  <div className="font-display font-semibold text-[13.5px] text-[#ECEBE6]">{primaryStory.visualLeftValue}</div>
                </div>
                <div className="text-center font-mono text-[9.5px] font-bold text-[#EF4444]">
                  ⚡ {primaryStory.conflictLabel} ⚡
                </div>
                <div className="p-2.5 bg-[#0F1115] border border-[#EF4444]/40">
                  <div className="font-mono text-[9px] uppercase text-[#EF4444]">{primaryStory.visualRightLabel}</div>
                  <div className="font-display font-semibold text-[13.5px] text-[#ECEBE6]">{primaryStory.visualRightValue}</div>
                </div>
              </div>

              <p className="text-[12.5px] text-[#9CA0A8]">
                <strong className="text-[#E89624]">Why normal firewalls missed it: </strong>
                {primaryStory.whyOthersMissed}
              </p>

              {interlockBanner && (
                <div className="p-3 bg-[#22C55E]/10 border border-[#22C55E]/40 text-[12px] text-[#86EFAC]">
                  <strong>Safety Interlock Verified:</strong> Refused blackout on protected controller{' '}
                  <code>{interlockBanner.protected_target_ip}</code> and blocked only malicious writes from{' '}
                  <code>{interlockBanner.rogue_host_ip}</code>.
                </div>
              )}
            </div>
          ) : (
            <div className="m-auto text-center space-y-2 py-12">
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#5E636E]">
                READY TO RUN
              </div>
              <p className="text-sm text-[#9CA0A8]">
                {interlockBanner
                  ? `Surgical gate blocked writes from ${interlockBanner.rogue_host_ip} while keeping live monitoring 100% online.`
                  : 'Click any attack card above to watch the plain-English verdict appear live.'}
              </p>
            </div>
          )}

          <div className="flex flex-wrap gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
            {primaryAlert && (
              <button
                type="button"
                onClick={() => onInspectAlert(primaryAlert)}
                className="flex-1 py-2.5 px-4 bg-[#E89624] text-[#0A0B0D] font-mono text-[10.5px] font-bold uppercase tracking-[0.12em] hover:brightness-110 cursor-pointer"
              >
                Inspect & Contain →
              </button>
            )}
            {lastResult?.packets[0] && (
              <button
                type="button"
                onClick={() => onInspectPacket(lastResult.packets[0])}
                className="py-2.5 px-4 border border-[var(--border-ui)] text-[var(--text-primary)] font-mono text-[10px] uppercase tracking-[0.1em] hover:border-[#E89624] cursor-pointer"
              >
                Raw Hex
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Single Clean Collapsed Drawer for Advanced Custom Packet & PCAP Testing */}
      <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <button
          type="button"
          onClick={() => setShowCustomLab((v) => !v)}
          className="w-full px-6 py-4 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.14em] text-[#ECEBE6] hover:bg-[var(--bg-elevated)]/60 cursor-pointer transition-colors"
        >
          <span>Test Your Own Packet or Upload .PCAP</span>
          <span className="text-[#E89624] font-bold">{showCustomLab ? 'HIDE ▴' : 'OPEN ▾'}</span>
        </button>

        {showCustomLab && (
          <div className="p-6 space-y-6 border-t border-[var(--border-subtle)]">
            <RedTeamPacketForger
              apiBaseUrl={apiBaseUrl}
              onInspectAlert={onInspectAlert}
              onPacketForged={(pkt, als, isMock) => {
                onScenarioResult({
                  is_mock: isMock,
                  scenario_id: activeId,
                  packets: [pkt],
                  alerts: als,
                  telemetry,
                  interlock_demo: null,
                });
              }}
            />
            <VerifyTestbench />
          </div>
        )}
      </div>
    </div>
  );
}
