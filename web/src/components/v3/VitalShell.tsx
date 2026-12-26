'use client';

import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { ArrowRight, PhoneCall, Search, X } from 'lucide-react';
import type { LegalDocType } from '@/types/pulses';
import { TopBar } from './TopBar';
import { ClayHeroStage } from './ClayHeroStage';
import { VitalFooter } from './VitalFooter';

const LivingCockpit = dynamic(
  () => import('./LivingCockpit').then((mod) => mod.LivingCockpit),
  {
    ssr: false,
    loading: () => (
      <section
        id="cockpit"
        className="bg-[var(--obs-0)] px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="mx-auto max-w-[1320px]">
          <div className="h-[460px] rounded-2xl border border-[var(--obs-line)] bg-white p-6">
            <p className="font-mono-num text-xs tracking-wider text-[var(--obs-ink-muted)] uppercase">
              Loading live cockpit…
            </p>
          </div>
        </div>
      </section>
    ),
  },
);

const LegalModal = dynamic(
  () => import('../LegalModal').then((mod) => mod.LegalModal),
  { ssr: false },
);

const QUICK_LINKS = [
  { label: 'Interactive 3D Hero Pipeline', hint: '#top', href: '#top', urgent: false },
  { label: 'Live Voice & ER Map Cockpit', hint: '#cockpit', href: '#cockpit', urgent: false },
  { label: 'WhatsApp Phone Simulator', hint: '#whatsapp', href: '#whatsapp', urgent: false },
  { label: 'Ward Pulse & 5-Module System', hint: '#system', href: '#system', urgent: false },
  { label: 'Language Wall Manifesto', hint: '#manifesto', href: '#manifesto', urgent: false },
  { label: 'Safety, DPDPA & FAQ', hint: '#trust', href: '#trust', urgent: false },
  { label: 'Request District Pilot', hint: '#pilot', href: '#pilot', urgent: false },
  { label: 'Call 108 Ambulance Now', hint: 'tel:108', href: 'tel:108', urgent: true },
];

interface VitalShellProps {
  manifesto: ReactNode;
  whatsapp: ReactNode;
  cityAndSystem: ReactNode;
  trustAndTeam: ReactNode;
  closingStage: ReactNode;
}

export function VitalShell({
  manifesto,
  whatsapp,
  cityAndSystem,
  trustAndTeam,
  closingStage,
}: VitalShellProps) {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [legalDoc, setLegalDoc] = useState<LegalDocType>(null);
  const [scrollPct, setScrollPct] = useState(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setPaletteOpen(false);
      }
    };
    const onScroll = () => {
      const total = document.documentElement.scrollHeight - window.innerHeight;
      setScrollPct(total > 0 ? Math.min(100, Math.max(0, (window.scrollY / total) * 100)) : 0);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const filtered = query.trim()
    ? QUICK_LINKS.filter((l) => l.label.toLowerCase().includes(query.trim().toLowerCase()))
    : QUICK_LINKS;

  return (
    <div id="top" className="min-h-screen bg-[var(--obs-0)] text-[var(--obs-ink)]">
      <div aria-hidden="true" className="pointer-events-none fixed left-0 right-0 top-0 z-[90] h-[3px]">
        <div
          className="h-full bg-[#1d4ed8] transition-[width] duration-75"
          style={{ width: `${scrollPct}%` }}
        />
      </div>

      <TopBar onOpenPalette={() => setPaletteOpen(true)} />

      <main>
        <ClayHeroStage />
        <LivingCockpit />
        {manifesto}
        {whatsapp}
        {cityAndSystem}
        {trustAndTeam}
        {closingStage}
      </main>

      <VitalFooter onOpenLegal={setLegalDoc} />

      {paletteOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Quick navigation"
          onClick={() => setPaletteOpen(false)}
          className="fixed inset-0 z-[120] flex items-start justify-center bg-[#111827]/45 px-4 pt-20 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--obs-line)] bg-white text-[#111827] shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-[var(--obs-line)] px-4 py-3">
              <Search className="h-4 w-4 text-[#1d4ed8]" aria-hidden="true" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to 3D hero, cockpit, WhatsApp, or 108…"
                className="w-full bg-transparent text-sm text-[#111827] placeholder:text-[#6b7280] focus:outline-none"
              />
              <button
                type="button"
                aria-label="Close quick palette"
                onClick={() => setPaletteOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#4b5563] hover:bg-[#f6efe2] hover:text-[#111827]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <ul className="max-h-[60vh] overflow-y-auto p-2">
              {filtered.map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    onClick={() => setPaletteOpen(false)}
                    className="flex min-h-[44px] items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm hover:bg-[#f6efe2]"
                  >
                    <span className="flex items-center gap-2.5 font-medium">
                      {item.urgent && (
                        <PhoneCall className="h-4 w-4 text-[#be123c]" aria-hidden="true" />
                      )}
                      {item.label}
                    </span>
                    <span className="flex items-center gap-1.5 font-mono-num text-xs text-[#6b7280]">
                      {item.hint}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {legalDoc && <LegalModal doc={legalDoc} onClose={() => setLegalDoc(null)} />}
    </div>
  );
}
