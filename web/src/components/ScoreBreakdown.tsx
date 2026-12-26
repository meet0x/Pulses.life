'use client';

import type { JSX } from 'react';
import { useState } from 'react';
import {
  Activity,
  BedDouble,
  Clock,
  Navigation,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { HospitalScore } from '../types/pulses';

const WEIGHT_SEGMENTS = [
  { key: 'distanceScore', label: 'Distance', max: 45, color: '#3b82f6' },
  { key: 'specialistScore', label: 'Specialist', max: 30, color: '#10b981' },
  { key: 'bedScore', label: 'Beds', max: 15, color: '#14b8a6' },
  { key: 'loadScore', label: 'Load', max: 10, color: '#f59e0b' },
] as const;

export function ScoreBreakdown({
  scores,
  winnerHospitalId,
  excludedIds,
  onSelectHospital,
  onRejectHospital,
  onRestoreAll,
}: {
  scores: HospitalScore[];
  winnerHospitalId: string;
  excludedIds: string[];
  onSelectHospital: (id: string) => void;
  onRejectHospital: (id: string) => void;
  onRestoreAll: () => void;
}): JSX.Element {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const handleSelect = (id: string) => {
    setSelectedId(id);
    onSelectHospital(id);
  };

  const canReject = scores.length > 1;

  return (
    <div className="rounded-2xl border border-[var(--cmd-border)] bg-[var(--cmd-surface)] p-4 shadow-lg sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
        <div className="min-w-0">
          <h3 className="font-display text-base font-semibold tracking-tight text-[var(--cmd-ink)]">
            100-Point Hospital Ranking
          </h3>
          <p className="text-xs text-[var(--cmd-ink-muted)]">
            Live weighted score · Select a row to inspect on map
          </p>
        </div>

        {excludedIds.length > 0 && (
          <button
            type="button"
            onClick={onRestoreAll}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-teal-400/35 bg-teal-500/10 px-3 text-xs font-semibold text-teal-200 transition-colors hover:bg-teal-500/20 sm:min-h-[34px]"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Restore {excludedIds.length} excluded</span>
          </button>
        )}
      </div>

      <div
        className="mb-3.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl border border-white/[0.06] bg-[var(--cmd-elevated)]/65 px-3 py-2 text-xs text-[var(--cmd-ink-muted)]"
        aria-label="Scoring weights legend"
      >
        {WEIGHT_SEGMENTS.map((seg) => (
          <span key={seg.key} className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 shrink-0 rounded-sm"
              style={{ backgroundColor: seg.color }}
            />
            <span className="font-medium text-[var(--cmd-ink)]">{seg.label}</span>
            <span className="font-mono-num text-[var(--cmd-ink-muted)]">/{seg.max}</span>
          </span>
        ))}
      </div>

      <ul className="space-y-2.5" aria-label="Ranked Pune hospitals">
        {scores.map((item, index) => {
          const isWinner = item.hospitalId === winnerHospitalId;
          const isSelected = selectedId === item.hospitalId;
          const showReject = isWinner || isSelected;

          return (
            <li
              key={item.hospitalId}
              className={`rounded-xl border transition-colors duration-150 ${
                isWinner
                  ? 'border-emerald-400/60 bg-emerald-500/[0.08] shadow-[0_0_0_1px_rgba(16,185,129,0.2)]'
                  : isSelected
                    ? 'border-sky-400/50 bg-[var(--cmd-elevated)]'
                    : 'border-[var(--cmd-border)] bg-[var(--cmd-elevated)]/55 hover:border-white/25 hover:bg-[var(--cmd-elevated)]'
              }`}
            >
              <button
                type="button"
                onClick={() => handleSelect(item.hospitalId)}
                className="flex min-h-[44px] w-full flex-col gap-2.5 p-3 text-left sm:p-3.5"
                aria-pressed={isSelected || isWinner}
              >
                <div className="flex w-full items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`font-mono-num inline-flex h-5 min-w-[20px] items-center justify-center rounded-md px-1.5 text-xs font-semibold ${
                          isWinner
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-white/10 text-[var(--cmd-ink-muted)]'
                        }`}
                      >
                        #{index + 1}
                      </span>
                      <span className="truncate font-display text-sm font-semibold text-[var(--cmd-ink)]">
                        {item.shortName}
                      </span>
                      {isWinner && (
                        <span className="inline-flex items-center rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-emerald-300 ring-1 ring-emerald-400/40">
                          Optimal Match
                        </span>
                      )}
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      {item.cghsVerified && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2 py-0.5 text-xs font-semibold text-sky-200 ring-1 ring-sky-400/25">
                          <ShieldCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
                          CGHS
                        </span>
                      )}
                      {item.isLevel1Trauma && (
                        <span className="inline-flex items-center rounded-full bg-red-500/15 px-2 py-0.5 text-xs font-semibold text-red-200 ring-1 ring-red-400/30">
                          Level-1 Trauma
                        </span>
                      )}
                      {!item.hasSpecialist && (
                        <span className="inline-flex items-center rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-200 ring-1 ring-amber-400/25">
                          {item.specialistScore > 0 ? 'General fallback' : 'No specialist'}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <div
                      className={`font-mono-num text-xl font-bold leading-none ${
                        isWinner ? 'text-emerald-300' : 'text-[var(--cmd-ink)]'
                      }`}
                    >
                      {item.totalScore}
                    </div>
                    <div className="font-mono-num mt-0.5 text-xs text-[var(--cmd-ink-muted)]">
                      / 100 pts
                    </div>
                  </div>
                </div>

                <div className="w-full space-y-1.5">
                  <div
                    className="flex h-2.5 w-full overflow-hidden rounded-full bg-white/[0.08]"
                    role="img"
                    aria-label={`Score breakdown: Distance ${item.distanceScore}/45, Specialist ${item.specialistScore}/30, Beds ${item.bedScore}/15, Load ${item.loadScore}/10`}
                  >
                    {WEIGHT_SEGMENTS.map((seg) => {
                      const val = item[seg.key];
                      if (val <= 0) return null;
                      return (
                        <div
                          key={seg.key}
                          style={{
                            width: `${val}%`,
                            backgroundColor: seg.color,
                          }}
                          className="h-full transition-all duration-300"
                          title={`${seg.label}: ${val}/${seg.max}`}
                        />
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs">
                    <div className="font-mono-num flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[var(--cmd-ink-muted)]">
                      <span className="inline-flex items-center gap-1">
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 rounded-full bg-[#3b82f6]"
                        />
                        {item.distanceScore}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 rounded-full bg-[#10b981]"
                        />
                        {item.specialistScore}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 rounded-full bg-[#14b8a6]"
                        />
                        {item.bedScore}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 rounded-full bg-[#f59e0b]"
                        />
                        {item.loadScore}
                      </span>
                    </div>

                    <div className="font-mono-num flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[var(--cmd-ink-muted)]">
                      <span className="inline-flex items-center gap-1" title="Distance">
                        <Navigation className="h-3 w-3 shrink-0 text-sky-400" aria-hidden="true" />
                        {item.distanceKm} km
                      </span>
                      <span className="inline-flex items-center gap-1" title="Estimated travel time">
                        <Clock className="h-3 w-3 shrink-0 text-teal-400" aria-hidden="true" />
                        {item.etaMinutes}m
                      </span>
                      <span className="inline-flex items-center gap-1" title="Available beds">
                        <BedDouble
                          className="h-3 w-3 shrink-0 text-emerald-400"
                          aria-hidden="true"
                        />
                        {item.bedsAvailable}/{item.bedsTotal}
                      </span>
                      <span className="inline-flex items-center gap-1" title="Hospital load">
                        <Activity className="h-3 w-3 shrink-0 text-amber-400" aria-hidden="true" />
                        {item.currentLoad}%
                      </span>
                    </div>
                  </div>
                </div>
              </button>

              {showReject && (
                <div className="flex items-center justify-between gap-2 border-t border-white/[0.08] px-3 py-2 sm:px-3.5">
                  <span className="text-xs text-[var(--cmd-ink-muted)]">
                    {canReject
                      ? 'Simulate ER diversion or bay full'
                      : 'Last active candidate remaining'}
                  </span>
                  <button
                    type="button"
                    disabled={!canReject}
                    onClick={() => onRejectHospital(item.hospitalId)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-red-400/35 bg-red-500/10 px-3 text-xs font-semibold text-red-200 transition-colors hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-[34px]"
                  >
                    <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Reject &amp; Re-route</span>
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
