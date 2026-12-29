import { useState } from 'react';
import type { Alert, ModbusPacket } from '@/types/contract';
import { formatAlertEngines } from '@/data/scenarios';
import { MbapHexDissector } from '@/components/explainability/MbapHexDissector';
import { CornerBrackets } from '@/components/common/TacticalGrid';

interface ForgeResponse {
  is_mock: boolean;
  gateway_allowed: boolean;
  gateway_action: string;
  exception_adu_hex: string | null;
  eval_latency_us: number;
  packet: ModbusPacket;
  alerts: Alert[];
}

export interface RedTeamPacketForgerProps {
  apiBaseUrl?: string;
  onPacketForged?: (packet: ModbusPacket, alerts: Alert[], isMock: boolean) => void;
  onInspectAlert?: (alert: Alert) => void;
}

export function RedTeamPacketForger({
  apiBaseUrl = 'http://127.0.0.1:8000',
  onPacketForged,
  onInspectAlert,
}: RedTeamPacketForgerProps) {
  const [direction, setDirection] = useState<'rogue' | 'hmi' | 'sensor'>('sensor');
  const [fc, setFc] = useState<number>(4);
  const [startAddr, setStartAddr] = useState<number>(5);
  const [regVal, setRegVal] = useState<number>(9840);
  const [di5State, setDi5State] = useState<boolean>(false);
  const [forgeMbap, setForgeMbap] = useState<boolean>(false);
  const [replayTid, setReplayTid] = useState<boolean>(false);
  const [busy, setBusy] = useState<boolean>(false);
  const [result, setResult] = useState<ForgeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const srcIp = direction === 'rogue' ? '185.175.0.99' : direction === 'hmi' ? '185.175.0.2' : '185.175.0.5';
  const dstIp = direction === 'sensor' ? '185.175.0.2' : '185.175.0.5';
  const isRequest = direction !== 'sensor';

  const sendForge = async (overrides?: Partial<{
    direction: 'rogue' | 'hmi' | 'sensor';
    fc: number;
    startAddr: number;
    regVal: number;
    di5State: boolean;
    forgeMbap: boolean;
    replayTid: boolean;
  }>) => {
    const d = overrides?.direction ?? direction;
    const f = overrides?.fc ?? fc;
    const sa = overrides?.startAddr ?? startAddr;
    const rv = overrides?.regVal ?? regVal;
    const di = overrides?.di5State ?? di5State;
    const fm = overrides?.forgeMbap ?? forgeMbap;
    const rt = overrides?.replayTid ?? replayTid;

    if (overrides) {
      if (overrides.direction !== undefined) setDirection(overrides.direction);
      if (overrides.fc !== undefined) setFc(overrides.fc);
      if (overrides.startAddr !== undefined) setStartAddr(overrides.startAddr);
      if (overrides.regVal !== undefined) setRegVal(overrides.regVal);
      if (overrides.di5State !== undefined) setDi5State(overrides.di5State);
      if (overrides.forgeMbap !== undefined) setForgeMbap(overrides.forgeMbap);
      if (overrides.replayTid !== undefined) setReplayTid(overrides.replayTid);
    }

    const reqBody = {
      src_ip: d === 'rogue' ? '185.175.0.99' : d === 'hmi' ? '185.175.0.2' : '185.175.0.5',
      dst_ip: d === 'sensor' ? '185.175.0.2' : '185.175.0.5',
      function_code: f,
      is_request: d !== 'sensor',
      start_address: sa,
      register_value: rv,
      di5_state: di,
      forged_mbap_length: fm ? 14 : null,
      replay_duplicate_tid: rt,
    };

    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`${apiBaseUrl}/api/forge/packet`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reqBody),
      });
      if (!res.ok) {
        setError(`Backend returned HTTP ${res.status}. Make sure uvicorn is running.`);
        setBusy(false);
        return;
      }
      const data = (await res.json()) as ForgeResponse;
      setResult(data);
      onPacketForged?.(data.packet, data.alerts, data.is_mock);
    } catch {
      setError(`Live FastAPI unreachable at ${apiBaseUrl}. Packet Forger executes real Python logic.`);
    }
    setBusy(false);
  };

  return (
    <div className="relative bg-[#0B0D10] border border-[var(--border-ui)] text-[#ECEBE6]">
      <CornerBrackets color="rgba(236, 235, 230, 0.35)" size={8} />

      {/* Header */}
      <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#E89624] font-bold">
            RED-TEAM SANDBOX // LIVE PACKET FORGER
          </div>
          <p className="font-mono text-[11px] text-[#9CA0A8] mt-0.5">
            Craft arbitrary Modbus TCP frames and inject them straight into <code className="text-[#ECEBE6]">POST /api/forge/packet</code> (zero canned results).
          </p>
        </div>
        {result && (
          <span className="px-2.5 py-1 border border-[#22C55E]/40 bg-[#22C55E]/15 font-mono text-[10px] font-bold text-[#22C55E] tabular-nums">
            PYTHON EXEC: {result.eval_latency_us.toFixed(1)} <span className="normal-case">µs</span>
          </span>
        )}
      </div>

      {/* 4 One-Click Boundary Presets */}
      <div className="px-5 py-3 border-b border-[var(--border-subtle)] bg-[#0A0B0D] flex flex-wrap items-center gap-2">
        <span className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#5E636E] mr-1">
          BOUNDARY PRESETS:
        </span>
        <button
          type="button"
          disabled={busy}
          onClick={() => sendForge({ direction: 'sensor', fc: 4, startAddr: 5, regVal: 9842, di5State: false, forgeMbap: false, replayTid: false })}
          className="px-2.5 py-1.5 border border-[#22C55E]/45 bg-[#22C55E]/10 text-[#86EFAC] font-mono text-[9.5px] font-bold uppercase tracking-[0.08em] hover:bg-[#22C55E]/20 cursor-pointer"
        >
          [9,842 CNT · SAFE MARGIN]
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => sendForge({ direction: 'sensor', fc: 4, startAddr: 5, regVal: 9840, di5State: false, forgeMbap: false, replayTid: false })}
          className="px-2.5 py-1.5 border border-[#EF4444]/50 bg-[#EF4444]/12 text-[#FCA5A5] font-mono text-[9.5px] font-bold uppercase tracking-[0.08em] hover:bg-[#EF4444]/22 cursor-pointer"
        >
          [9,840 CNT · −2 CNT BREACH!]
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => sendForge({ direction: 'hmi', fc: 6, startAddr: 35, regVal: 12, forgeMbap: true, replayTid: false })}
          className="px-2.5 py-1.5 border border-[#E89624]/50 bg-[#E89624]/12 text-[#FCD34D] font-mono text-[9.5px] font-bold uppercase tracking-[0.08em] hover:bg-[#E89624]/22 cursor-pointer"
        >
          [COMPROMISED HMI MBAP=14]
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => sendForge({ direction: 'rogue', fc: 6, startAddr: 35, regVal: 1, forgeMbap: false, replayTid: false })}
          className="px-2.5 py-1.5 border border-[var(--border-ui)] bg-[#15181E] text-[#ECEBE6] font-mono text-[9.5px] font-bold uppercase tracking-[0.08em] hover:border-[#E89624] cursor-pointer"
        >
          [ROGUE FC06 VS WRITE GATE]
        </button>
      </div>

      {/* Controls Grid */}
      <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 space-y-4 font-mono">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-[9px] uppercase tracking-[0.14em] text-[#5E636E]">SOURCE / ROLE</span>
              <select
                value={direction}
                onChange={(e) => {
                  const v = e.target.value as 'rogue' | 'hmi' | 'sensor';
                  setDirection(v);
                  if (v === 'sensor') { setFc(4); setStartAddr(5); }
                  else { setFc(6); setStartAddr(35); }
                }}
                className="w-full px-2.5 py-2 bg-[#15181E] border border-[var(--border-ui)] text-[11px] text-[#ECEBE6] outline-none"
              >
                <option value="sensor">185.175.0.5 → .2 (IED Resp)</option>
                <option value="hmi">185.175.0.2 → .5 (Insider HMI)</option>
                <option value="rogue">185.175.0.99 → .5 (Rogue Host)</option>
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-[9px] uppercase tracking-[0.14em] text-[#5E636E]">FUNCTION CODE</span>
              <select
                value={fc}
                onChange={(e) => setFc(Number(e.target.value))}
                className="w-full px-2.5 py-2 bg-[#15181E] border border-[var(--border-ui)] text-[11px] text-[#ECEBE6] outline-none"
              >
                <option value={4}>FC 4 — Input Reg</option>
                <option value={3}>FC 3 — Holding Reg</option>
                <option value={6}>FC 6 — Write Single Reg</option>
                <option value={5}>FC 5 — Write Single Coil</option>
                <option value={43}>FC 43 — MEI Recon</option>
              </select>
            </label>
          </div>

          {/* Register Value Slider */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px]">
              <span className="uppercase tracking-[0.12em] text-[#9CA0A8]">
                REGISTER {startAddr} VALUE {direction === 'sensor' ? `(DI[5]=${di5State ? 'TRUE' : 'FALSE'})` : ''}
              </span>
              <input
                type="number"
                min={0}
                max={13060}
                value={regVal}
                onChange={(e) => setRegVal(Math.max(0, Math.min(65535, Number(e.target.value) || 0)))}
                className="w-20 px-2 py-0.5 bg-[#07080A] border border-[var(--border-subtle)] text-right text-[#E89624] font-bold tabular-nums outline-none"
              />
            </div>
            <input
              type="range"
              min={0}
              max={13060}
              step={1}
              value={Math.min(13060, regVal)}
              onChange={(e) => setRegVal(Number(e.target.value))}
              aria-label="Forged register value"
              className="w-full h-[3px] appearance-none bg-white/15 accent-[#E89624] cursor-pointer"
            />
            <div className="flex justify-between text-[8.5px] text-[#5E636E]">
              <span>0</span>
              <span className="text-[#E89624]">9,841 (5% floor)</span>
              <span className="text-[#22C55E]">11,506 (μ)</span>
              <span>13,060</span>
            </div>
          </div>

          {/* Evasion Flags */}
          <div className="flex flex-wrap gap-4 text-[10.5px] text-[#9CA0A8] pt-1">
            {direction === 'sensor' && (
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={di5State}
                  onChange={(e) => setDi5State(e.target.checked)}
                  className="accent-[#E89624]"
                />
                <span>DI[5]=TRUE (expects IR=0)</span>
              </label>
            )}
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={forgeMbap}
                onChange={(e) => setForgeMbap(e.target.checked)}
                className="accent-[#EF4444]"
              />
              <span>Forge MBAP LEN=14 (R9)</span>
            </label>
            {isRequest && (
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={replayTid}
                  onChange={(e) => setReplayTid(e.target.checked)}
                  className="accent-[#E89624]"
                />
                <span>Replay Active TID (FSM)</span>
              </label>
            )}
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => sendForge()}
            className="w-full py-2.5 bg-[#E89624] text-[#0A0B0D] font-mono text-[10.5px] font-bold uppercase tracking-[0.14em] hover:brightness-110 cursor-pointer disabled:opacity-50 transition-all"
          >
            {busy ? 'EVALUATING IN PYTHON...' : `[INJECT ${srcIp} → ${dstIp} ON WIRE →]`}
          </button>

          {error && <div className="text-[10.5px] text-[#EF4444]">{error}</div>}
        </div>

        {/* Live Verdict Output */}
        <div className="lg:col-span-7 space-y-3">
          {!result ? (
            <div className="p-8 border border-dashed border-[var(--border-subtle)] bg-[#07080A] text-center font-mono text-xs text-[#5E636E]">
              Click any challenge preset above or craft a custom frame to see the live Python pipeline verdict in &lt;1 ms.
            </div>
          ) : (
            <>
              <div
                className={`p-3.5 border font-mono text-[11px] flex flex-wrap items-center justify-between gap-2 ${
                  !result.gateway_allowed
                    ? 'bg-[#E89624]/15 border-[#E89624]/55 text-[#FCD34D]'
                    : result.alerts.length > 0
                      ? 'bg-[#EF4444]/15 border-[#EF4444]/55 text-[#FCA5A5]'
                      : 'bg-[#22C55E]/15 border-[#22C55E]/55 text-[#86EFAC]'
                }`}
              >
                <span className="font-bold uppercase tracking-[0.08em]">
                  {!result.gateway_allowed
                    ? `GATEWAY BLOCKED · ${result.gateway_action}`
                    : result.alerts.length > 0
                      ? `DETECTED · ${result.alerts.length} LIVE ALERT${result.alerts.length > 1 ? 'S' : ''}`
                      : 'CLEAN / PASS · 0 ALERTS (INSIDE CALIBRATED ENVELOPE)'}
                </span>
                <span className="tabular-nums opacity-90">
                  {result.eval_latency_us.toFixed(1)} <span className="normal-case">µs</span>
                </span>
              </div>

              {result.exception_adu_hex && (
                <div className="px-3.5 py-2 bg-[#07080A] border border-[#E89624]/45 font-mono text-[10.5px] flex flex-wrap justify-between gap-2">
                  <span className="text-[#9CA0A8] uppercase">SYNTHESIZED L7 EXCEPTION ADU (9B):</span>
                  <span className="text-[#E89624] font-bold tracking-[0.08em]">{result.exception_adu_hex}</span>
                </div>
              )}

              {result.alerts.length > 0 && (
                <div className="space-y-1.5">
                  {result.alerts.map((al) => (
                    <button
                      key={al.id}
                      type="button"
                      onClick={() => onInspectAlert?.(al)}
                      className="w-full p-3 bg-[#15181E] border border-[var(--border-subtle)] hover:border-[#E89624] text-left cursor-pointer space-y-1 font-mono"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[#EF4444] font-bold uppercase">{al.severity}</span>
                          {formatAlertEngines(al).map((tag) => (
                            <span key={tag} className="px-1.5 py-0.5 bg-[#E89624]/15 border border-[#E89624]/40 text-[#E89624] font-bold text-[9px]">
                              {tag}
                            </span>
                          ))}
                        </div>
                        <span className="text-[#E89624] font-bold">OPEN XAI →</span>
                      </div>
                      <div className="text-[11px] text-[#ECEBE6] leading-snug line-clamp-2">
                        {al.explanation}
                      </div>
                    </button>
                  ))}
                </div>
              )}

              <MbapHexDissector packet={result.packet} compact />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
