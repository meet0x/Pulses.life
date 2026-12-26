'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Ambulance,
  ArrowRight,
  MapPin,
  PhoneCall,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { PATIENT_PRESETS } from '@/data/hospitals';
import { TRIAGE_PRESETS } from '@/data/triageData';

interface LiveCommandPaletteProps {
  onEscalateToDispatch: (specialist: string, requireTrauma: boolean) => void;
}

interface PaletteItem {
  id: string;
  group: string;
  label: string;
  hint: string;
  action: () => void;
  kind: 'emergency' | 'nav' | 'route';
}

export function LiveCommandPalette({ onEscalateToDispatch }: LiveCommandPaletteProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (open) {
      setQuery('');
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const jump = (id: string) => {
    setOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const items: PaletteItem[] = [
    {
      id: 'sos-108',
      group: 'Emergency',
      label: 'Call 108 National Ambulance',
      hint: 'tel:108',
      kind: 'emergency',
      action: () => {
        setOpen(false);
        window.location.href = 'tel:108';
      },
    },
    {
      id: 'esc-cardiac',
      group: 'Live Dispatch',
      label: 'Simulate Cardiac Emergency → Cardiologist',
      hint: 'Auto-route',
      kind: 'route',
      action: () => {
        setOpen(false);
        onEscalateToDispatch('Cardiologist', false);
      },
    },
    {
      id: 'esc-trauma',
      group: 'Live Dispatch',
      label: 'Simulate Road Trauma → Level-1 Only',
      hint: 'Trauma filter',
      kind: 'route',
      action: () => {
        setOpen(false);
        onEscalateToDispatch('Trauma Surgeon', true);
      },
    },
    {
      id: 'esc-neuro',
      group: 'Live Dispatch',
      label: 'Simulate Stroke Alert → Neurologist',
      hint: 'Auto-route',
      kind: 'route',
      action: () => {
        setOpen(false);
        onEscalateToDispatch('Neurologist', false);
      },
    },
    ...TRIAGE_PRESETS.slice(0, 3).map((p) => ({
      id: `preset-${p.id}`,
      group: 'Voice Phrases',
      label: `${p.phrase} — ${p.translationEn}`,
      hint: p.languageNative,
      kind: 'nav' as const,
      action: () => jump('voice-studio'),
    })),
    ...PATIENT_PRESETS.map((area) => ({
      id: `area-${area.id}`,
      group: 'Pune Corridors',
      label: `Open Dispatch Lab (${area.label})`,
      hint: area.area,
      kind: 'route' as const,
      action: () => jump('dispatch-lab'),
    })),
    {
      id: 'nav-live-desk',
      group: 'Jump To',
      label: 'Live 3-Screen Sync Desk (API)',
      hint: '#live-desk',
      kind: 'nav',
      action: () => jump('live-desk'),
    },
    {
      id: 'nav-city',
      group: 'Jump To',
      label: 'City Ward Health Surveillance',
      hint: '#city-intelligence',
      kind: 'nav',
      action: () => jump('city-intelligence'),
    },
    {
      id: 'nav-eco',
      group: 'Jump To',
      label: '5-Module Ecosystem Atlas',
      hint: '#ecosystem',
      kind: 'nav',
      action: () => jump('ecosystem'),
    },
    {
      id: 'nav-faq',
      group: 'Jump To',
      label: 'Safety & Privacy FAQ',
      hint: '#faq',
      kind: 'nav',
      action: () => jump('faq'),
    },
  ];

  const q = query.trim().toLowerCase();
  const filtered = q
    ? items.filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.group.toLowerCase().includes(q) ||
          item.hint.toLowerCase().includes(q),
      )
    : items;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open quick command palette (Ctrl+K)"
        className="fixed bottom-4 right-4 z-40 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--border-strong)] bg-white/95 px-4 text-xs font-semibold text-[var(--ink)] shadow-[var(--shadow-md)] backdrop-blur-md transition-transform hover:-translate-y-0.5 hover:border-[var(--brand-blue)]"
      >
        <Search className="h-4 w-4 text-[var(--brand-blue)]" aria-hidden="true" />
        <span>Quick Actions</span>
        <kbd className="font-mono-num hidden rounded border border-[var(--border)] bg-[var(--surface-muted)] px-1.5 py-0.5 text-xs text-[var(--ink-secondary)] sm:inline">
          Ctrl K
        </kbd>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pulses.life Quick Command Palette"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-[100] flex items-start justify-center bg-[#08131a]/65 px-4 pt-20 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--border)] bg-white shadow-[var(--shadow-lg)]"
          >
            <div className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3">
              <Sparkles className="h-4 w-4 shrink-0 text-[var(--brand-blue)]" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search symptoms, Pune corridors, or emergency actions…"
                className="w-full bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close command palette"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-muted)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-[var(--ink-muted)]">
                  No matching commands for “{query}”.
                </p>
              ) : (
                filtered.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={item.action}
                    className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-[var(--surface-muted)]"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      {item.kind === 'emergency' ? (
                        <PhoneCall className="h-4 w-4 shrink-0 text-[#b91c1c]" aria-hidden="true" />
                      ) : item.kind === 'route' ? (
                        <Ambulance className="h-4 w-4 shrink-0 text-[var(--brand-emerald)]" aria-hidden="true" />
                      ) : item.group === 'Pune Corridors' ? (
                        <MapPin className="h-4 w-4 shrink-0 text-[var(--brand-blue)]" aria-hidden="true" />
                      ) : (
                        <Activity className="h-4 w-4 shrink-0 text-[var(--brand-teal-text)]" aria-hidden="true" />
                      )}
                      <span className="truncate text-sm font-medium text-[var(--ink)]">
                        {item.label}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5 text-xs text-[var(--ink-muted)]">
                      <span>{item.hint}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
