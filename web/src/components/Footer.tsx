'use client';

import type { JSX } from 'react';
import Image from 'next/image';
import { ArrowUpRight, Github, Phone, ShieldCheck } from 'lucide-react';
import { EMERGENCY_NUMBERS } from '../data/siteContent';
import type { LegalDocType } from '../types/pulses';

interface FooterProps {
  onOpenLegal: (doc: Exclude<LegalDocType, null>) => void;
}

const PLATFORM_LINKS = [
  { label: 'Voice Triage Studio', href: '#voice-studio' },
  { label: 'Emergency Dispatch Lab', href: '#dispatch-lab' },
  { label: 'City Health Intelligence', href: '#city-intelligence' },
];

const ARCHITECTURE_LINKS = [
  { label: 'Ecosystem Atlas', href: '#ecosystem' },
  { label: 'Safety & Compliance', href: '#safety' },
];

export function Footer({ onOpenLegal }: FooterProps): JSX.Element {
  return (
    <footer className="border-t border-[var(--cmd-border)] bg-[#061016] text-[var(--cmd-ink-muted)]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-5">
            <a
              href="#"
              aria-label="Pulses.life home"
              className="inline-flex h-12 items-center rounded-xl bg-white px-3 py-1.5"
            >
              <Image
                src="/logo.webp"
                alt="Pulses.life"
                width={112}
                height={32}
                className="h-8 w-auto object-contain"
              />
            </a>

            <p className="mt-4 max-w-sm text-[14px] leading-relaxed text-[var(--cmd-ink-muted)]">
              Voice-first multilingual healthcare triage, sovereign hospital navigation, and
              golden-hour ambulance dispatch engineered for Bharat.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <a
                href="https://github.com/meet0x/Pulses.life"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--r-xs)] border border-[var(--cmd-border)] bg-[var(--cmd-surface)] px-3.5 text-[13px] font-medium text-[#dcebed] transition-colors duration-150 hover:border-[#5eead4] hover:text-white"
              >
                <Github className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>meet0x/Pulses.life</span>
              </a>
              <a
                href="https://github.com/Pulses-life"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--r-xs)] border border-[var(--cmd-border)] bg-[var(--cmd-surface)] px-3.5 text-[13px] font-medium text-[#dcebed] transition-colors duration-150 hover:border-[#5eead4] hover:text-white"
              >
                <span>Pulses-life</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden="true" />
              </a>
            </div>

            <div className="mt-6">
              <p className="font-mono-num text-xs font-semibold tracking-[0.12em] text-[#5eead4] uppercase">
                24×7 India Emergency Helplines
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {EMERGENCY_NUMBERS.map((item) => (
                  <a
                    key={item.number}
                    href={`tel:${item.number}`}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--r-xs)] border border-[var(--cmd-border)] bg-[#0b1921] px-3 text-[13px] transition-colors duration-150 hover:border-[#f87171]/60 hover:bg-[#dc2626]/10"
                  >
                    <Phone className="h-3.5 w-3.5 shrink-0 text-[#f87171]" aria-hidden="true" />
                    <span className="font-mono-num font-bold text-white">{item.number}</span>
                    <span className="text-[12px] text-[var(--cmd-ink-muted)]">{item.label}</span>
                  </a>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7 lg:justify-items-end">
            <div>
              <h3 className="font-display text-[13px] font-semibold tracking-wide text-white uppercase">
                Platform
              </h3>
              <ul className="mt-3 space-y-1">
                {PLATFORM_LINKS.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="inline-flex min-h-[44px] items-center text-[14px] text-[var(--cmd-ink-muted)] transition-colors duration-150 hover:text-white"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-display text-[13px] font-semibold tracking-wide text-white uppercase">
                Architecture
              </h3>
              <ul className="mt-3 space-y-1">
                {ARCHITECTURE_LINKS.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="inline-flex min-h-[44px] items-center text-[14px] text-[var(--cmd-ink-muted)] transition-colors duration-150 hover:text-white"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <h3 className="font-display text-[13px] font-semibold tracking-wide text-white uppercase">
                Legal
              </h3>
              <ul className="mt-3 space-y-1">
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenLegal('privacy')}
                    className="inline-flex min-h-[44px] cursor-pointer items-center text-left text-[14px] text-[var(--cmd-ink-muted)] transition-colors duration-150 hover:text-white"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenLegal('terms')}
                    className="inline-flex min-h-[44px] cursor-pointer items-center text-left text-[14px] text-[var(--cmd-ink-muted)] transition-colors duration-150 hover:text-white"
                  >
                    Terms of Use
                  </button>
                </li>
                <li>
                  <a
                    href="/sitemap.xml"
                    className="inline-flex min-h-[44px] items-center text-[14px] text-[var(--cmd-ink-muted)] transition-colors duration-150 hover:text-white"
                  >
                    Sitemap
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-[var(--cmd-border)] pt-6 sm:flex-row sm:items-center">
          <p className="text-[13px] text-[var(--cmd-ink-muted)]">
            © 2026 Pulses.life · Built for Bharat
          </p>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#059669]/40 bg-[#047857]/12 px-3 py-1 text-[12px] font-medium text-[#6ee7b7]">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>DPDPA 2023 Aligned</span>
          </span>
        </div>
      </div>
    </footer>
  );
}
