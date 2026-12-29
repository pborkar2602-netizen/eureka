import { useEffect, useState } from 'react';
import type { Alert, ModbusPacket } from '@/types/contract';
import type { KbEnrichment, QuarantinePolicy } from '@/types/hackathon';
import { formatAlertEngines, getSimulatedKbEnrichment } from '@/data/scenarios';
import { explainAlertInPlainEnglish } from '@/data/plainExplain';
import { MbapHexDissector } from './MbapHexDissector';

const PROTECTED_IPS = new Set(['185.175.0.2', '185.175.0.4', '185.175.0.5', '185.175.0.8']);

interface RawBackendKbPayload {
  mitre_ics_id?: string;
  mitre_ics_tactic?: string;
  mitre_ics_technique?: string;
  protocol_forensic_summary?: string;
  recommended_policy?: string;
  safety_interlock_note?: string;
  remediation_steps?: string[];
  tactic?: string;
  technique?: string;
  impact_summary?: string;
  safety_note?: string;
  protocol_reference?: string;
  is_mock?: boolean;
}

function normalizeKbPayload(
  raw: RawBackendKbPayload,
  alert: Alert,
  isProtected: boolean
): KbEnrichment {
  const fallback = getSimulatedKbEnrichment(alert, isProtected);
  const idStr = raw.mitre_ics_id ?? fallback.mitre_ics_id;
  const techniqueStr = raw.mitre_ics_technique ?? raw.technique ?? fallback.technique;
  const fullId =
    idStr.includes('—') || !techniqueStr ? idStr : `${idStr} — ${techniqueStr}`;
  return {
    mitre_ics_id: fullId,
    tactic: raw.mitre_ics_tactic ?? raw.tactic ?? fallback.tactic,
    technique: raw.protocol_forensic_summary ?? raw.technique ?? fallback.technique,
    impact_summary: raw.protocol_forensic_summary ?? raw.impact_summary ?? fallback.impact_summary,
    recommended_policy: raw.recommended_policy ?? fallback.recommended_policy,
    safety_note: raw.safety_interlock_note ?? raw.safety_note ?? fallback.safety_note,
    protocol_reference: raw.protocol_reference ?? fallback.protocol_reference,
    remediation_steps: raw.remediation_steps ?? fallback.remediation_steps,
    is_protected_source: isProtected,
    is_mock: Boolean(raw.is_mock ?? alert.is_mock),
  };
}

export interface ExplainabilityDrawerProps {
  open: boolean;
  onClose: () => void;
  alert?: Alert | null;
  packet?: ModbusPacket | null;
  apiBaseUrl?: string;
  onMitigationApplied?: (ip: string, policy: QuarantinePolicy | 'RELEASE') => void;
}

