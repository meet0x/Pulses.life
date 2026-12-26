'use client';

import { useMemo, useState } from 'react';
import type { JSX } from 'react';
import {
  Activity,
  Ambulance,
  ArrowRight,
  Mic,
  PhoneCall,
  ShieldAlert,
} from 'lucide-react';
import { SCHEDULED_LANGUAGE_CHIPS, TRIAGE_PRESETS } from '@/data/triageData';
import { analyzeSymptomInput } from '@/lib/severityParser';
import type { SeverityLevel } from '@/types/pulses';
import { PulseWaveform } from './PulseWaveform';

interface HeroSectionProps {
  onEscalateToDispatch: (specialist: string, requireTrauma: boolean) => void;
}

const PREVIEW_PRESETS = TRIAGE_PRESETS.slice(0, 3);

const SEVERITY_STYLES: Record<SeverityLevel, { pill: string; dot: string; label: string }> = {
  CRITICAL: {
    pill: 'bg-[var(--emergency-soft)] text-[var(--emergency-dark)] border-[var(--emergency)]/30',
    dot: 'bg-[var(--emergency)]',
    label: 'CRITICAL · 108',
  },
  MODERATE: {
    pill: 'bg-[var(--warning-soft)] text-[var(--warning)] border-[var(--warning)]/30',
    dot: 'bg-[var(--warning)]',
    label: 'MODERATE',
  },
  LOW: {
    pill: 'bg-[var(--safe-soft)] text-[var(--safe)] border-[var(--safe)]/30',
    dot: 'bg-[var(--safe)]',
    label: 'LOW · OPD',
  },
};

const HELPLINES = [
  { number: '108', label: 'Ambulance', urgent: true },
  { number: '104', label: 'Health Helpline', urgent: false },
  { number: '112', label: 'National Emergency', urgent: false },
] as const;

