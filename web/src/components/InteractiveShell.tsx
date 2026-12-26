'use client';

import type { ReactNode } from 'react';
import { useCallback, useState } from 'react';
import dynamic from 'next/dynamic';
import type { LegalDocType } from '@/types/pulses';
import { Navbar } from './Navbar';
import { HeroSection } from './HeroSection';
import { VoiceTriageStudio } from './VoiceTriageStudio';
import { ScrollProgressBar } from './ScrollProgressBar';
import { LiveRoleSyncDesk } from './LiveRoleSyncDesk';
import { LiveCommandPalette } from './LiveCommandPalette';
import { Footer } from './Footer';

const DispatchLab = dynamic(
  () => import('./DispatchLab').then((mod) => mod.DispatchLab),
  {
    ssr: false,
    loading: () => (
      <section
        id="dispatch-lab"
        className="cmd-grid-bg bg-[var(--cmd-bg)] py-16 text-[var(--cmd-ink)] md:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="h-[520px] rounded-2xl border border-[var(--cmd-border)] bg-[var(--cmd-surface)] p-6">
            <p className="font-mono-num text-xs font-semibold tracking-wide text-[var(--cmd-ink-muted)] uppercase">
              Loading Golden-Hour Dispatch Engine…
            </p>
          </div>
        </div>
      </section>
    ),
  },
);

const LegalModal = dynamic(
  () => import('./LegalModal').then((mod) => mod.LegalModal),
  { ssr: false },
);

interface InteractiveShellProps {
  impactMetrics: ReactNode;
  emergencyBanner: ReactNode;
  cityAndEcosystem: ReactNode;
  staticSections: ReactNode;
}

export function InteractiveShell({
  impactMetrics,
  emergencyBanner,
  cityAndEcosystem,
  staticSections,
}: InteractiveShellProps) {
  const [incomingSpecialist, setIncomingSpecialist] = useState<string | null>(null);
  const [incomingTrauma, setIncomingTrauma] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDocType>(null);

  const handleEscalateToDispatch = useCallback((specialist: string, requireTrauma: boolean) => {
    setIncomingSpecialist(specialist);
    setIncomingTrauma(requireTrauma);
    const el = document.getElementById('dispatch-lab');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleConsumeIncoming = useCallback(() => {
    setIncomingSpecialist(null);
  }, []);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <ScrollProgressBar />

      <a
        href="#voice-studio"
        className="fixed left-4 top-4 z-[2000] -translate-y-24 rounded-lg bg-[var(--brand-blue)] px-4 py-2 text-sm font-semibold text-white transition-transform focus:translate-y-0"
      >
        Skip to live voice triage
      </a>

      <Navbar />

      <main>
        <HeroSection onEscalateToDispatch={handleEscalateToDispatch} />
        {impactMetrics}
        <VoiceTriageStudio onEscalateToDispatch={handleEscalateToDispatch} />
        <LiveRoleSyncDesk />
        {emergencyBanner}
        <DispatchLab
          incomingSpecialist={incomingSpecialist}
          incomingTrauma={incomingTrauma}
          onConsumeIncoming={handleConsumeIncoming}
        />
        {cityAndEcosystem}
        {staticSections}
      </main>

      <Footer onOpenLegal={setLegalDoc} />
      <LiveCommandPalette onEscalateToDispatch={handleEscalateToDispatch} />
      {legalDoc && <LegalModal doc={legalDoc} onClose={() => setLegalDoc(null)} />}
    </div>
  );
}
