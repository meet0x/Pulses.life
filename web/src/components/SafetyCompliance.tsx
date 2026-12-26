import type { ReactElement } from 'react';
import {
  AlertCircle,
  BookOpenCheck,
  ExternalLink,
  LockKeyhole,
  PhoneCall,
  ShieldCheck,
  ShieldOff,
} from 'lucide-react';
import { SAFETY_PILLARS } from '../data/siteContent';
import { MANDATORY_DISCLAIMER } from '../data/triageData';

const PILLAR_ICONS = [ShieldOff, BookOpenCheck, PhoneCall, LockKeyhole];

const CITATIONS = [
  {
    name: 'NHP India',
    meta: 'nhp.gov.in',
    href: 'https://www.nhp.gov.in',
  },
  {
    name: 'WHO Emergency Care',
    meta: 'who.int',
    href: 'https://www.who.int/health-topics/emergency-care',
  },
  {
    name: 'AIKosh IndiaAI Mission',
    meta: 'aikosh.indiaai.gov.in',
    href: 'https://aikosh.indiaai.gov.in',
  },
  {
    name: 'NEJM AI Almanac (2024)',
    meta: 'ai.nejm.org',
    href: 'https://ai.nejm.org',
  },
  {
    name: 'DPDPA 2023',
    meta: 'meity.gov.in',
    href: 'https://www.meity.gov.in',
  },
];

export function SafetyCompliance(): ReactElement {
  return (
    <section
      id="safety"
      className="border-b border-[var(--border)] bg-[var(--surface)] py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--safe-soft)] px-3 py-1 text-xs font-semibold tracking-wide text-[var(--safe)] uppercase">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Clinical Safety &amp; Privacy
          </p>
          <h2 className="font-display mt-4 text-3xl font-bold tracking-tight text-[var(--ink)] sm:text-4xl lg:text-[2.65rem] lg:leading-[1.12]">
            Retrieval-Grounded. Privacy-First. Built for Trust.
          </h2>
          <p className="mt-3 max-w-[62ch] text-base leading-relaxed text-[var(--ink-secondary)] sm:text-lg">
            Public-health navigation cannot rely on unverified generation or hidden data retention.
            Safety guardrails are deterministic, auditable, and aligned with Indian privacy law.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2">
          {SAFETY_PILLARS.map((pillar, index) => {
            const Icon = PILLAR_ICONS[index] ?? ShieldCheck;
            const isEmergencyOverride = index === 2;
            return (
              <article
                key={pillar.title}
                className="flex flex-col gap-3 rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg)]/55 p-6 transition-colors duration-150 hover:border-[var(--border-strong)]"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--r-xs)] border ${
                      isEmergencyOverride
                        ? 'border-[var(--emergency)]/25 bg-[var(--emergency-soft)] text-[var(--emergency)]'
                        : 'border-[var(--brand-teal)]/20 bg-[var(--brand-teal-soft)] text-[var(--brand-teal-text)]'
                    }`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="font-display text-lg font-bold text-[var(--ink)]">
                    {pillar.title}
                  </h3>
                </div>
                <p className="text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-[15px]">
                  {pillar.detail}
                </p>
              </article>
            );
          })}
        </div>

        <div
          role="note"
          aria-label="Mandatory clinical disclaimer"
          className="mt-8 flex flex-col gap-3 rounded-[var(--r-md)] border border-[var(--warning)]/30 bg-[var(--warning-soft)] p-5 sm:flex-row sm:items-center sm:gap-4"
        >
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--warning)]/12 text-[var(--warning)]">
            <AlertCircle className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-bold tracking-wider text-[var(--warning)] uppercase">
              Mandatory Clinical Disclaimer
            </p>
            <p className="mt-0.5 text-sm font-medium leading-relaxed text-[var(--ink)] sm:text-[15px]">
              {MANDATORY_DISCLAIMER}
            </p>
          </div>
        </div>

        <div className="mt-10 border-t border-[var(--border)] pt-7">
          <p className="text-xs font-semibold tracking-wider text-[var(--ink-muted)] uppercase">
            Verified Research, Standards &amp; Open-Data Citations
          </p>
          <ul className="mt-4 flex flex-wrap gap-2.5">
            {CITATIONS.map((citation) => (
              <li key={citation.name}>
                <a
                  href={citation.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg)] px-4 text-sm font-medium text-[var(--ink)] transition-colors duration-150 hover:border-[var(--brand-blue)] hover:bg-[var(--brand-blue-soft)]/50 hover:text-[var(--brand-blue)]"
                >
                  <span>{citation.name}</span>
                  <span className="font-mono-num text-xs text-[var(--ink-muted)]">
                    {citation.meta}
                  </span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
