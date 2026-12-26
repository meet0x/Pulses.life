import { ArrowUpRight } from 'lucide-react';
import { FAQ_ITEMS } from '@/data/faqData';
import { SAFETY_PILLARS } from '@/data/siteContent';
import { MANDATORY_DISCLAIMER } from '@/data/triageData';

const CITATIONS = [
  {
    // nhp.gov.in no longer resolves, so this points at its last archived capture.
    label: 'NHP India (archived)',
    href: 'https://web.archive.org/web/20230402092653/https://www.nhp.gov.in/',
  },
  {
    label: 'WHO Emergency Care',
    href: 'https://www.who.int/health-topics/emergency-care',
  },
  { label: 'AIKosh IndiaAI Mission', href: 'https://aikosh.indiaai.gov.in' },
  { label: 'NEJM AI Almanac 2024', href: 'https://doi.org/10.1056/AIoa2300068' },
  {
    label: 'DPDPA 2023',
    href: 'https://www.meity.gov.in/static/uploads/2024/06/2bf1f0e9f04e6fb4f8fef35e82c42aa5.pdf',
  },
];

const FOCUS_ON_BONE = 'focus-visible:outline-[var(--pulse-dark)]';
const LINK_ON_BONE = `inline-flex min-h-11 items-center gap-1 text-sm font-semibold underline decoration-[var(--bone-line-strong)] underline-offset-4 transition-colors duration-150 hover:text-[var(--pulse-dark)] hover:decoration-current ${FOCUS_ON_BONE}`;
const HEADING =
  'font-display text-4xl leading-[1.02] font-extrabold tracking-[-0.035em] sm:text-5xl lg:text-6xl';

export function TrustAndTeam() {
  return (
    <section
      id="trust"
      aria-labelledby="trust-heading"
      className="scroll-mt-16 bg-[var(--bone-0)] py-20 text-[var(--bone-ink)] md:py-28"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <h2 id="trust-heading" className={`max-w-[16ch] ${HEADING}`}>
          Built to route care, never to <span className="font-editorial">replace</span> it.
        </h2>

        <div className="mt-12 grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 md:mt-16 lg:grid-cols-4">
          {SAFETY_PILLARS.map((pillar) => (
            <div key={pillar.title} className="border-t border-[var(--bone-ink)] pt-4">
              <h3 className="text-lg leading-snug font-bold tracking-[-0.015em]">
                {pillar.title}
              </h3>
              <p className="mt-3 max-w-[42ch] text-sm leading-relaxed text-[var(--bone-ink-muted)]">
                {pillar.detail}
              </p>
            </div>
          ))}
        </div>

        <p className="mt-14 border-y border-[var(--bone-ink)] py-5 text-base leading-relaxed font-bold md:text-lg">
          {MANDATORY_DISCLAIMER}
        </p>

        <ul aria-label="Sources and citations" className="mt-3 flex flex-wrap gap-x-7">
          {CITATIONS.map((citation) => (
            <li key={citation.label}>
              <a
                href={citation.href}
                target="_blank"
                rel="noopener noreferrer"
                className={LINK_ON_BONE}
              >
                {citation.label}
                <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </li>
          ))}
        </ul>

        <div
          id="faq"
          className="mt-24 grid scroll-mt-24 grid-cols-1 gap-x-8 gap-y-10 md:mt-32 lg:grid-cols-12"
        >
          <h2 className={`lg:col-span-4 ${HEADING}`}>
            Asked <span className="font-editorial">plainly.</span>
          </h2>
          <div className="border-b border-[var(--bone-line-strong)] lg:col-span-8">
            {FAQ_ITEMS.map((item) => (
              <details
                key={item.q}
                className="group border-t border-[var(--bone-line-strong)]"
              >
                <summary
                  className={`flex min-h-11 cursor-pointer list-none items-start justify-between gap-6 py-5 transition-colors duration-150 hover:text-[var(--pulse-dark)] [&::-webkit-details-marker]:hidden ${FOCUS_ON_BONE}`}
                >
                  <h3 className="text-lg leading-snug font-bold tracking-[-0.015em] md:text-xl">
                    {item.q}
                  </h3>
                  <span
                    aria-hidden="true"
                    className="shrink-0 text-2xl leading-none font-medium transition-transform duration-200 ease-[var(--ease-out)] group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="max-w-[68ch] pr-10 pb-6 text-base leading-relaxed text-[var(--bone-ink-muted)]">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
