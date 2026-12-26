'use client';

import Image from 'next/image';
import { EMERGENCY_NUMBERS } from '@/data/siteContent';
import type { LegalDocType } from '@/types/pulses';

interface VitalFooterProps {
  onOpenLegal: (doc: Exclude<LegalDocType, null>) => void;
}

const SECTION_LINKS = [
  { label: 'Cockpit', href: '#cockpit' },
  { label: 'WhatsApp', href: '#whatsapp' },
  { label: 'System', href: '#system' },
  { label: 'Manifesto', href: '#manifesto' },
];

const LINK =
  'inline-flex min-h-11 cursor-pointer items-center text-sm font-medium text-[#4b5563] transition-colors duration-150 hover:text-[#111827]';

export function VitalFooter({ onOpenLegal }: VitalFooterProps) {
  return (
    <footer className="border-t border-[var(--obs-line)] bg-white py-12 text-[#111827]">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-10 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <a href="#top" aria-label="Pulses.life home" className="inline-flex items-center">
              <Image
                src="/logo.webp"
                alt="Pulses.life"
                width={168}
                height={48}
                className="h-10 w-auto object-contain"
              />
            </a>
            <p className="mt-3 text-sm text-[#4b5563]">
              Voice-first multilingual health triage and emergency routing for India.
            </p>
            <ul aria-label="Emergency numbers" className="mt-4 flex flex-wrap gap-x-7">
              {EMERGENCY_NUMBERS.map((line) => (
                <li key={line.number}>
                  <a href={`tel:${line.number}`} className={`gap-2 ${LINK}`}>
                    <span
                      className={`font-mono-num text-base font-bold ${
                        line.number === '108' ? 'text-[#be123c]' : 'text-[#111827]'
                      }`}
                    >
                      {line.number}
                    </span>
                    {line.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <nav aria-label="Footer" className="lg:max-w-md">
            <ul className="flex flex-wrap gap-x-7 lg:justify-end">
              {SECTION_LINKS.map((link) => (
                <li key={link.href}>
                  <a href={link.href} className={LINK}>
                    {link.label}
                  </a>
                </li>
              ))}
              <li>
                <a
                  href="https://github.com/meet0x/Pulses.life"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={LINK}
                >
                  GitHub
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </li>
              <li>
                <button type="button" onClick={() => onOpenLegal('privacy')} className={LINK}>
                  Privacy Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onOpenLegal('terms')} className={LINK}>
                  Terms of Use
                </button>
              </li>
            </ul>
          </nav>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-[var(--obs-line)] pt-6 text-xs text-[#4b5563] sm:flex-row sm:justify-between">
          <p>© 2026 Pulses.life · Built for Bharat</p>
          <p className="font-semibold text-[#047857]">DPDPA 2023 Aligned</p>
        </div>
      </div>
    </footer>
  );
}
