import { useState } from 'react';
import { CornerBrackets } from '@/components/common/TacticalGrid';

/**
 * Dead-simple 1-slider "Catch the Fake Sensor Lie" explainer for non-OT judges.
 * Demonstrates in 3 seconds why static thresholds stay silent while coupled
 * physical laws immediately catch stealth data spoofing.
 */
export function PhysicsLieSimulator() {
  const [spoofedVal, setSpoofedVal] = useState(4500);
  const [switchEnergized, setSwitchEnergized] = useState(false);

  // Real physical envelope from CIC Modbus 2023 (185.175.0.5 DI[5] -> IR[5]):
  // Global lifetime range: [0, 13060]
  // When switch is OFF (DI[5] = False): real voltage stays in [9948, 12085] (5% runtime floor = 9841)
  // When switch is ON (DI[5] = True): circuit de-energizes -> [0, 450]
  const staticOk = spoofedVal >= 0 && spoofedVal <= 13060;
  const physicalOk = switchEnergized
    ? spoofedVal <= 450
    : spoofedVal >= 9841 && spoofedVal <= 12600;

  const pct = Math.min(100, Math.max(0, (spoofedVal / 13060) * 100));

  return (
    <div className="relative border border-[var(--border-ui)] bg-[#0A0B0D] p-6 sm:p-8 space-y-6">
      <CornerBrackets color="rgba(236,235,230,0.3)" size={9} />

      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
        <div className="space-y-1.5 max-w-xl">
          <div className="font-mono text-[10px] tracking-[0.18em] uppercase text-[#E89624] font-bold">
            Interactive Demo // Why Simple Thresholds Fail
          </div>
          <h3 className="font-display font-semibold text-xl sm:text-2xl tracking-[-0.02em] text-[#ECEBE6]">
            Try lying to the control room.
          </h3>
          <p className="text-[13px] text-[#9CA0A8] leading-relaxed">
            Drag the slider to send a fake voltage reading. Even when the number looks “normal” on paper, our physical law checks whether the <strong className="text-[#ECEBE6]">real breaker switch</strong> agrees.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            const next = !switchEnergized;
            setSwitchEnergized(next);
            setSpoofedVal(next ? 11200 : 4500);
          }}
          className="px-3.5 py-2 border border-[var(--border-ui)] bg-[#111318] font-mono text-[10px] uppercase tracking-[0.12em] text-[#ECEBE6] hover:border-[#E89624] cursor-pointer transition-colors"
        >
          Breaker Switch:{' '}
          <strong className={switchEnergized ? 'text-[#E89624]' : 'text-[#22C55E]'}>
            {switchEnergized ? 'OPEN (0 V Expected)' : 'CLOSED (~11,500 V Expected)'}
          </strong>
        </button>
      </div>

      {/* Big Slider Control */}
      <div className="space-y-3">
        <div className="flex items-end justify-between gap-3 font-mono">
          <span className="text-[10.5px] uppercase tracking-[0.14em] text-[#9CA0A8]">
            Fake Sensor Reading Sent to Operator Screen
          </span>
          <span
            className="text-2xl sm:text-3xl font-bold tabular-nums"
            style={{ color: physicalOk ? '#22C55E' : '#EF4444' }}
          >
            {spoofedVal.toLocaleString()}
          </span>
        </div>

        <div className="relative pt-1">
          <input
            type="range"
            min={0}
            max={13060}
            step={50}
            value={spoofedVal}
            onChange={(e) => setSpoofedVal(Number(e.target.value))}
            className="w-full accent-[#E89624] cursor-pointer h-2 bg-[#15181E]"
            aria-label="Spoofed sensor reading"
          />
          {/* Valid Physical Zone Indicator */}
          <div className="relative h-2 mt-2 bg-[#15181E] overflow-hidden">
            <div
              className="absolute top-0 bottom-0 bg-[#22C55E]/35 border-x border-[#22C55E]"
              style={{
                left: switchEnergized ? '0%' : '75.3%',
                width: switchEnergized ? '3.5%' : '21.1%',
              }}
            />
            <div
              className="absolute top-0 bottom-0 w-1 bg-white transition-all"
              style={{ left: `calc(${pct}% - 2px)` }}
            />
          </div>
          <div className="flex justify-between font-mono text-[9.5px] text-[#5E636E] mt-1.5">
            <span>0 (Lifetime Min)</span>
            <span className="text-[#22C55E]">
              {switchEnergized ? 'True physical zone: 0–450' : 'True physical zone: 9,841–12,600'}
            </span>
            <span>13,060 (Lifetime Max)</span>
          </div>
        </div>
      </div>

      {/* Verdict Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono">
        <div className="p-4 bg-[#07080A] border border-[var(--border-subtle)] flex items-center justify-between gap-4">
          <div>
            <div className="text-[9.5px] uppercase tracking-[0.14em] text-[#5E636E]">
              Standard Threshold Check (0–13,060)
            </div>
            <div className="font-sans text-[12.5px] text-[#9CA0A8] mt-1">
              {staticOk
                ? 'Sees a number inside lifetime min/max. Stays completely silent.'
                : 'Outside lifetime range.'}
            </div>
          </div>
          <span
            className="px-2.5 py-1 text-[10px] font-bold uppercase border shrink-0"
            style={{
              color: staticOk ? '#E89624' : '#EF4444',
              borderColor: staticOk ? 'rgba(232,150,36,0.4)' : 'rgba(239,68,68,0.4)',
              backgroundColor: staticOk ? 'rgba(232,150,36,0.1)' : 'rgba(239,68,68,0.1)',
            }}
          >
            {staticOk ? 'MISSED LIE' : 'ALERT'}
          </span>
        </div>

        <div
          className="p-4 bg-[#07080A] border flex items-center justify-between gap-4 transition-colors"
          style={{ borderColor: physicalOk ? 'rgba(34,197,94,0.4)' : 'rgba(239,68,68,0.65)' }}
        >
          <div>
            <div className="text-[9.5px] uppercase tracking-[0.14em] text-[#ECEBE6] font-bold">
              Our Coupled Physical Law (P5)
            </div>
            <div className="font-sans text-[12.5px] text-[#9CA0A8] mt-1">
              {physicalOk
                ? 'Matches real breaker switch state. Grid physics are consistent.'
                : `Physically impossible while breaker is ${switchEnergized ? 'OPEN' : 'CLOSED'}! Caught immediately.`}
            </div>
          </div>
          <span
            className="px-2.5 py-1 text-[10px] font-bold uppercase border shrink-0"
            style={{
              color: physicalOk ? '#22C55E' : '#EF4444',
              borderColor: physicalOk ? 'rgba(34,197,94,0.5)' : 'rgba(239,68,68,0.6)',
              backgroundColor: physicalOk ? 'rgba(34,197,94,0.12)' : 'rgba(239,68,68,0.15)',
            }}
          >
            {physicalOk ? 'CONSISTENT' : 'LIE CAUGHT'}
          </span>
        </div>
      </div>
    </div>
  );
}
