import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Page Not Found',
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-4 py-16 text-[var(--ink)]">
      <div className="w-full max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
        <p className="font-mono-num text-xs font-semibold tracking-[0.08em] uppercase text-[var(--brand-blue)]">
          HTTP 404 · Page Not Found
        </p>
        <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-[var(--ink)]">
          This page could not be found.
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[var(--ink-secondary)]">
          Return to Pulses.life to test multilingual voice triage, the Golden-Hour hospital
          dispatch simulator, or call emergency services directly.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[var(--brand-blue)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[var(--brand-blue-hover)]"
          >
            Go to Homepage
          </Link>
          <Link
            href="/#voice-studio"
            className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-muted)] px-5 text-sm font-semibold text-[var(--ink)]"
          >
            Voice Studio
          </Link>
          <a
            href="tel:108"
            className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#b91c1c] px-5 text-sm font-semibold text-white"
          >
            Call 108 SOS
          </a>
        </div>
      </div>
    </main>
  );
}
