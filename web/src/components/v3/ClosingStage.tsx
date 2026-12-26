'use client';

import type { FormEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, LoaderCircle, PhoneCall } from 'lucide-react';

// Must match ALLOWED_ORG_TYPES in src/app/api/pilot/route.ts.
const ORGANIZATION_TYPES = [
  'District Health / Government',
  'Hospital / Trauma Network',
  'NGO / ASHA Program',
  'Research / University',
  'Developer / Contributor',
];

interface PilotReceipt {
  referenceId: string;
  summary: { name: string; organizationType: string; region: string };
}

const LABEL = 'block text-sm font-semibold text-[#111827]';
const FIELD =
  'mt-1 min-h-12 w-full rounded-none border-0 border-b border-[#9ca3af] bg-transparent py-2 text-base text-[#111827] transition-colors duration-150 [color-scheme:light] placeholder:text-[#6b7280] hover:border-[#111827] focus:border-[#047857] focus:outline-none disabled:opacity-60';

export function ClosingStage() {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<PilotReceipt | null>(null);
  const receiptHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (receipt) receiptHeading.current?.focus();
  }, [receipt]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    const { name, contact, organizationType, region } = Object.fromEntries(
      new FormData(event.currentTarget),
    );
    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch('/api/pilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, contact, organizationType, region }),
        signal: AbortSignal.timeout(15_000),
      });
      const payload = (await response.json().catch(() => null)) as
        | (Partial<PilotReceipt> & { error?: string })
        | null;

      if (!response.ok) {
        setError(payload?.error ?? `The server returned HTTP ${response.status}. Please try again.`);
      } else if (payload?.referenceId && payload.summary) {
        setReceipt({ referenceId: payload.referenceId, summary: payload.summary });
      } else {
        setError('The server sent an unexpected response. Please try again.');
      }
    } catch {
      setError('Could not reach the server. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="pilot"
      aria-labelledby="pilot-heading"
      className="scroll-mt-16 bg-[#064e3b] py-20 text-white md:py-28"
    >
      <div className="mx-auto grid max-w-[1320px] grid-cols-1 gap-x-14 gap-y-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="lg:col-span-6 lg:pt-4">
          <h2
            id="pilot-heading"
            className="font-display text-[2.6rem] leading-[0.98] font-black tracking-[-0.04em] text-white sm:text-6xl"
          >
            Deploy for your district.
            <br />
            Open source,{' '}
            <span className="inline-block font-editorial text-[#fde68a]">ready to pilot.</span>
          </h2>
          <div className="mt-8 flex flex-col items-start gap-x-8 gap-y-2 sm:flex-row sm:flex-wrap">
            <a
              href="https://github.com/meet0x/Pulses.life"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-emerald-100 hover:text-white"
            >
              Read the source on GitHub
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
            <a href="tel:108" className="inline-flex min-h-[44px] items-center gap-2 text-sm font-bold text-[#fecdd3] hover:text-white">
              <PhoneCall className="h-4 w-4" aria-hidden="true" />
              Medical emergency? Call 108
            </a>
          </div>
        </div>

        <div className="rounded-[28px] bg-white p-6 text-[#111827] shadow-[0_24px_56px_rgba(0,0,0,0.24)] sm:p-8 lg:col-span-6">
          {receipt ? (
            <div className="border-t border-[var(--pulse)] pt-6">
              <h3
                ref={receiptHeading}
                tabIndex={-1}
                className="text-2xl font-bold focus:outline-none"
              >
                Pilot request validated
              </h3>
              <p className="mt-6 text-sm text-[var(--obs-ink-muted)]">Reference ID</p>
              <p className="mt-1 font-mono-num text-3xl font-semibold text-[var(--pulse)] sm:text-4xl">
                {receipt.referenceId}
              </p>
              <dl className="mt-8 divide-y divide-[var(--obs-line)] border-y border-[var(--obs-line)] text-sm">
                {[
                  ['Name', receipt.summary.name],
                  ['Organization', receipt.summary.organizationType],
                  ['Region', receipt.summary.region],
                ].map(([term, value]) => (
                  <div key={term} className="flex justify-between gap-6 py-3">
                    <dt className="text-[var(--obs-ink-muted)]">{term}</dt>
                    <dd className="min-w-0 text-right font-semibold break-words">{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-5 text-sm leading-relaxed text-[var(--obs-ink-muted)]">
                This is a preview: your details were checked by the server but not stored, and
                nobody will be notified. To start a real pilot, open an issue on GitHub.
              </p>
              <button
                type="button"
                onClick={() => setReceipt(null)}
                className="mt-4 inline-flex min-h-11 cursor-pointer items-center gap-2 font-semibold text-[#047857] underline underline-offset-4 hover:text-[#065f46]"
              >
                Submit another request
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              aria-labelledby="pilot-form-heading"
              aria-busy={submitting}
              className="border-t border-[var(--obs-line-strong)] pt-6"
            >
              <h3 id="pilot-form-heading" className="text-2xl font-bold">
                Request a pilot
              </h3>
              <p
                id="pilot-preview-note"
                className="mt-2 text-sm leading-relaxed text-[var(--obs-ink-muted)]"
              >
                Preview intake: the server validates your request and issues a reference ID, but
                stores nothing.
              </p>

              <fieldset disabled={submitting} className="mt-8 space-y-6">
                <legend className="sr-only">Your details</legend>
                <div>
                  <label htmlFor="pilot-name" className={LABEL}>
                    Full name
                  </label>
                  <input
                    id="pilot-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    required
                    minLength={2}
                    maxLength={100}
                    className={FIELD}
                  />
                </div>
                <div>
                  <label htmlFor="pilot-contact" className={LABEL}>
                    Work email or phone
                  </label>
                  <input
                    id="pilot-contact"
                    name="contact"
                    type="text"
                    autoComplete="email"
                    required
                    minLength={5}
                    maxLength={120}
                    className={FIELD}
                  />
                </div>
                <div>
                  <label htmlFor="pilot-organization" className={LABEL}>
                    Organization type
                  </label>
                  <select
                    id="pilot-organization"
                    name="organizationType"
                    required
                    defaultValue=""
                    className={FIELD}
                  >
                    <option value="" disabled>
                      Select one
                    </option>
                    {ORGANIZATION_TYPES.map((type) => (
                      <option key={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="pilot-region" className={LABEL}>
                    District or region{' '}
                    <span className="font-normal text-[var(--obs-ink-muted)]">(optional)</span>
                  </label>
                  <input
                    id="pilot-region"
                    name="region"
                    type="text"
                    maxLength={80}
                    placeholder="Pune, Maharashtra"
                    className={FIELD}
                  />
                </div>
              </fieldset>

              <p
                role="alert"
                className="mt-5 text-sm font-semibold text-[var(--emergency)] empty:hidden"
              >
                {error}
              </p>

              <button
                type="submit"
                disabled={submitting}
                aria-describedby="pilot-preview-note"
                className="mt-7 inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-[#047857] px-6 text-base font-bold text-white transition-colors duration-150 hover:bg-[var(--obs-ink)] active:bg-[var(--obs-ink-muted)] disabled:cursor-wait disabled:opacity-70"
              >
                {submitting && (
                  <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                {submitting ? 'Sending request…' : 'Request pilot'}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
