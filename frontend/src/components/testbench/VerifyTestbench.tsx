import { useEffect, useRef, useState, type DragEvent } from 'react';
import { API_BASE_URL } from '@/config/api';
import { CornerBrackets } from '@/components/common/TacticalGrid';

type TestbenchTab = 'mine' | 'scan' | 'hex' | 'terminal';

interface SamplePcap {
  filename: string;
  title: string;
  source: string;
  kind: string;
  description: string;
  size_bytes: number;
  sha256_short: string;
  download_url: string;
}

interface LearnResult {
  is_mock: boolean;
  labels_used: number;
  methodology: string;
  filename: string;
  size_bytes: number;
  sha256_short: string;
  elapsed_ms: number;
  min_samples_used: number;
  packets_parsed: number;
  length_inconsistent_frames: number;
  retransmitted_adus: number;
  device_profiles: Array<{
    device_ip: string;
    unit_id: number;
    allowed_function_codes: number[];
    known_masters: string[];
    address_ranges: Record<string, [number, number]>;
  }>;
  invariant_totals: { univariate: number; pairwise: number; actuator_sensor: number };
  invariants_by_device: Array<{
    device_ip: string;
    unit_id: number;
    counts: { univariate: number; pairwise: number; actuator_sensor: number };
    univariate: Array<{ register: string; min: number; max: number; max_slew_rate: number; samples: number }>;
    pairwise: Array<{ reg_a: string; reg_b: string; relation: string; description: string }>;
    actuator_sensor: Array<{
      actuator: string;
      actuator_state: boolean;
      sensor: string;
      min: number;
      max: number;
      samples: number;
    }>;
  }>;
}

interface ScanResult {
  is_mock: boolean;
  filename: string;
  size_bytes: number;
  sha256_short: string;
  elapsed_ms: number;
  calibrated_on: { sample: string; packets: number; device_profiles: number } | null;
  packets_scanned: number;
  alerts_emitted: number;
  alerts_by_engine: Record<string, number>;
  alerts_by_type: Record<string, number>;
  parser_stats: {
    length_inconsistent_frames: number;
    retransmitted_adus: number;
    bad_protocol_id: number;
    unique_source_ips: string[];
  };
  sample_alerts: Array<{
    id: string;
    severity: string;
    attack_type: string;
    src_ip: string;
    dst_ip: string;
    function_code: number;
    engines_triggered: string[];
    explanation: string;
  }>;
}

interface RawHexResult {
  is_mock: boolean;
  raw_hex: string;
  byte_count: number;
  parse_ok: boolean;
  error?: string;
  eval_latency_us: number;
  gateway_action: string;
  exception_adu_hex: string | null;
  stages: Array<{ id: string; name: string; verdict: string; detail: string }>;
  alerts: Array<{ id: string; severity: string; attack_type: string; explanation: string }>;
}

const HEX_PRESETS = [
  {
    id: 'mbap-desync',
    label: 'MBAP LEN=12 DESYNC',
    hex: '00 2A 00 00 00 0C 01 06 00 23 27 0F',
    srcIp: '185.175.0.99',
    dstIp: '185.175.0.5',
    dstPort: 502,
    applyBlock: true,
  },
  {
    id: 'rogue-fc06',
    label: 'ROGUE FC06 WRITE',
    hex: '00 2B 00 00 00 06 01 06 00 23 27 0F',
    srcIp: '185.175.0.99',
    dstIp: '185.175.0.5',
    dstPort: 502,
    applyBlock: true,
  },
  {
    id: 'clean-fc04',
    label: 'VALID FC04 READ',
    hex: '00 2C 00 00 00 06 01 04 00 05 00 01',
    srcIp: '185.175.0.2',
    dstIp: '185.175.0.5',
    dstPort: 502,
    applyBlock: true,
  },
];

