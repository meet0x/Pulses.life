'use client';

import { type ReactElement, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Building2,
  Info,
  MapPin,
  RotateCcw,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Wind,
} from 'lucide-react';
import { PUNE_WARDS } from '../data/siteContent';
import type { WardData } from '../types/pulses';

type RiskFilter = 'all' | 'high' | 'medium' | 'low';

interface AdjustedWard extends WardData {
  adjustedAqi: number;
  adjustedRisk: 'high' | 'medium' | 'low';
  riskChanged: boolean;
}

const RISK_STYLES: Record<
  'high' | 'medium' | 'low',
  {
    label: string;
    dot: string;
    ring: string;
    badge: string;
    bar: string;
    advisoryBorder: string;
  }
> = {
  high: {
    label: 'High Risk',
    dot: 'bg-[#ef4444]',
    ring: 'bg-[#ef4444]/60',
    badge: 'bg-[#ef4444]/15 text-[#fca5a5] border-[#ef4444]/35',
    bar: 'bg-[#ef4444]',
    advisoryBorder: 'border-[#ef4444]/30 bg-[#ef4444]/10',
  },
  medium: {
    label: 'Medium Risk',
    dot: 'bg-[#f59e0b]',
    ring: 'bg-[#f59e0b]/45',
    badge: 'bg-[#f59e0b]/15 text-[#fcd34d] border-[#f59e0b]/35',
    bar: 'bg-[#f59e0b]',
    advisoryBorder: 'border-[#f59e0b]/30 bg-[#f59e0b]/10',
  },
  low: {
    label: 'Low Risk',
    dot: 'bg-[#10b981]',
    ring: 'bg-[#10b981]/40',
    badge: 'bg-[#10b981]/15 text-[#6ee7b7] border-[#10b981]/35',
    bar: 'bg-[#10b981]',
    advisoryBorder: 'border-[#10b981]/30 bg-[#10b981]/10',
  },
};

const WARD_LINKS: [string, string][] = [
  ['w7', 'w3'],
  ['w7', 'w4'],
  ['w3', 'w1'],
  ['w3', 'w5'],
  ['w4', 'w1'],
  ['w1', 'w2'],
  ['w1', 'w6'],
  ['w5', 'w2'],
  ['w2', 'w6'],
];

const RISK_FILTER_OPTIONS: { value: RiskFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
];

function computeAdjustedRisk(
  baseRisk: WardData['risk'],
  adjustedAqi: number,
  multiplier: number,
): 'high' | 'medium' | 'low' {
  if (adjustedAqi >= 190 || (baseRisk === 'high' && multiplier >= 0.9)) {
    return 'high';
  }
  if (
    adjustedAqi >= 135 ||
    (baseRisk === 'high' && multiplier < 0.9) ||
    (baseRisk === 'medium' && multiplier >= 0.8)
  ) {
    return 'medium';
  }
  return 'low';
}

function getAqiBandLabel(aqi: number): string {
  if (aqi >= 250) return 'Severe';
  if (aqi >= 180) return 'Poor';
  if (aqi >= 120) return 'Moderate';
  return 'Satisfactory';
}