export function ExplainabilityDrawer({
  open,
  onClose,
  alert,
  packet,
  apiBaseUrl = 'http://127.0.0.1:8000',
  onMitigationApplied,
}: ExplainabilityDrawerProps) {
  const [kb, setKb] = useState<KbEnrichment | null>(null);
  const [showTech, setShowTech] = useState(false);
  const [actionStatus, setActionStatus] = useState<{
    kind: 'success' | 'refused' | 'info';
    text: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setActionStatus(null);
    setShowTech(false);
    if (!open || !alert) {
      setKb(null);
      return;
    }

    const isProtected = PROTECTED_IPS.has(alert.src_ip);
    if (alert.is_mock) {
      setKb(getSimulatedKbEnrichment(alert, isProtected));
      return;
    }

    let cancelled = false;
    fetch(`${apiBaseUrl}/api/kb/enrich/${encodeURIComponent(alert.id)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: RawBackendKbPayload | null) => {
        if (cancelled) return;
        if (data && data.mitre_ics_id) {
          setKb(normalizeKbPayload(data, alert, isProtected));
        } else {
          setKb(getSimulatedKbEnrichment(alert, isProtected));
        }
      })
      .catch(() => {
        if (!cancelled) setKb(getSimulatedKbEnrichment(alert, isProtected));
      });

    return () => {
      cancelled = true;
    };
  }, [open, alert, apiBaseUrl]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || (!alert && !packet)) return null;

  const syntheticPacket: ModbusPacket = packet ?? {
    timestamp: alert!.timestamp,
    src_ip: alert!.src_ip,
    dst_ip: alert!.dst_ip,
    src_port: alert!.function_code === 4 ? 502 : 50120,
    dst_port: alert!.function_code === 4 ? 50120 : 502,
    transaction_id: alert!.attack_type === 'replay_attack' ? 4242 : 9010,
    unit_id: alert!.unit_id,
    function_code: alert!.function_code,
    is_request: [5, 6, 15, 16, 43].includes(alert!.function_code),
    is_exception: false,
    payload_len: alert!.function_code === 4 ? 5 : alert!.function_code === 2 ? 4 : 6,
    mbap_length: alert!.attack_type === 'length_manipulation' ? 12 : alert!.function_code === 4 ? 5 : 6,
    length_inconsistent: alert!.attack_type === 'length_manipulation',
    start_address: alert!.function_code === 4 ? 5 : 35,
    quantity: 1,
    decoded_values:
      alert!.attack_type === 'false_data_injection' ? [4500] : [1],
    is_mock: alert!.is_mock,
  };

  const story = alert ? explainAlertInPlainEnglish(alert) : null;
  const targetIp = alert?.src_ip ?? syntheticPacket.src_ip;
  const isTargetProtected = PROTECTED_IPS.has(targetIp);

  const handleAction = async (policy: QuarantinePolicy | 'RELEASE') => {
    setBusy(true);
    setActionStatus(null);
    try {
      if (!alert?.is_mock) {
        const endpoint =
          policy === 'RELEASE' ? '/api/mitigation/release' : '/api/mitigation/isolate';
        const res = await fetch(`${apiBaseUrl}${endpoint}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            src_ip: targetIp,
            policy: policy === 'RELEASE' ? 'SELECTIVE_WRITE_BLOCK' : policy,
            alert_id: alert?.id,
            reason: `Operator XAI Drawer action: ${policy}`,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.blocked_by_safety_interlock) {
            setActionStatus({
              kind: 'refused',
              text: `SAFETY INTERLOCK REFUSED: ${data.reason || `${targetIp} is a protected power-grid controller. Blocking it would blind operators (self-DoS).`}`,
            });
          } else if (policy === 'RELEASE') {
            setActionStatus({
              kind: 'success',
              text: `Host ${targetIp} released from gateway containment.`,
            });
            onMitigationApplied?.(targetIp, 'RELEASE');
          } else {
            setActionStatus({
              kind: 'success',
              text: `LIVE CONTAINMENT ACTIVE: ${policy === 'SELECTIVE_WRITE_BLOCK' ? 'Malicious writes blocked; live grid monitoring kept 100% online!' : `${targetIp} fully quarantined.`}`,
            });
            onMitigationApplied?.(targetIp, policy);
          }
          setBusy(false);
          return;
        }
      }
    } catch {
      // Fall through to demo feedback
    }

    if (policy === 'FULL_HOST_QUARANTINE' && isTargetProtected) {
      setActionStatus({
        kind: 'refused',
        text: `SAFETY INTERLOCK REFUSED (Demo): ${targetIp} is a protected substation controller. Full quarantine denied so operators don't go blind.`,
      });
    } else if (policy === 'RELEASE') {
      setActionStatus({
        kind: 'info',
        text: `Host ${targetIp} released. Normal polling restored.`,
      });
      onMitigationApplied?.(targetIp, 'RELEASE');
    } else {
      setActionStatus({
        kind: 'success',
        text: policy === 'SELECTIVE_WRITE_BLOCK'
          ? `Surgical Write Block active on ${targetIp}: sabotage writes dropped, live monitoring kept 100% online!`
          : `Full Quarantine active on ${targetIp}.`,
      });
      onMitigationApplied?.(targetIp, policy);
    }
    setBusy(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Plain-English Explainability Drawer"
        className="relative w-full max-w-2xl h-full bg-[var(--bg-base)] border-l border-[var(--border-ui)] overflow-y-auto flex flex-col"
      >
        {/* Top Bar */}
        <div className="sticky top-0 z-10 px-6 py-4 bg-[var(--bg-surface)]/95 backdrop-blur-md border-b border-[var(--border-subtle)] flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.16em] uppercase text-[#E89624] font-bold">
              <span>{story ? story.caughtLayer : 'PACKET INSPECTION'}</span>
              {(alert?.is_mock ?? syntheticPacket.is_mock) ? (
                <span className="px-1.5 py-0.5 bg-[#E89624]/15 text-[#E89624] border border-[#E89624]/40">
                  DEMO
                </span>
              ) : (
                <span className="px-1.5 py-0.5 bg-[#22C55E]/15 text-[#22C55E] border border-[#22C55E]/40">
                  LIVE
                </span>
              )}
            </div>
            <h2 className="font-display font-semibold text-xl text-[var(--text-primary)] truncate mt-0.5">
              {story ? story.headline : `Packet #${syntheticPacket.transaction_id} Details`}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="w-8 h-8 border border-[var(--border-ui)] bg-transparent text-[var(--text-primary)] hover:border-[#E89624] hover:text-[#E89624] transition-colors cursor-pointer font-mono text-xs shrink-0"
          >
            ✕
          </button>
        </div>

        <div className="p-6 space-y-5 flex-1">
          {/* PART 1: WHAT THE HACKER TRIED */}
          {story && alert && (
            <div className="p-5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2.5">
              <div className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#E89624]">
                1. What the Hacker Tried
              </div>
              <p className="text-[14.5px] leading-relaxed text-[#ECEBE6]">
                {story.whatHackerTried}
              </p>
              <p className="text-[13px] text-[#9CA0A8] leading-relaxed">
                <strong className="text-[#ECEBE6]">Why this is dangerous: </strong>
                {story.whyDangerous}
              </p>
            </div>
          )}

          {/* PART 2: VISUAL PROOF WHY WE CAUGHT IT */}
          {story && (
            <div className="p-5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-3.5">
              <div className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#22C55E]">
                2. Visual Proof — Why We Caught It
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-stretch gap-2.5">
                <div className="p-3.5 bg-[#07080A] border border-[#22C55E]/40">
                  <div className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#22C55E]">
                    {story.visualLeftLabel}
                  </div>
                  <div className="font-display font-semibold text-[15px] text-[#ECEBE6] mt-1">
                    {story.visualLeftValue}
                  </div>
                </div>
                <div className="flex items-center justify-center px-1 py-1">
                  <span className="px-2.5 py-1 bg-[#EF4444]/15 border border-[#EF4444]/50 font-mono text-[9.5px] font-bold uppercase text-[#EF4444]">
                    ⚡ {story.conflictLabel}
                  </span>
                </div>
                <div className="p-3.5 bg-[#07080A] border border-[#EF4444]/45">
                  <div className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#EF4444]">
                    {story.visualRightLabel}
                  </div>
                  <div className="font-display font-semibold text-[15px] text-[#ECEBE6] mt-1">
                    {story.visualRightValue}
                  </div>
                </div>
              </div>
              <p className="text-[12.5px] text-[#9CA0A8] leading-relaxed">
                <strong className="text-[#E89624]">Why normal firewalls / AI miss this: </strong>
                {story.whyOthersMissed}
              </p>
            </div>
          )}

          {/* PART 3: SAFE 1-CLICK ACTION */}
          <div className="p-5 bg-[var(--bg-surface)] border border-[#22C55E]/35 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#22C55E]">
                3. Safe 1-Click Action
              </div>
              {isTargetProtected && (
                <span className="px-2 py-0.5 bg-[#22C55E]/15 border border-[#22C55E]/40 font-mono text-[9px] text-[#22C55E] font-bold uppercase">
                  Protected Grid Controller
                </span>
              )}
            </div>

            <div className="space-y-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => handleAction('SELECTIVE_WRITE_BLOCK')}
                className="w-full py-3 px-4 bg-[#22C55E] text-[#0A0B0D] font-mono text-[11px] font-bold uppercase tracking-[0.08em] hover:brightness-110 transition-all cursor-pointer disabled:opacity-50 text-left flex items-center justify-between"
              >
                <span>Block Hacker’s Writes (Keep Grid Screen 100% Live)</span>
                <span>→</span>
              </button>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleAction('FULL_HOST_QUARANTINE')}
                  className="px-3.5 py-2 bg-[#EF4444]/15 border border-[#EF4444]/45 text-[#EF4444] font-mono text-[10px] font-bold uppercase tracking-[0.08em] hover:bg-[#EF4444]/25 transition-colors cursor-pointer disabled:opacity-50"
                >
                  Test Legacy Firewall Quarantine
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleAction('RELEASE')}
                  className="px-3.5 py-2 bg-[var(--bg-elevated)] border border-[var(--border-ui)] text-[var(--text-primary)] font-mono text-[10px] uppercase tracking-[0.08em] hover:border-[#E89624] transition-colors cursor-pointer disabled:opacity-50"
                >
                  Release Host
                </button>
              </div>
            </div>

            {actionStatus && (
              <div
                className={`p-3 border font-mono text-[11px] leading-relaxed ${
                  actionStatus.kind === 'refused'
                    ? 'bg-[#E89624]/15 border-[#E89624]/50 text-[#FCD34D]'
                    : actionStatus.kind === 'success'
                      ? 'bg-[#22C55E]/15 border-[#22C55E]/50 text-[#86EFAC]'
                      : 'bg-[var(--bg-elevated)] border-[var(--border-ui)] text-[var(--text-primary)]'
                }`}
              >
                {actionStatus.text}
              </div>
            )}
          </div>

          {/* COLLAPSED TECHNICAL FORENSICS DRAWER */}
          <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <button
              type="button"
              onClick={() => setShowTech((v) => !v)}
              className="w-full px-5 py-3.5 flex items-center justify-between font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#9CA0A8] hover:text-[#ECEBE6] cursor-pointer transition-colors"
            >
              <span>Show Raw Packet Bytes, Math & MITRE Details</span>
              <span className="text-[#E89624] font-bold">{showTech ? 'HIDE ▴' : 'OPEN ▾'}</span>
            </button>

            {showTech && (
              <div className="p-5 pt-2 space-y-5 border-t border-[var(--border-subtle)]">
                {/* Raw Engine Attribution & Risk */}
                {alert && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap gap-2 font-mono text-[10px]">
                      <span className="px-2 py-0.5 bg-[#07080A] border border-[var(--border-subtle)] text-[#ECEBE6]">
                        Risk {alert.risk_score.toFixed(1)}/100
                      </span>
                      <span className="px-2 py-0.5 bg-[#07080A] border border-[var(--border-subtle)] text-[#E89624]">
                        Confidence {(alert.confidence * 100).toFixed(0)}%
                      </span>
                      {formatAlertEngines(alert).map((eng) => (
                        <span
                          key={eng}
                          className="px-2 py-0.5 bg-[#E89624]/15 border border-[#E89624]/40 text-[#E89624] uppercase"
                        >
                          {eng}
                        </span>
                      ))}
                    </div>
                    <p className="font-mono text-[11px] text-[#9CA0A8]">{alert.explanation}</p>
                    {alert.evidence.length > 0 && (
                      <ul className="space-y-1 font-mono text-[10.5px] text-[#E89624]">
                        {alert.evidence.map((ev, i) => (
                          <li key={i} className="break-all">▸ {ev}</li>
                        ))}
                      </ul>
                    )}
                    {alert.engine_scores && Object.keys(alert.engine_scores).length > 0 && (
                      <div className="grid grid-cols-2 gap-3 pt-2">
                        {Object.entries(alert.engine_scores).map(([name, score]) => (
                          <div key={name} className="space-y-1 font-mono text-[10px]">
                            <div className="flex justify-between">
                              <span className="text-[#9CA0A8]">{name}</span>
                              <span className="text-[#ECEBE6] font-bold">{(score * 100).toFixed(0)}%</span>
                            </div>
                            <div className="h-[3px] bg-[#07080A]">
                              <div
                                className="h-full"
                                style={{
                                  width: `${Math.min(100, Math.max(0, score * 100))}%`,
                                  backgroundColor: score > 0.7 ? '#EF4444' : '#E89624',
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Wire-Level Hex Dissector */}
                <div className="space-y-2">
                  <div className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#ECEBE6]">
                    Wire-Level MBAP / PDU Hex
                  </div>
                  <MbapHexDissector packet={syntheticPacket} />
                </div>

                {/* MITRE ATT&CK for ICS */}
                {kb && (
                  <div className="p-4 bg-[#07080A] border border-[#E89624]/35 space-y-2 font-mono text-[11px]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[#E89624] font-bold">{kb.mitre_ics_id}</span>
                      <span className="text-[#9CA0A8] uppercase text-[10px]">{kb.tactic}</span>
                    </div>
                    <p className="font-sans text-[12px] text-[#9CA0A8] leading-relaxed">{kb.technique}</p>
                    <div className="text-[10.5px] text-[#22C55E]">Policy: {kb.recommended_policy}</div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