export function VerifyTestbench() {
  const [tab, setTab] = useState<TestbenchTab>('mine');
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
  const [samples, setSamples] = useState<SamplePcap[]>([]);

  // Tab 1: Mine Laws
  const [mineBusy, setMineBusy] = useState(false);
  const [mineResult, setMineResult] = useState<LearnResult | null>(null);
  const [mineError, setMineError] = useState<string | null>(null);

  // Tab 2: Scan PCAP
  const [scanBusy, setScanBusy] = useState(false);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [calSample, setCalSample] = useState<string>('normal_paired_baseline.pcap');

  // Tab 3: Raw Hex
  const [hexInput, setHexInput] = useState(HEX_PRESETS[0].hex);
  const [hexSrcIp, setHexSrcIp] = useState(HEX_PRESETS[0].srcIp);
  const [hexDstIp, setHexDstIp] = useState(HEX_PRESETS[0].dstIp);
  const [hexDstPort, setHexDstPort] = useState(HEX_PRESETS[0].dstPort);
  const [hexApplyBlock, setHexApplyBlock] = useState(true);
  const [hexBusy, setHexBusy] = useState(false);
  const [hexResult, setHexResult] = useState<RawHexResult | null>(null);
  const [hexError, setHexError] = useState<string | null>(null);

  // Tab 4: Terminal copy state
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const mineFileRef = useRef<HTMLInputElement | null>(null);
  const scanFileRef = useRef<HTMLInputElement | null>(null);

  const checkHealth = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/health`);
      if (!res.ok) throw new Error('offline');
      setBackendOnline(true);
      const sRes = await fetch(`${API_BASE_URL}/api/samples`);
      if (sRes.ok) {
        const data = await sRes.json();
        setSamples((data.samples as SamplePcap[]) ?? []);
      }
    } catch {
      setBackendOnline(false);
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  const runLearn = async (opts: { sampleName?: string; file?: File }) => {
    if (!backendOnline) return;
    setMineBusy(true);
    setMineError(null);
    try {
      const form = new FormData();
      if (opts.file) form.append('file', opts.file);
      else if (opts.sampleName) form.append('sample_name', opts.sampleName);
      const res = await fetch(`${API_BASE_URL}/api/testbench/learn-pcap`, {
        method: 'POST',
        body: form,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: `HTTP ${res.status}` }));
        throw new Error(err.detail || `HTTP ${res.status}`);
      }
      setMineResult((await res.json()) as LearnResult);
    } catch (e) {
      setMineError(e instanceof Error ? e.message : 'Failed to mine PCAP');
    } finally {
      setMineBusy(false);
    }
  };

  const runScan = async (opts: { sampleName?: string; file?: File }) => {
    if (!backendOnline) return;
    setScanBusy(true);
    setScanError(null);
    try {
      const form = new FormData();
      if (opts.file) form.append('file', opts.file);
      else if (opts.sampleName) form.append('sample_name', opts.sampleName);
      if (calSample) form.append('calibrate_sample', calSample);
      const res = await fetch(`${API_BASE_URL}/api/testbench/scan-pcap`, {
        method: 'POST',
        body: form,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: `HTTP ${res.status}` }));
        throw new Error(err.detail || `HTTP ${res.status}`);
      }
      setScanResult((await res.json()) as ScanResult);
    } catch (e) {
      setScanError(e instanceof Error ? e.message : 'Failed to scan PCAP');
    } finally {
      setScanBusy(false);
    }
  };

  const runHex = async () => {
    if (!backendOnline) return;
    setHexBusy(true);
    setHexError(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/testbench/raw-hex`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hex_bytes: hexInput,
          src_ip: hexSrcIp,
          dst_ip: hexDstIp,
          src_port: hexDstPort === 502 ? 49152 : 502,
          dst_port: hexDstPort,
          apply_selective_block: hexApplyBlock,
          broadcast_ws: true,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: `HTTP ${res.status}` }));
        throw new Error(err.detail || `HTTP ${res.status}`);
      }
      setHexResult((await res.json()) as RawHexResult);
    } catch (e) {
      setHexError(e instanceof Error ? e.message : 'Raw hex inspection failed');
    } finally {
      setHexBusy(false);
    }
  };

  const onDropMine = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const f = e.dataTransfer.files?.[0];
    if (f) runLearn({ file: f });
  };

  const onDropScan = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const f = e.dataTransfer.files?.[0];
    if (f) runScan({ file: f });
  };

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard API unavailable
    }
  };

  const curlHexCmd = `curl -s -X POST "${API_BASE_URL}/api/testbench/raw-hex" -H "Content-Type: application/json" -d "{\\"hex_bytes\\":\\"00 2A 00 00 00 0C 01 06 00 23 27 0F\\",\\"src_ip\\":\\"185.175.0.99\\",\\"dst_ip\\":\\"185.175.0.5\\",\\"apply_selective_block\\":true}" | python -m json.tool`;

  const curlLearnCmd = `curl -s -X POST "${API_BASE_URL}/api/testbench/learn-pcap" -F "sample_name=cic_normal15_slice.pcap" | python -m json.tool`;

  const pySocketCmd = `python -c "import socket,struct; s=socket.create_connection(('127.0.0.1',PROXY_PORT)); s.sendall(struct.pack('>HHHBBHH',1,0,6,1,4,5,1)); print(s.recv(64).hex(' ').upper())"`;

  const tabs: Array<{ id: TestbenchTab; label: string }> = [
    { id: 'mine', label: '01 // MINE LAWS' },
    { id: 'scan', label: '02 // SCAN PCAP' },
    { id: 'hex', label: '03 // RAW HEX' },
    { id: 'terminal', label: '04 // TERMINAL PROOF' },
  ];

  return (
    <div className="relative border border-[var(--border-ui)] bg-[var(--bg-surface)]">
      <CornerBrackets color="rgba(232, 150, 36, 0.45)" size={9} />

      {/* Header + Live Backend Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 border-b border-[var(--border-subtle)] bg-[#0A0B0D]">
        <div>
          <div className="font-mono text-[10px] tracking-[0.18em] uppercase text-[#E89624] font-bold">
            VERIFY IT YOURSELF // LIVE PYTHON ENGINE TESTBENCH
          </div>
          <p className="text-[12.5px] text-[#9CA0A8] mt-1">
            No black-box neural network, no canned replay. Feed any clean PCAP, attack capture, or raw Wireshark hex straight into the live backend.
          </p>
        </div>

        <div className="flex items-center gap-3 font-mono text-[10px] tracking-[0.12em] uppercase">
          {backendOnline === true ? (
            <span className="inline-flex items-center gap-2 px-2.5 py-1 border border-[#22C55E]/40 bg-[#22C55E]/10 text-[#22C55E] font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
              LIVE ENGINE: {API_BASE_URL.replace(/^https?:\/\//, '')}
            </span>
          ) : backendOnline === false ? (
            <span className="inline-flex items-center gap-2 px-2.5 py-1 border border-[#EF4444]/40 bg-[#EF4444]/10 text-[#EF4444] font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-[#EF4444]" />
              BACKEND OFFLINE — LOCKED (NO FAKE RESULTS)
            </span>
          ) : (
            <span className="px-2.5 py-1 border border-[var(--border-subtle)] text-[#9CA0A8]">
              PROBING ENGINE…
            </span>
          )}
          <button
            type="button"
            onClick={checkHealth}
            className="px-2.5 py-1 border border-[var(--border-subtle)] text-[#ECEBE6] hover:border-[#E89624] cursor-pointer transition-colors"
          >
            RECHECK
          </button>
        </div>
      </div>

      {/* Offline Honesty Banner */}
      {backendOnline === false && (
        <div className="px-5 py-3 border-b border-[#EF4444]/30 bg-[#EF4444]/10 font-mono text-[11px] text-[#ECEBE6] flex flex-wrap items-center justify-between gap-3">
          <span>
            Custom testbench execution is intentionally disabled while FastAPI is unreachable so this page never fakes a user test.
          </span>
          <code className="px-2 py-0.5 bg-[#07080A] border border-[var(--border-subtle)] text-[#E89624]">
            uvicorn backend.api.server:app --host 127.0.0.1 --port 8000
          </code>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap border-b border-[var(--border-subtle)] divide-x divide-[var(--border-subtle)] bg-[#0A0B0D]">
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              style={{ boxShadow: active ? 'inset 0 -2px 0 0 #E89624' : 'none' }}
              className={`px-4 py-3 font-mono text-[10.5px] uppercase tracking-[0.14em] cursor-pointer transition-colors ${
                active ? 'bg-[#15181E] text-[#ECEBE6] font-bold' : 'text-[#9CA0A8] hover:text-[#ECEBE6]'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: UNSUPERVISED WHITE-BOX SYSTEM IDENTIFICATION */}
      {tab === 'mine' && (
        <div className="p-5 space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 space-y-3">
              <div className="p-3.5 bg-[#0A0B0D] border border-[var(--border-subtle)] space-y-1.5">
                <div className="font-mono text-[9.5px] tracking-[0.16em] uppercase text-[#22C55E] font-bold">
                  WHY NO DEEP-LEARNING BLACK BOX?
                </div>
                <p className="text-[12px] text-[#9CA0A8] leading-relaxed">
                  Grid utilities reject opaque neural nets that cannot explain a trip or guarantee zero false alarms.
                  Instead, our engine runs <strong className="text-[#ECEBE6]">Unsupervised White-Box System Identification</strong>:
                  give it a clean PCAP with <strong className="text-[#ECEBE6]">0 attack labels</strong> and it automatically discovers IED allowlists, register ranges, and causal physical laws.
                </p>
              </div>

              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={onDropMine}
                onClick={() => backendOnline && mineFileRef.current?.click()}
                className={`p-5 border border-dashed text-center transition-colors ${
                  backendOnline
                    ? 'border-[#E89624]/50 bg-[#0A0B0D] hover:bg-[#111318] cursor-pointer'
                    : 'border-[var(--border-subtle)] bg-[#0A0B0D]/60 opacity-60 cursor-not-allowed'
                }`}
              >
                <input
                  ref={mineFileRef}
                  type="file"
                  accept=".pcap,.pcapng"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) runLearn({ file: f });
                  }}
                />
                <div className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#ECEBE6] font-bold">
                  {mineBusy ? 'MINING LAWS FROM PCAP…' : 'DROP CLEAN .PCAP / .PCAPNG TO MINE'}
                </div>
                <div className="font-mono text-[10px] text-[#5E636E] mt-1">
                  or click a bundled real capture below (downloadable for Wireshark inspection)
                </div>
              </div>

              <div className="space-y-2">
                {samples
                  .filter((s) => s.kind === 'clean')
                  .map((s) => (
                    <div
                      key={s.filename}
                      className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-[#0A0B0D] border border-[var(--border-subtle)]"
                    >
                      <div className="min-w-0">
                        <div className="font-mono text-[11px] text-[#ECEBE6] font-semibold truncate">
                          {s.filename}
                        </div>
                        <div className="font-mono text-[9.5px] text-[#5E636E]">
                          {(s.size_bytes / 1024).toFixed(1)} KB · sha256:{s.sha256_short}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <a
                          href={`${API_BASE_URL}${s.download_url}`}
                          download
                          className="px-2 py-1 font-mono text-[9.5px] uppercase tracking-[0.1em] border border-[var(--border-subtle)] text-[#9CA0A8] hover:text-[#ECEBE6] transition-colors"
                        >
                          ↓ PCAP
                        </a>
                        <button
                          type="button"
                          disabled={!backendOnline || mineBusy}
                          onClick={() => runLearn({ sampleName: s.filename })}
                          className="px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.1em] font-bold bg-[#E89624] text-[#0A0B0D] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                        >
                          MINE →
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
              {mineError && (
                <div className="p-2.5 border border-[#EF4444]/40 bg-[#EF4444]/10 font-mono text-[11px] text-[#EF4444]">
                  {mineError}
                </div>
              )}
            </div>

            {/* Discovered Laws Output */}
            <div className="lg:col-span-7 bg-[#07080A] border border-[var(--border-subtle)] p-4 min-h-[280px] flex flex-col">
              {!mineResult ? (
                <div className="m-auto text-center space-y-2 py-10">
                  <div className="font-mono text-[10px] tracking-[0.16em] uppercase text-[#5E636E]">
                    AWAITING CLEAN PCAP INPUT
                  </div>
                  <div className="font-mono text-[11px] text-[#9CA0A8]">
                    Click <strong className="text-[#E89624]">MINE →</strong> on <code className="text-[#ECEBE6]">cic_normal15_slice.pcap</code> to watch 3 substation IEDs and their physical laws be discovered with 0 labels.
                  </div>
                </div>
              ) : (
                <div className="space-y-4 font-mono">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
                    <div>
                      <span className="text-[10px] uppercase tracking-[0.14em] text-[#22C55E] font-bold">
                        DISCOVERED · 0 LABELS USED · {mineResult.elapsed_ms} ms
                      </span>
                      <div className="text-[11px] text-[#9CA0A8] mt-0.5">
                        {mineResult.filename} · {mineResult.packets_parsed} ADUs · sha256:{mineResult.sha256_short}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 text-[9.5px] border border-[#22C55E]/40 text-[#22C55E]">
                      min_samples={mineResult.min_samples_used}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 border border-[var(--border-subtle)] divide-x divide-[var(--border-subtle)] bg-[#0A0B0D]">
                    <div className="p-2.5">
                      <div className="text-[9px] text-[#5E636E] uppercase">IEDs Profiled</div>
                      <div className="text-lg font-bold text-[#ECEBE6] tabular-nums">{mineResult.device_profiles.length}</div>
                    </div>
                    <div className="p-2.5">
                      <div className="text-[9px] text-[#5E636E] uppercase">Univariate Env.</div>
                      <div className="text-lg font-bold text-[#E89624] tabular-nums">{mineResult.invariant_totals.univariate}</div>
                    </div>
                    <div className="p-2.5">
                      <div className="text-[9px] text-[#5E636E] uppercase">Actuator→Sensor</div>
                      <div className="text-lg font-bold text-[#22C55E] tabular-nums">{mineResult.invariant_totals.actuator_sensor}</div>
                    </div>
                  </div>

                  <div className="space-y-2 max-h-[240px] overflow-y-auto pr-1">
                    {mineResult.device_profiles.map((dev) => {
                      const invDev = mineResult.invariants_by_device.find(
                        (i) => i.device_ip === dev.device_ip && i.unit_id === dev.unit_id
                      );
                      return (
                        <div key={`${dev.device_ip}:${dev.unit_id}`} className="p-2.5 bg-[#0A0B0D] border border-[var(--border-subtle)] space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                            <span className="text-[#ECEBE6] font-bold">
                              IED {dev.device_ip} (UID {dev.unit_id})
                            </span>
                            <span className="text-[#E89624]">
                              FCs: [{dev.allowed_function_codes.join(', ')}]
                            </span>
                          </div>
                          <div className="text-[10px] text-[#9CA0A8]">
                            Masters: {dev.known_masters.join(', ') || 'none'}
                          </div>
                          {invDev && invDev.actuator_sensor.length > 0 && (
                            <div className="pt-1 border-t border-[var(--border-subtle)] space-y-1">
                              {invDev.actuator_sensor.slice(0, 3).map((law, idx) => (
                                <div key={idx} className="text-[10px] text-[#22C55E] tabular-nums">
                                  IF {law.actuator} == {law.actuator_state ? '1' : '0'} ⇒ {law.sensor} ∈ [{law.min}, {law.max}] ({law.samples} obs)
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SCAN ANY PCAP */}
      {tab === 'scan' && (
        <div className="p-5 space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 space-y-3">
              <div className="flex items-center justify-between gap-2 p-2.5 bg-[#0A0B0D] border border-[var(--border-subtle)] font-mono text-[10px]">
                <span className="text-[#9CA0A8] uppercase">Calibrate on:</span>
                <select
                  value={calSample}
                  onChange={(e) => setCalSample(e.target.value)}
                  className="bg-[#15181E] border border-[var(--border-subtle)] text-[#ECEBE6] px-2 py-1 text-[10px] outline-none"
                >
                  <option value="normal_paired_baseline.pcap">normal_paired_baseline.pcap (192.168.10.x)</option>
                  <option value="cic_normal15_slice.pcap">cic_normal15_slice.pcap (185.175.0.x)</option>
                  <option value="frazao_clean_slice.pcap">frazao_clean_slice.pcap (172.27.224.x)</option>
                  <option value="">None (stateless framing only)</option>
                </select>
              </div>

              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={onDropScan}
                onClick={() => backendOnline && scanFileRef.current?.click()}
                className={`p-5 border border-dashed text-center transition-colors ${
                  backendOnline
                    ? 'border-[#EF4444]/50 bg-[#0A0B0D] hover:bg-[#111318] cursor-pointer'
                    : 'border-[var(--border-subtle)] bg-[#0A0B0D]/60 opacity-60 cursor-not-allowed'
                }`}
              >
                <input
                  ref={scanFileRef}
                  type="file"
                  accept=".pcap,.pcapng"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) runScan({ file: f });
                  }}
                />
                <div className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#ECEBE6] font-bold">
                  {scanBusy ? 'SCANNING THROUGH 6-LAYER PIPELINE…' : 'DROP ANY .PCAP / .PCAPNG TO SCAN'}
                </div>
                <div className="font-mono text-[10px] text-[#5E636E] mt-1">
                  Runs in an isolated pipeline instance · zero contamination of live console
                </div>
              </div>

              {samples.map((s) => (
                <div
                  key={s.filename}
                  className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-[#0A0B0D] border border-[var(--border-subtle)]"
                >
                  <div className="min-w-0">
                    <div className="font-mono text-[11px] text-[#ECEBE6] font-semibold truncate">
                      {s.filename}
                    </div>
                    <div className="font-mono text-[9.5px] text-[#5E636E]">
                      {s.kind.toUpperCase()} · {(s.size_bytes / 1024).toFixed(1)} KB
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={`${API_BASE_URL}${s.download_url}`}
                      download
                      className="px-2 py-1 font-mono text-[9.5px] uppercase border border-[var(--border-subtle)] text-[#9CA0A8] hover:text-[#ECEBE6]"
                    >
                      ↓
                    </a>
                    <button
                      type="button"
                      disabled={!backendOnline || scanBusy}
                      onClick={() => runScan({ sampleName: s.filename })}
                      className={`px-2.5 py-1 font-mono text-[9.5px] uppercase font-bold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed ${
                        s.kind === 'attack' ? 'bg-[#EF4444] text-white' : 'bg-[#ECEBE6] text-[#0A0B0D]'
                      }`}
                    >
                      SCAN →
                    </button>
                  </div>
                </div>
              ))}
              {scanError && (
                <div className="p-2.5 border border-[#EF4444]/40 bg-[#EF4444]/10 font-mono text-[11px] text-[#EF4444]">
                  {scanError}
                </div>
              )}
            </div>

            <div className="lg:col-span-7 bg-[#07080A] border border-[var(--border-subtle)] p-4 min-h-[280px] flex flex-col">
              {!scanResult ? (
                <div className="m-auto text-center space-y-2 py-10">
                  <div className="font-mono text-[10px] tracking-[0.16em] uppercase text-[#5E636E]">
                    AWAITING PCAP SCAN
                  </div>
                  <div className="font-mono text-[11px] text-[#9CA0A8]">
                    Try scanning <code className="text-[#EF4444]">attack_write_burst_slice.pcap</code> calibrated on <code className="text-[#ECEBE6]">normal_paired_baseline.pcap</code>.
                  </div>
                </div>
              ) : (
                <div className="space-y-4 font-mono">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
                    <div>
                      <span
                        className="text-[10px] uppercase tracking-[0.14em] font-bold"
                        style={{ color: scanResult.alerts_emitted > 0 ? '#EF4444' : '#22C55E' }}
                      >
                        {scanResult.packets_scanned} PKTS → {scanResult.alerts_emitted} ALERTS ({scanResult.elapsed_ms} ms)
                      </span>
                      <div className="text-[10.5px] text-[#9CA0A8] mt-0.5">
                        {scanResult.filename} · sha256:{scanResult.sha256_short}
                      </div>
                    </div>
                    <span className="text-[9.5px] px-2 py-0.5 border border-[var(--border-subtle)] text-[#ECEBE6]">
                      R:{scanResult.alerts_by_engine.rule ?? 0} · F:{scanResult.alerts_by_engine.fsm ?? 0} · M:{scanResult.alerts_by_engine.ml ?? 0}
                    </span>
                  </div>

                  {scanResult.sample_alerts.length === 0 ? (
                    <div className="p-4 border border-[#22C55E]/30 bg-[#22C55E]/10 text-[11px] text-[#22C55E]">
                      0 alerts emitted. Clean baseline or subnet mismatch against calibration capture.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1">
                      {scanResult.sample_alerts.map((al) => (
                        <div key={al.id} className="p-2.5 bg-[#0A0B0D] border-l-2 border-[#EF4444] border-y border-r border-y-[var(--border-subtle)] border-r-[var(--border-subtle)] space-y-1">
                          <div className="flex items-center justify-between gap-2 text-[10px]">
                            <span className="text-[#EF4444] font-bold uppercase">{al.attack_type}</span>
                            <span className="text-[#9CA0A8]">
                              {al.src_ip} → {al.dst_ip} (FC {al.function_code})
                            </span>
                          </div>
                          <div className="text-[10.5px] text-[#ECEBE6] leading-snug">{al.explanation}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: RAW WIRESHARK HEX INJECTOR */}
      {tab === 'hex' && (
        <div className="p-5 space-y-4">
          <div className="flex flex-wrap gap-2">
            {HEX_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setHexInput(p.hex);
                  setHexSrcIp(p.srcIp);
                  setHexDstIp(p.dstIp);
                  setHexDstPort(p.dstPort);
                  setHexApplyBlock(p.applyBlock);
                }}
                className="px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] border border-[var(--border-subtle)] bg-[#0A0B0D] text-[#9CA0A8] hover:text-[#ECEBE6] hover:border-[#E89624] cursor-pointer transition-colors"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 space-y-3 font-mono">
              <div>
                <label className="block text-[9.5px] uppercase tracking-[0.14em] text-[#5E636E] mb-1">
                  Raw Modbus TCP ADU Hex (Wireshark Copy → Hex Stream)
                </label>
                <textarea
                  value={hexInput}
                  onChange={(e) => setHexInput(e.target.value)}
                  rows={3}
                  className="w-full p-2.5 bg-[#07080A] border border-[var(--border-ui)] text-[#ECEBE6] text-[12px] tracking-wider outline-none focus:border-[#E89624]"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[9px] uppercase text-[#5E636E] mb-1">SRC IP</label>
                  <input
                    value={hexSrcIp}
                    onChange={(e) => setHexSrcIp(e.target.value)}
                    className="w-full px-2 py-1.5 bg-[#07080A] border border-[var(--border-subtle)] text-[11px] text-[#ECEBE6] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[9px] uppercase text-[#5E636E] mb-1">DST IP</label>
                  <input
                    value={hexDstIp}
                    onChange={(e) => setHexDstIp(e.target.value)}
                    className="w-full px-2 py-1.5 bg-[#07080A] border border-[var(--border-subtle)] text-[11px] text-[#ECEBE6] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[9px] uppercase text-[#5E636E] mb-1">DST PORT</label>
                  <input
                    type="number"
                    value={hexDstPort}
                    onChange={(e) => setHexDstPort(Number(e.target.value) || 502)}
                    className="w-full px-2 py-1.5 bg-[#07080A] border border-[var(--border-subtle)] text-[11px] text-[#ECEBE6] outline-none"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-[10.5px] text-[#9CA0A8] cursor-pointer">
                <input
                  type="checkbox"
                  checked={hexApplyBlock}
                  onChange={(e) => setHexApplyBlock(e.target.checked)}
                />
                Enforce L6 <span className="text-[#ECEBE6]">SELECTIVE_WRITE_BLOCK</span> (synthesize 0x86 0x01 ACK)
              </label>

              <button
                type="button"
                disabled={!backendOnline || hexBusy}
                onClick={runHex}
                className="w-full py-2.5 bg-[#E89624] text-[#0A0B0D] font-mono text-[11px] uppercase tracking-[0.14em] font-bold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                {hexBusy ? 'EVALUATING BYTES…' : 'EXECUTE THROUGH P1–P6 →'}
              </button>
              {hexError && (
                <div className="p-2 border border-[#EF4444]/40 bg-[#EF4444]/10 text-[10.5px] text-[#EF4444]">
                  {hexError}
                </div>
              )}
            </div>

            <div className="lg:col-span-7 bg-[#07080A] border border-[var(--border-subtle)] p-4 font-mono">
              {!hexResult ? (
                <div className="h-full flex items-center justify-center py-10 text-[11px] text-[#5E636E]">
                  Click EXECUTE THROUGH P1–P6 to inspect exact byte-level stage verdicts.
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-subtle)] text-[10.5px]">
                    <span className="text-[#ECEBE6]">
                      {hexResult.byte_count}B · <strong className="text-[#E89624]">{hexResult.eval_latency_us} µs</strong>
                    </span>
                    <span
                      className="font-bold uppercase"
                      style={{ color: hexResult.exception_adu_hex ? '#EF4444' : '#22C55E' }}
                    >
                      {hexResult.gateway_action}
                    </span>
                  </div>

                  {hexResult.exception_adu_hex && (
                    <div className="p-2.5 border border-[#EF4444]/40 bg-[#EF4444]/10 text-[10.5px]">
                      <span className="text-[#EF4444] font-bold">L7 EXCEPTION ACK (9B): </span>
                      <span className="text-[#ECEBE6] tracking-wider">{hexResult.exception_adu_hex}</span>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    {hexResult.stages.map((st) => {
                      const col =
                        st.verdict === 'PASS' ? '#22C55E' : st.verdict === 'BLOCK' ? '#E89624' : '#EF4444';
                      return (
                        <div
                          key={st.id}
                          className="flex items-start gap-3 p-2 bg-[#0A0B0D] border border-[var(--border-subtle)] text-[10.5px]"
                        >
                          <span className="w-7 font-bold text-[#ECEBE6] shrink-0">{st.id}</span>
                          <span
                            className="w-12 text-center py-0.5 text-[9px] font-bold shrink-0 border"
                            style={{ color: col, borderColor: `${col}66`, backgroundColor: `${col}15` }}
                          >
                            {st.verdict}
                          </span>
                          <div className="min-w-0">
                            <div className="text-[#9CA0A8] text-[9.5px] uppercase">{st.name}</div>
                            <div className="text-[#ECEBE6] break-words">{st.detail}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: EXTERNAL TERMINAL PROOF */}
      {tab === 'terminal' && (
        <div className="p-5 space-y-4 font-mono">
          <p className="font-sans text-[12.5px] text-[#9CA0A8]">
            Don’t trust the browser UI—run these straight from your own terminal. When `/console` is open in another tab, your command streams live over <code className="font-mono text-[#ECEBE6]">/ws/stream</code>.
          </p>

          {[
            { id: 'curl-hex', label: '01 // Inject Malformed MBAP Frame (triggers P1/P2 + 0x86 0x01)', cmd: curlHexCmd },
            { id: 'curl-learn', label: '02 // Run Unsupervised Law Miner on Real CIC Baseline', cmd: curlLearnCmd },
            { id: 'py-sock', label: '03 // Raw OS TCP Socket Through Live Containment Proxy', cmd: pySocketCmd },
          ].map((item) => (
            <div key={item.id} className="bg-[#07080A] border border-[var(--border-subtle)]">
              <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-[var(--border-subtle)] bg-[#0A0B0D]">
                <span className="text-[10px] uppercase tracking-[0.12em] text-[#E89624] font-bold">
                  {item.label}
                </span>
                <button
                  type="button"
                  onClick={() => copyText(item.id, item.cmd)}
                  className="px-2 py-0.5 text-[9.5px] uppercase border border-[var(--border-subtle)] text-[#ECEBE6] hover:border-[#E89624] cursor-pointer"
                >
                  {copiedId === item.id ? 'COPIED ✓' : 'COPY'}
                </button>
              </div>
              <pre className="p-3 text-[11px] text-[#ECEBE6] overflow-x-auto leading-relaxed whitespace-pre-wrap break-all">
                {item.cmd}
              </pre>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
