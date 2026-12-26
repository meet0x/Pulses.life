'use client';

import { useEffect, useId, useRef } from 'react';
import type { JSX, MouseEvent } from 'react';
import { FileText, Lock, Phone, X } from 'lucide-react';
import type { LegalDocType } from '../types/pulses';

interface LegalModalProps {
  doc: LegalDocType;
  onClose: () => void;
}

interface LegalSection {
  heading: string;
  body: string;
}

const LEGAL_CONTENT: Record<
  Exclude<LegalDocType, null>,
  {
    eyebrow: string;
    title: string;
    updated: string;
    lead: string;
    sections: LegalSection[];
  }
> = {
  privacy: {
    eyebrow: 'DPDPA 2023 Summary',
    title: 'Privacy Policy',
    updated: 'Last updated: April 2026',
    lead: 'Pulses.life is designed around session-scoped healthcare guidance aligned with India’s Digital Personal Data Protection Act (DPDPA), 2023.',
    sections: [
      {
        heading: '1. Session-Scoped Queries',
        body: 'Symptom inputs, language selections, and pilot form drafts entered on this website stay strictly within your active browser session. They are not persisted to cookies, local storage, or remote databases in preview mode.',
      },
      {
        heading: '2. Zero Long-Term PII Retention',
        body: 'Pulses.life does not build advertising profiles, sell personal data, or retain personally identifiable health records after a triage session ends. Production deployments minimize payloads to department and urgency metadata only.',
      },
      {
        heading: '3. Browser Speech API Notes',
        body: 'When you opt to use microphone dictation inside the Voice Triage Studio, audio capture is processed by your browser’s built-in Web Speech API under your browser vendor’s permission model. You can deny microphone access and type or select preset phrases at any time.',
      },
      {
        heading: '4. Open-Source Transparency',
        body: 'Core triage logic, routing weights, and data normalization scripts are auditable in the public repository at github.com/meet0x/Pulses.life and under the Pulses-life GitHub organization.',
      },
      {
        heading: '5. Contact & Data Requests',
        body: 'For privacy questions, pilot security reviews, or deployment compliance inquiries, open an issue via github.com/meet0x/Pulses.life or reach out to the Pulses.life team through the linked GitHub organization.',
      },
    ],
  },
  terms: {
    eyebrow: 'Safety & Usage Terms',
    title: 'Terms of Use',
    updated: 'Last updated: April 2026',
    lead: 'Please read these terms before exploring the interactive Pulses.life triage and dispatch demonstrations.',
    sections: [
      {
        heading: '1. Medical Triage Disclaimer',
        body: 'Pulses.life provides informational symptom triage, department guidance, and facility navigation only. It is not a medical device and never issues clinical diagnoses, medication prescriptions, or replacements for a qualified physician.',
      },
      {
        heading: '2. Emergency 108 Priority',
        body: 'If you or someone nearby experiences chest pain, difficulty breathing, stroke signs, severe bleeding, loss of consciousness, or major trauma, stop using this website immediately and call 108 (Ambulance), 112 (National Emergency), or visit the nearest trauma center.',
      },
      {
        heading: '3. Simulation & Demo Data Notice',
        body: 'Hospital bed counts, ambulance positions, dispatch ETAs, and Pune ward-level health indicators displayed in the Dispatch Lab and City Intelligence views are illustrative simulation datasets created to demonstrate platform behavior.',
      },
      {
        heading: '4. Open-Source MIT License',
        body: 'The Pulses.life web platform and accompanying modules are released under the MIT License unless noted otherwise in a module directory. Contributors and pilot partners are responsible for validating clinical, regulatory, and operational readiness before live deployment.',
      },
    ],
  },
};

export function LegalModal({ doc, onClose }: LegalModalProps): JSX.Element | null {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!doc) return;

    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [doc, onClose]);

  if (!doc) {
    return null;
  }

  const content = LEGAL_CONTENT[doc];
  const Icon = doc === 'privacy' ? Lock : FileText;

  const handleBackdropClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) {
      onClose();
    }
  };

  return (
    <div
      role="presentation"
      onClick={handleBackdropClick}
      className="fixed inset-0 z-[1500] flex items-end justify-center bg-[#061016]/70 p-0 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[var(--r-md)] border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] shadow-[var(--shadow-lg)] sm:rounded-[var(--r-md)]"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] bg-[var(--surface-muted)]/60 px-5 py-4 sm:px-6 sm:py-5">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-teal-soft)] text-[var(--brand-teal-text)]">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-mono-num text-xs font-semibold tracking-[0.12em] text-[var(--brand-teal-text)] uppercase">
                {content.eyebrow}
              </p>
              <h2
                id={titleId}
                className="mt-0.5 font-display text-xl font-bold text-[var(--ink)] sm:text-2xl"
              >
                {content.title}
              </h2>
              <p className="mt-0.5 text-[12px] text-[var(--ink-muted)]">{content.updated}</p>
            </div>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label={`Close ${content.title}`}
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[var(--r-xs)] border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-5 sm:px-6 sm:py-6">
          <p className="text-[14px] leading-relaxed text-[var(--ink-secondary)] sm:text-[15px]">
            {content.lead}
          </p>

          <div className="mt-5 space-y-4">
            {content.sections.map((section) => (
              <section
                key={section.heading}
                className="rounded-[var(--r-sm)] border border-[var(--border)] bg-[var(--bg)] p-4"
              >
                <h3 className="font-display text-[15px] font-semibold text-[var(--ink)]">
                  {section.heading}
                </h3>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
                  {section.body}
                </p>
              </section>
            ))}
          </div>

          {doc === 'terms' && (
            <div className="mt-5 flex flex-col gap-3 rounded-[var(--r-sm)] border border-[var(--emergency)]/30 bg-[var(--emergency-soft)] p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[13px] font-medium text-[var(--emergency-dark)]">
                In a life-threatening emergency, do not wait on a web demo.
              </p>
              <a
                href="tel:108"
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-[var(--r-xs)] bg-[var(--emergency)] px-4 text-[13px] font-semibold text-white transition-colors duration-150 hover:bg-[var(--emergency-dark)]"
              >
                <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Call 108</span>
              </a>
            </div>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-[var(--border)] bg-[var(--surface)] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <a
            href="https://github.com/meet0x/Pulses.life"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center justify-center text-[13px] font-medium text-[var(--brand-blue)] hover:underline sm:justify-start"
          >
            View repository on GitHub
          </a>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-[var(--r-xs)] bg-[var(--ink)] px-5 text-[13px] font-semibold text-white transition-opacity duration-150 hover:opacity-90"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
