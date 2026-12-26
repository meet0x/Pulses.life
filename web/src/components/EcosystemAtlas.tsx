'use client';

import { type KeyboardEvent, type ReactElement, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Database,
  FolderGit2,
  Layers,
  MessageSquare,
  Mic,
  Siren,
  Smartphone,
} from 'lucide-react';
import { ECOSYSTEM_MODULES } from '../data/siteContent';
import type { EcosystemModule } from '../types/pulses';

function ModuleIcon({ id, className }: { id: string; className: string }): ReactElement {
  switch (id) {
    case 'voice-rag':
      return <Mic className={className} aria-hidden="true" />;
    case 'dispatch':
      return <Siren className={className} aria-hidden="true" />;
    case 'whatsapp':
      return <MessageSquare className={className} aria-hidden="true" />;
    case 'swasthic':
      return <Smartphone className={className} aria-hidden="true" />;
    case 'aikosh':
      return <Database className={className} aria-hidden="true" />;
    default:
      return <Layers className={className} aria-hidden="true" />;
  }
}

export function EcosystemAtlas(): ReactElement {
  const [activeId, setActiveId] = useState<string>(ECOSYSTEM_MODULES[0].id);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const activeIndex = Math.max(
    0,
    ECOSYSTEM_MODULES.findIndex((mod) => mod.id === activeId),
  );
  const activeModule: EcosystemModule = ECOSYSTEM_MODULES[activeIndex];
  const pipelineStages = activeModule.architectureLine
    .split('→')
    .map((stage) => stage.trim())
    .filter(Boolean);

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const lastIndex = ECOSYSTEM_MODULES.length - 1;
    let nextIndex = index;

    if (event.key === 'ArrowRight') nextIndex = index === lastIndex ? 0 : index + 1;
    else if (event.key === 'ArrowLeft') nextIndex = index === 0 ? lastIndex : index - 1;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = lastIndex;
    else return;

    event.preventDefault();
    const nextModule = ECOSYSTEM_MODULES[nextIndex];
    setActiveId(nextModule.id);
    tabRefs.current[nextIndex]?.focus();
  };

  return (
    <section
      id="ecosystem"
      className="border-b border-[var(--border)] bg-[var(--surface-muted)] py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-semibold tracking-wide text-[var(--brand-blue)] uppercase">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            Complete Multi-Module Repository
          </p>
          <h2 className="font-display mt-4 text-3xl font-bold tracking-tight text-[var(--ink)] sm:text-4xl lg:text-[2.65rem] lg:leading-[1.12]">
            Five Systems Working as One Health Layer
          </h2>
          <p className="mt-3 max-w-[62ch] text-base leading-relaxed text-[var(--ink-secondary)] sm:text-lg">
            Every surface in the Pulses.life repository shares clinical guardrails, sovereign
            hospital datasets, and multilingual triage—so citizens reach the right care whether
            they speak into a web app, message on WhatsApp, or trigger an emergency dispatch.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Pulses.life repository modules"
          className="mt-10 flex gap-2 overflow-x-auto pb-2 md:flex-wrap md:overflow-visible md:pb-0"
        >
          {ECOSYSTEM_MODULES.map((mod, index) => {
            const isSelected = mod.id === activeModule.id;
            return (
              <button
                key={mod.id}
                ref={(el) => {
                  tabRefs.current[index] = el;
                }}
                id={`ecosystem-tab-${mod.id}`}
                role="tab"
                type="button"
                aria-selected={isSelected}
                aria-controls={`ecosystem-panel-${mod.id}`}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => setActiveId(mod.id)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
                className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors duration-150 ${
                  isSelected
                    ? 'border-[var(--ink)] bg-[var(--ink)] text-white'
                    : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--brand-blue)] hover:text-[var(--ink)]'
                }`}
              >
                <ModuleIcon
                  id={mod.id}
                  className={`h-4 w-4 shrink-0 ${
                    isSelected ? 'text-[#5eead4]' : 'text-[var(--brand-teal-text)]'
                  }`}
                />
                <span className="whitespace-nowrap">{mod.badge}</span>
              </button>
            );
          })}
        </div>

        <article
          id={`ecosystem-panel-${activeModule.id}`}
          role="tabpanel"
          aria-labelledby={`ecosystem-tab-${activeModule.id}`}
          className="mt-5 rounded-[var(--r-lg)] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-sm)] sm:p-8"
        >
          <div className="flex flex-col gap-4 border-b border-[var(--border)] pb-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brand-blue-soft)] px-3 py-1 text-xs font-semibold text-[var(--brand-blue)]">
                  <ModuleIcon id={activeModule.id} className="h-3.5 w-3.5" />
                  {activeModule.badge}
                </span>
                <span className="font-mono-num inline-flex items-center gap-1.5 rounded-[var(--r-xs)] border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs font-medium text-[var(--ink)]">
                  <FolderGit2 className="h-3.5 w-3.5 text-[var(--brand-teal-text)]" aria-hidden="true" />
                  {activeModule.repoPath}
                </span>
              </div>

              <h3 className="font-display mt-4 text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl">
                {activeModule.title}
              </h3>
              <p className="mt-1.5 text-xs font-semibold tracking-wide text-[var(--ink-muted)] uppercase">
                {activeModule.runtime}
              </p>
              <p className="mt-4 text-base leading-relaxed text-[var(--ink-secondary)]">
                {activeModule.summary}
              </p>
            </div>

            <div className="shrink-0 rounded-[var(--r-xs)] border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2.5">
              <p className="text-xs font-semibold tracking-wider text-[var(--ink-muted)] uppercase">
                Runtime Footprint
              </p>
              <p className="font-mono-num mt-0.5 text-xs font-semibold text-[var(--ink)]">
                {activeModule.portInfo}
              </p>
            </div>
          </div>

          <div className="mt-6">
            <p className="text-xs font-semibold tracking-wider text-[var(--ink-muted)] uppercase">
              Architecture Pipeline
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {pipelineStages.map((stage, idx) => (
                <div key={`${activeModule.id}-stage-${idx}`} className="flex items-center gap-2">
                  <span className="rounded-[var(--r-xs)] border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] sm:text-[13px]">
                    {stage}
                  </span>
                  {idx < pipelineStages.length - 1 && (
                    <ArrowRight
                      className="h-3.5 w-3.5 shrink-0 text-[var(--brand-teal-text)]"
                      aria-hidden="true"
                    />
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="mt-7">
            <p className="text-xs font-semibold tracking-wider text-[var(--ink-muted)] uppercase">
              Key Capabilities
            </p>
            <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {activeModule.capabilities.map((capability) => (
                <li
                  key={capability}
                  className="flex items-start gap-2.5 rounded-[var(--r-sm)] border border-[var(--border)] bg-[var(--bg)]/70 p-3.5 text-sm leading-snug text-[var(--ink)]"
                >
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-emerald)]"
                    aria-hidden="true"
                  />
                  <span>{capability}</span>
                </li>
              ))}
            </ul>
          </div>
        </article>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {ECOSYSTEM_MODULES.map((mod) => {
            const isSelected = mod.id === activeModule.id;
            return (
              <button
                key={`overview-${mod.id}`}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setActiveId(mod.id)}
                className={`flex min-h-[44px] flex-col items-start rounded-[var(--r-sm)] border p-4 text-left transition-colors duration-150 ${
                  isSelected
                    ? 'border-[var(--brand-teal)] bg-[var(--surface)] shadow-[var(--shadow-sm)]'
                    : 'border-[var(--border)] bg-[var(--surface)]/75 hover:border-[var(--border-strong)] hover:bg-[var(--surface)]'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-[var(--r-xs)] ${
                      isSelected
                        ? 'bg-[var(--brand-teal-soft)] text-[var(--brand-teal-text)]'
                        : 'bg-[var(--surface-muted)] text-[var(--ink-secondary)]'
                    }`}
                  >
                    <ModuleIcon id={mod.id} className="h-4 w-4" />
                  </span>
                  <span className="text-xs font-semibold text-[var(--ink-muted)]">
                    {mod.badge}
                  </span>
                </div>
                <p className="font-display mt-3 text-sm font-bold leading-snug text-[var(--ink)]">
                  {mod.title}
                </p>
                <p className="font-mono-num mt-1.5 text-xs text-[var(--brand-blue)]">
                  {mod.repoPath}
                </p>
                <p className="font-mono-num mt-auto pt-2 text-xs text-[var(--ink-muted)]">
                  {mod.portInfo}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