export function CityIntelligence(): ReactElement {
  const [riskFilter, setRiskFilter] = useState<RiskFilter>('all');
  const [aqiMultiplier, setAqiMultiplier] = useState<number>(1);
  const [selectedWardId, setSelectedWardId] = useState<string>(PUNE_WARDS[0].id);

  const adjustedWards = useMemo<AdjustedWard[]>(
    () =>
      PUNE_WARDS.map((ward) => {
        const adjustedAqi = Math.round(ward.aqi * aqiMultiplier);
        const adjustedRisk = computeAdjustedRisk(ward.risk, adjustedAqi, aqiMultiplier);
        return {
          ...ward,
          adjustedAqi,
          adjustedRisk,
          riskChanged: adjustedRisk !== ward.risk,
        };
      }),
    [aqiMultiplier],
  );

  const filteredWards = useMemo(() => {
    if (riskFilter === 'all') return adjustedWards;
    return adjustedWards.filter((ward) => ward.adjustedRisk === riskFilter);
  }, [adjustedWards, riskFilter]);

  const wardLookup = useMemo(() => {
    const map = new Map<string, AdjustedWard>();
    for (const ward of adjustedWards) {
      map.set(ward.id, ward);
    }
    return map;
  }, [adjustedWards]);

  const counts = useMemo(() => {
    let high = 0;
    let medium = 0;
    let low = 0;
    for (const ward of adjustedWards) {
      if (ward.adjustedRisk === 'high') high += 1;
      else if (ward.adjustedRisk === 'medium') medium += 1;
      else low += 1;
    }
    return { all: adjustedWards.length, high, medium, low };
  }, [adjustedWards]);

  const summary = useMemo(() => {
    const list = filteredWards;
    if (list.length === 0) {
      return { totalCases: 0, avgAqi: 0, highCount: 0 };
    }
    let totalCases = 0;
    let aqiSum = 0;
    let highCount = 0;
    for (const ward of list) {
      totalCases += ward.reportedCases;
      aqiSum += ward.adjustedAqi;
      if (ward.adjustedRisk === 'high') highCount += 1;
    }
    return {
      totalCases,
      avgAqi: Math.round(aqiSum / list.length),
      highCount,
    };
  }, [filteredWards]);

  const selectedWard =
    filteredWards.find((w) => w.id === selectedWardId) ??
    filteredWards[0] ??
    adjustedWards.find((w) => w.id === selectedWardId) ??
    adjustedWards[0];

  const selectedStyle = RISK_STYLES[selectedWard.adjustedRisk];
  const isPositiveTrend = selectedWard.trendDelta.trim().startsWith('+');
  const aqiPercent = Math.min(100, Math.round((selectedWard.adjustedAqi / 350) * 100));

  const handleResetControls = () => {
    setRiskFilter('all');
    setAqiMultiplier(1);
  };

  return (
    <section
      id="city-intelligence"
      className="border-y border-[var(--border)] bg-[var(--surface)] py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1 text-xs font-semibold tracking-wide text-[var(--brand-teal-text)] uppercase">
            <Activity className="h-3.5 w-3.5" aria-hidden="true" />
            City-Scale Surveillance · Representative Simulation
          </p>
          <h2 className="font-display mt-4 text-3xl font-bold tracking-tight text-[var(--ink)] sm:text-4xl lg:text-[2.65rem] lg:leading-[1.12]">
            Spot Outbreaks Before Wards Flood
          </h2>
          <p className="mt-3 max-w-[62ch] text-base leading-relaxed text-[var(--ink-secondary)] sm:text-lg">
            Anonymized, aggregated symptom signals cross-referenced with ward-level AQI spikes let
            public-health teams stage mobile fever desks and localized Marathi/Hindi advisories
            days before emergency rooms saturate.
          </p>
        </div>

        <div className="cmd-grid-bg mt-10 overflow-hidden rounded-[var(--r-lg)] border border-[var(--cmd-border)] bg-[var(--cmd-bg)] text-[var(--cmd-ink)] shadow-[var(--shadow-lg)]">
          <div className="flex flex-col gap-4 border-b border-[var(--cmd-border)] bg-[var(--cmd-surface)]/80 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter wards by risk level">
              {RISK_FILTER_OPTIONS.map((option) => {
                const isActive = riskFilter === option.value;
                const count = counts[option.value];
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setRiskFilter(option.value)}
                    className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors duration-150 ${
                      isActive
                        ? 'border-[#2dd4bf]/60 bg-[#0d9488]/25 text-white'
                        : 'border-[var(--cmd-border)] bg-[var(--cmd-elevated)]/60 text-[var(--cmd-ink-muted)] hover:border-white/25 hover:text-white'
                    }`}
                  >
                    <span>{option.label}</span>
                    <span
                      className={`font-mono-num rounded-full px-1.5 py-0.5 text-xs ${
                        isActive
                          ? 'bg-white/15 text-white'
                          : 'bg-black/25 text-[var(--cmd-ink-muted)]'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
              <label
                htmlFor="aqi-stress-slider"
                className="flex items-center gap-2 text-xs font-medium tracking-wide text-[var(--cmd-ink-muted)] uppercase"
              >
                <Wind className="h-4 w-4 text-[#5eead4]" aria-hidden="true" />
                <span>AQI Stress Multiplier</span>
              </label>
              <div className="flex items-center gap-3">
                <input
                  id="aqi-stress-slider"
                  type="range"
                  min={0.7}
                  max={1.5}
                  step={0.1}
                  value={aqiMultiplier}
                  onChange={(e) => setAqiMultiplier(Number(e.target.value))}
                  className="h-2 w-36 cursor-pointer accent-[#14b8a6] sm:w-44"
                  aria-valuetext={`${aqiMultiplier.toFixed(1)} times baseline AQI`}
                />
                <span className="font-mono-num min-w-[3.5rem] rounded-[var(--r-xs)] border border-[var(--cmd-border)] bg-[var(--cmd-bg)] px-2.5 py-1.5 text-center text-sm font-semibold text-[#5eead4]">
                  {aqiMultiplier.toFixed(1)}×
                </span>
                {(aqiMultiplier !== 1 || riskFilter !== 'all') && (
                  <button
                    type="button"
                    onClick={handleResetControls}
                    aria-label="Reset risk filter and AQI multiplier"
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--r-xs)] border border-[var(--cmd-border)] bg-[var(--cmd-elevated)]/60 text-[var(--cmd-ink-muted)] transition-colors duration-150 hover:border-white/25 hover:text-white"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 p-4 sm:p-6 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-7">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[var(--r-md)] border border-[var(--cmd-border)] bg-[#061016] sm:aspect-[16/10]">
                <svg
                  viewBox="0 0 640 400"
                  className="h-full w-full"
                  aria-hidden="true"
                  preserveAspectRatio="xMidYMid slice"
                >
                  <defs>
                    <radialGradient id="puneRadarGlow" cx="50%" cy="46%" r="52%">
                      <stop offset="0%" stopColor="#1c3544" stopOpacity="0.28" />
                      <stop offset="100%" stopColor="#061016" stopOpacity="0" />
                    </radialGradient>
                    <linearGradient id="mulaMutha" x1="0%" y1="15%" x2="100%" y2="45%">
                      <stop offset="0%" stopColor="#0b63ce" stopOpacity="0.18" />
                      <stop offset="50%" stopColor="#14b8a6" stopOpacity="0.45" />
                      <stop offset="100%" stopColor="#0b63ce" stopOpacity="0.18" />
                    </linearGradient>
                  </defs>

                  <rect width="640" height="400" fill="url(#puneRadarGlow)" />

                  {[80, 160, 240, 320, 400, 480, 560].map((x) => (
                    <line
                      key={`v-${x}`}
                      x1={x}
                      y1={0}
                      x2={x}
                      y2={400}
                      stroke="rgba(255,255,255,0.04)"
                      strokeWidth="1"
                    />
                  ))}
                  {[64, 128, 192, 256, 320].map((y) => (
                    <line
                      key={`h-${y}`}
                      x1={0}
                      y1={y}
                      x2={640}
                      y2={y}
                      stroke="rgba(255,255,255,0.04)"
                      strokeWidth="1"
                    />
                  ))}

                  <circle
                    cx="320"
                    cy="184"
                    r="62"
                    fill="none"
                    stroke="rgba(94,234,212,0.13)"
                    strokeWidth="1"
                  />
                  <circle
                    cx="320"
                    cy="184"
                    r="128"
                    fill="none"
                    stroke="rgba(94,234,212,0.1)"
                    strokeWidth="1"
                    strokeDasharray="4 6"
                  />
                  <circle
                    cx="320"
                    cy="184"
                    r="204"
                    fill="none"
                    stroke="rgba(255,255,255,0.07)"
                    strokeWidth="1"
                  />

                  <path
                    d="M -10 112 C 95 142, 160 95, 245 140 C 318 178, 370 120, 468 158 C 542 186, 595 170, 652 198"
                    fill="none"
                    stroke="url(#mulaMutha)"
                    strokeWidth="12"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 192 410 C 218 338, 260 278, 294 214 C 316 172, 336 154, 360 144"
                    fill="none"
                    stroke="rgba(20,184,166,0.2)"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />

                  <text
                    x="22"
                    y="28"
                    fill="rgba(158,183,189,0.5)"
                    fontSize="10"
                    fontFamily="var(--font-mono)"
                    letterSpacing="1.6"
                  >
                    PUNE MUNICIPAL GRID · 18.52°N 73.86°E
                  </text>
                  <text
                    x="534"
                    y="150"
                    fill="rgba(94,234,212,0.38)"
                    fontSize="9"
                    fontFamily="var(--font-mono)"
                    letterSpacing="1.2"
                  >
                    MULA-MUTHA
                  </text>
                  <text
                    x="320"
                    y="386"
                    textAnchor="middle"
                    fill="rgba(158,183,189,0.35)"
                    fontSize="9"
                    fontFamily="var(--font-mono)"
                    letterSpacing="1.8"
                  >
                    SOUTH CORRIDOR
                  </text>
                  <text
                    x="36"
                    y="204"
                    fill="rgba(158,183,189,0.35)"
                    fontSize="9"
                    fontFamily="var(--font-mono)"
                    letterSpacing="1.6"
                  >
                    WEST
                  </text>
                  <text
                    x="592"
                    y="296"
                    fill="rgba(158,183,189,0.35)"
                    fontSize="9"
                    fontFamily="var(--font-mono)"
                    letterSpacing="1.6"
                  >
                    EAST
                  </text>

                  {WARD_LINKS.map(([fromId, toId]) => {
                    const from = wardLookup.get(fromId);
                    const to = wardLookup.get(toId);
                    if (!from || !to) return null;
                    const active =
                      selectedWard.id === fromId || selectedWard.id === toId;
                    return (
                      <line
                        key={`${fromId}-${toId}`}
                        x1={(from.x / 100) * 640}
                        y1={(from.y / 100) * 400}
                        x2={(to.x / 100) * 640}
                        y2={(to.y / 100) * 400}
                        stroke={
                          active
                            ? 'rgba(94,234,212,0.45)'
                            : 'rgba(158,183,189,0.14)'
                        }
                        strokeWidth={active ? 1.5 : 1}
                        strokeDasharray={active ? undefined : '3 5'}
                      />
                    );
                  })}
                </svg>

                {adjustedWards.map((ward) => {
                  const matches =
                    riskFilter === 'all' || ward.adjustedRisk === riskFilter;
                  const isSelected = ward.id === selectedWard.id;
                  const style = RISK_STYLES[ward.adjustedRisk];

                  return (
                    <button
                      key={ward.id}
                      type="button"
                      onClick={() => setSelectedWardId(ward.id)}
                      style={{ left: `${ward.x}%`, top: `${ward.y}%` }}
                      aria-label={`${ward.name}, ${style.label}, adjusted AQI ${ward.adjustedAqi}, ${ward.reportedCases} reported cases`}
                      aria-pressed={isSelected}
                      className={`group absolute flex min-h-[44px] min-w-[44px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full transition-opacity duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5eead4] ${
                        matches ? 'opacity-100' : 'opacity-25 hover:opacity-70'
                      }`}
                    >
                      {ward.adjustedRisk === 'high' && matches && (
                        <span
                          className={`animate-pulse-ring pointer-events-none absolute h-7 w-7 rounded-full ${style.ring}`}
                          aria-hidden="true"
                        />
                      )}
                      {isSelected && (
                        <span
                          className="pointer-events-none absolute h-8 w-8 rounded-full border-2 border-white/90"
                          aria-hidden="true"
                        />
                      )}
                      <span
                        className={`relative h-3.5 w-3.5 rounded-full border border-white/80 shadow-md transition-transform duration-150 group-hover:scale-115 ${style.dot}`}
                        aria-hidden="true"
                      />
                      <span
                        className={`pointer-events-none absolute top-full mt-0.5 hidden whitespace-nowrap rounded px-1.5 py-0.5 text-xs font-semibold tracking-wide sm:block ${
                          isSelected
                            ? 'bg-white text-[var(--cmd-bg)]'
                            : 'bg-[#08131a]/88 text-[var(--cmd-ink)] border border-white/10'
                        }`}
                        aria-hidden="true"
                      >
                        {ward.name}
                      </span>
                    </button>
                  );
                })}

                <div className="pointer-events-none absolute right-3 bottom-3 flex flex-wrap items-center gap-3 rounded-full border border-[var(--cmd-border)] bg-[#08131a]/88 px-3 py-1.5 text-xs font-medium text-[var(--cmd-ink-muted)] backdrop-blur-sm">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#ef4444]" aria-hidden="true" />
                    High
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#f59e0b]" aria-hidden="true" />
                    Medium
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#10b981]" aria-hidden="true" />
                    Low
                  </span>
                </div>

                <div className="pointer-events-none absolute top-3 right-3 rounded-full border border-[var(--cmd-border)] bg-[#08131a]/85 px-2.5 py-1 text-xs font-semibold tracking-wider text-[#5eead4] uppercase">
                  SIMULATED · Pune
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2" aria-label="Ward quick selector">
                {adjustedWards.map((ward) => {
                  const matches =
                    riskFilter === 'all' || ward.adjustedRisk === riskFilter;
                  const isSelected = ward.id === selectedWard.id;
                  const style = RISK_STYLES[ward.adjustedRisk];
                  return (
                    <button
                      key={`chip-${ward.id}`}
                      type="button"
                      onClick={() => setSelectedWardId(ward.id)}
                      aria-pressed={isSelected}
                      className={`inline-flex min-h-[44px] items-center gap-2 rounded-[var(--r-xs)] border px-3 text-xs font-medium transition-colors duration-150 ${
                        isSelected
                          ? 'border-[#5eead4]/70 bg-[#0d9488]/20 text-white'
                          : matches
                            ? 'border-[var(--cmd-border)] bg-[var(--cmd-surface)] text-[var(--cmd-ink-muted)] hover:border-white/25 hover:text-white'
                            : 'border-[var(--cmd-border)]/50 bg-[var(--cmd-surface)]/40 text-[var(--cmd-ink-muted)]/50 hover:text-[var(--cmd-ink-muted)]'
                      }`}
                    >
                      <span className={`h-2 w-2 rounded-full ${style.dot}`} aria-hidden="true" />
                      <span>{ward.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-4 rounded-[var(--r-md)] border border-[var(--cmd-border)] bg-[var(--cmd-surface)] p-5 lg:col-span-5">
              {filteredWards.length === 0 ? (
                <div className="flex flex-col items-start gap-3 rounded-[var(--r-sm)] border border-[#f59e0b]/30 bg-[#f59e0b]/10 p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#fcd34d]">
                    <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
                    No wards match this filter at {aqiMultiplier.toFixed(1)}× AQI
                  </div>
                  <p className="text-sm text-[var(--cmd-ink-muted)]">
                    Showing last inspected ward below for reference. Reset the filter to inspect all
                    active corridors.
                  </p>
                  <button
                    type="button"
                    onClick={handleResetControls}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--r-xs)] border border-[#f59e0b]/40 bg-[#f59e0b]/15 px-3.5 text-sm font-medium text-[#fde68a] transition-colors duration-150 hover:bg-[#f59e0b]/25"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    Reset filter &amp; slider
                  </button>
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono-num text-xs font-semibold tracking-wider text-[var(--cmd-ink-muted)] uppercase">
                  SIMULATED · Representative Pune Ward Data
                </span>
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${selectedStyle.badge}`}
                >
                  {selectedStyle.label}
                </span>
              </div>

              <div>
                <h3 className="font-display flex items-center gap-2 text-2xl font-bold text-white">
                  <MapPin className="h-5 w-5 shrink-0 text-[#5eead4]" aria-hidden="true" />
                  {selectedWard.name}
                </h3>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-[var(--cmd-ink-muted)]">
                  <span>{selectedWard.zone}</span>
                  {selectedWard.riskChanged && (
                    <span className="rounded bg-white/10 px-1.5 py-0.5 text-xs font-medium text-[#5eead4]">
                      Shifted from {selectedWard.risk}
                    </span>
                  )}
                </p>
              </div>

              <div className="rounded-[var(--r-sm)] border border-[var(--cmd-border)] bg-[var(--cmd-bg)]/70 px-3.5 py-2.5">
                <p className="text-xs font-medium tracking-wide text-[var(--cmd-ink-muted)] uppercase">
                  Dominant Signal
                </p>
                <p className="mt-0.5 text-sm font-semibold text-white">
                  {selectedWard.dominantSignal}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-[var(--r-sm)] border border-[var(--cmd-border)] bg-[var(--cmd-elevated)]/55 p-3">
                  <p className="text-xs font-medium text-[var(--cmd-ink-muted)]">
                    Reported Cases
                  </p>
                  <p className="font-mono-num mt-1 text-2xl font-bold text-white">
                    {selectedWard.reportedCases}
                  </p>
                </div>

                <div className="rounded-[var(--r-sm)] border border-[var(--cmd-border)] bg-[var(--cmd-elevated)]/55 p-3">
                  <p className="flex items-center justify-between gap-1 text-xs font-medium text-[var(--cmd-ink-muted)]">
                    <span>Adjusted AQI</span>
                    <span className="text-xs text-[#5eead4]">
                      {getAqiBandLabel(selectedWard.adjustedAqi)}
                    </span>
                  </p>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-mono-num text-2xl font-bold text-white">
                      {selectedWard.adjustedAqi}
                    </span>
                    {aqiMultiplier !== 1 && (
                      <span className="font-mono-num text-xs text-[var(--cmd-ink-muted)]">
                        base {selectedWard.aqi}
                      </span>
                    )}
                  </div>
                </div>

                <div className="rounded-[var(--r-sm)] border border-[var(--cmd-border)] bg-[var(--cmd-elevated)]/55 p-3">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-[var(--cmd-ink-muted)]">
                    <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                    PHCs Active
                  </p>
                  <p className="font-mono-num mt-1 text-xl font-bold text-white">
                    {selectedWard.phcCount}
                  </p>
                </div>

                <div className="rounded-[var(--r-sm)] border border-[var(--cmd-border)] bg-[var(--cmd-elevated)]/55 p-3">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-[var(--cmd-ink-muted)]">
                    {isPositiveTrend ? (
                      <TrendingUp className="h-3.5 w-3.5 text-[#fca5a5]" aria-hidden="true" />
                    ) : (
                      <TrendingDown className="h-3.5 w-3.5 text-[#6ee7b7]" aria-hidden="true" />
                    )}
                    Weekly Trend
                  </p>
                  <p
                    className={`font-mono-num mt-1 text-xl font-bold ${
                      isPositiveTrend ? 'text-[#fca5a5]' : 'text-[#6ee7b7]'
                    }`}
                  >
                    {selectedWard.trendDelta}
                  </p>
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-[var(--cmd-ink-muted)]">
                  <span>AQI Stress Load</span>
                  <span className="font-mono-num">{selectedWard.adjustedAqi} / 350</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className={`h-full rounded-full transition-all duration-200 ${selectedStyle.bar}`}
                    style={{ width: `${aqiPercent}%` }}
                  />
                </div>
              </div>

              <div className={`rounded-[var(--r-sm)] border p-3.5 ${selectedStyle.advisoryBorder}`}>
                <p className="flex items-center gap-2 text-xs font-semibold tracking-wide text-white uppercase">
                  {selectedWard.adjustedRisk === 'high' ? (
                    <AlertTriangle className="h-4 w-4 shrink-0 text-[#fca5a5]" aria-hidden="true" />
                  ) : selectedWard.adjustedRisk === 'low' ? (
                    <ShieldCheck className="h-4 w-4 shrink-0 text-[#6ee7b7]" aria-hidden="true" />
                  ) : (
                    <Info className="h-4 w-4 shrink-0 text-[#fcd34d]" aria-hidden="true" />
                  )}
                  Localized Public-Health Advisory
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-[#e6f2f1]">
                  {selectedWard.advisory}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 divide-y divide-[var(--cmd-border)] border-t border-[var(--cmd-border)] bg-[var(--cmd-surface)]/70 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <div className="px-5 py-3.5">
              <p className="text-xs font-medium text-[var(--cmd-ink-muted)]">
                Wards Shown
              </p>
              <p className="font-mono-num mt-0.5 text-lg font-bold text-white">
                {filteredWards.length}{' '}
                <span className="text-xs font-normal text-[var(--cmd-ink-muted)]">
                  / {adjustedWards.length}
                </span>
              </p>
            </div>
            <div className="border-l border-[var(--cmd-border)] px-5 py-3.5 sm:border-l-0">
              <p className="text-xs font-medium text-[var(--cmd-ink-muted)]">
                Total Cases
              </p>
              <p className="font-mono-num mt-0.5 text-lg font-bold text-white">
                {summary.totalCases}
              </p>
            </div>
            <div className="px-5 py-3.5">
              <p className="text-xs font-medium text-[var(--cmd-ink-muted)]">
                Avg Adjusted AQI
              </p>
              <p className="font-mono-num mt-0.5 text-lg font-bold text-[#5eead4]">
                {summary.avgAqi}
              </p>
            </div>
            <div className="border-l border-[var(--cmd-border)] px-5 py-3.5 sm:border-l-0">
              <p className="text-xs font-medium text-[var(--cmd-ink-muted)]">
                High-Risk Wards
              </p>
              <p className="font-mono-num mt-0.5 text-lg font-bold text-[#fca5a5]">
                {summary.highCount}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