export function HeroSection({ onEscalateToDispatch }: HeroSectionProps): JSX.Element {
  const [selectedPresetId, setSelectedPresetId] = useState<string>(PREVIEW_PRESETS[0].id);

  const activePreset = useMemo(
    () => PREVIEW_PRESETS.find((item) => item.id === selectedPresetId) ?? PREVIEW_PRESETS[0],
    [selectedPresetId],
  );

  const previewResult = useMemo(
    () => analyzeSymptomInput(activePreset.phrase, activePreset.language),
    [activePreset],
  );

  const totalLatencyMs = useMemo(
    () => previewResult.traceSteps.reduce((sum, step) => sum + step.latencyMs, 0),
    [previewResult],
  );

  const severityMeta = SEVERITY_STYLES[previewResult.severity];

  const handleEscalate = () => {
    onEscalateToDispatch(previewResult.specialistRequired, false);
    const dispatchEl = document.getElementById('dispatch-lab');
    dispatchEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section
      id="top"
      className="ecg-grid-bg relative overflow-x-clip border-b border-[var(--border)]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none hidden"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none hidden"
      />

      <div className="relative mx-auto max-w-7xl px-4 pb-10 pt-10 sm:px-6 md:pb-14 md:pt-14 lg:px-8 lg:pb-16 lg:pt-16">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left column — Editorial pitch */}
          <div className="lg:col-span-7">
            <p className="font-mono-num text-xs font-semibold tracking-[0.06em] uppercase text-[var(--brand-teal-text)]">
              Open Public Health Infrastructure · Built for Bharat
            </p>

            <h1 className="font-display mt-3 text-[2.25rem] font-extrabold leading-[1.06] tracking-[-0.03em] text-[var(--ink)] sm:text-5xl lg:text-[3.6rem]">
              Speak in your language.{' '}
              <span className="brand-gradient-text">Reach the right care</span> in time.
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)] sm:text-lg">
              Voice-first triage across <strong>22+ scheduled Indian languages</strong>, grounded
              in verified clinical RAG guidance, sovereign AIKosh hospital routing, and zero-install
              WhatsApp access for every district.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <a
                href="#voice-studio"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[var(--brand-blue)] px-6 text-sm font-semibold text-white shadow-[var(--shadow-sm)] transition hover:bg-[var(--brand-blue-hover)] sm:text-[15px]"
              >
                <Mic className="h-4 w-4 shrink-0" aria-hidden="true" />
                Try Live Voice Triage
              </a>
              <a
                href="#dispatch-lab"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-[var(--border-strong)] bg-white px-6 text-sm font-semibold text-[var(--ink)] shadow-[var(--shadow-xs)] transition hover:border-[var(--brand-teal)] hover:bg-[var(--surface-muted)] sm:text-[15px]"
              >
                <Ambulance className="h-4 w-4 shrink-0 text-[var(--brand-teal-text)]" aria-hidden="true" />
                Open Dispatch Lab
              </a>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-2.5 border-t border-[var(--border)] pt-5">
              <span className="mr-1 text-xs font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
                24×7 Helplines
              </span>
              {HELPLINES.map((line) => (
                <a
                  key={line.number}
                  href={`tel:${line.number}`}
                  className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-colors ${
                    line.urgent
                      ? 'border-[var(--emergency)]/35 bg-[var(--emergency-soft)] text-[var(--emergency-dark)] hover:bg-[var(--emergency)] hover:text-white'
                      : 'border-[var(--border)] bg-white text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]'
                  }`}
                >
                  <PhoneCall className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="font-mono-num font-bold">{line.number}</span>
                  <span className="text-xs opacity-85">{line.label}</span>
                </a>
              ))}
            </div>
          </div>

          {/* Right column — Interactive 3-Second Triage Preview Card */}
          <div className="lg:col-span-5">
            <div className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-md)] sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="relative flex h-2.5 w-2.5">
                    <span
                      className={`animate-pulse-ring absolute inline-flex h-full w-full rounded-full ${
                        previewResult.isEmergency
                          ? 'bg-[var(--emergency)]'
                          : 'bg-[var(--brand-emerald)]'
                      }`}
                    />
                    <span
                      className={`relative inline-flex h-2.5 w-2.5 rounded-full ${
                        previewResult.isEmergency
                          ? 'bg-[var(--emergency)]'
                          : 'bg-[var(--brand-emerald)]'
                      }`}
                    />
                  </span>
                  <span className="font-display text-sm font-bold text-[var(--ink)]">
                    Live 3-Second Triage Preview
                  </span>
                </div>
                <span className="font-mono-num rounded-full bg-[var(--surface-muted)] px-2.5 py-1 text-xs font-semibold text-[var(--ink-secondary)]">
                  {totalLatencyMs} ms
                </span>
              </div>

              {/* 3 quick native phrase switcher pills */}
              <div
                className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3"
                role="group"
                aria-label="Sample native symptom phrases"
              >
                {PREVIEW_PRESETS.map((preset) => {
                  const isActive = preset.id === activePreset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setSelectedPresetId(preset.id)}
                      className={`flex min-h-[44px] flex-col items-start justify-center rounded-xl border px-3 py-2 text-left transition-all ${
                        isActive
                          ? 'border-[var(--brand-blue)] bg-[var(--brand-blue-soft)] text-[var(--ink)] shadow-[var(--shadow-xs)]'
                          : 'border-[var(--border)] bg-[var(--bg)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:bg-white'
                      }`}
                    >
                      <span className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                        {preset.languageNative}
                      </span>
                      <span className="mt-0.5 line-clamp-1 text-xs font-semibold text-[var(--ink)]">
                        {preset.phrase}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Waveform monitor frame */}
              <div
                className={`mt-4 rounded-2xl border px-3 py-2.5 transition-colors ${
                  previewResult.isEmergency
                    ? 'border-[var(--emergency)]/25 bg-[var(--emergency-soft)]/55'
                    : 'border-[var(--border)] bg-[var(--bg)]'
                }`}
              >
                <div className="h-14 w-full">
                  <PulseWaveform active emergency={previewResult.isEmergency} />
                </div>
                <div className="mt-1 flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[var(--ink)]">“{activePreset.phrase}”</span>
                  <span className="shrink-0 text-[var(--ink-muted)]">
                    {activePreset.translationEn}
                  </span>
                </div>
              </div>

              {/* Detected script & severity */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1 text-xs font-semibold text-[var(--ink-secondary)]">
                    <Activity className="h-3.5 w-3.5 text-[var(--brand-teal-text)]" aria-hidden="true" />
                    Script: <span className="font-mono-num uppercase">{previewResult.detectedLanguage}</span>
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold ${severityMeta.pill}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${severityMeta.dot}`} />
                    {severityMeta.label}
                  </span>
                </div>
                <span className="text-xs font-medium text-[var(--ink-muted)]">
                  {previewResult.specialistRequired}
                </span>
              </div>

              {/* 4 compact pipeline latencies */}
              <div className="mt-4 grid grid-cols-2 gap-2">
                {previewResult.traceSteps.map((step) => (
                  <div
                    key={step.stage}
                    className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-[var(--ink-secondary)]">
                        {step.stage}
                      </span>
                      <span className="font-mono-num shrink-0 text-xs font-bold text-[var(--brand-blue)]">
                        {step.latencyMs}ms
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Action footer */}
              <div className="mt-4">
                {previewResult.isEmergency ? (
                  <button
                    type="button"
                    onClick={handleEscalate}
                    className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[var(--emergency)] px-4 text-sm font-semibold text-white shadow-[var(--shadow-xs)] transition hover:bg-[var(--emergency-dark)]"
                  >
                    <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Escalate to {previewResult.specialistRequired} Dispatch
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </button>
                ) : (
                  <a
                    href="#voice-studio"
                    className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface-muted)] px-4 text-sm font-semibold text-[var(--ink)] transition hover:border-[var(--brand-teal)] hover:bg-[var(--brand-teal-soft)]"
                  >
                    Open full voice workbench
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom strip — 22 Scheduled Languages */}
        <div className="mt-10 border-t border-[var(--border)] pt-6 md:mt-12">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-5">
            <span className="shrink-0 text-xs font-semibold uppercase tracking-[0.09em] text-[var(--ink-muted)]">
              22 Scheduled Languages
            </span>
            <div className="flex flex-wrap gap-1.5">
              {SCHEDULED_LANGUAGE_CHIPS.map((lang) => (
                <span
                  key={lang}
                  className="inline-flex items-center rounded-full border border-[var(--border)] bg-white/85 px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)]"
                >
                  {lang}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
