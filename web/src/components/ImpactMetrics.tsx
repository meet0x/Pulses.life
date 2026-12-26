import type { JSX } from 'react';
import { IMPACT_STATS } from '../data/siteContent';

export function ImpactMetrics(): JSX.Element {
  return (
    <section
      aria-label="Healthcare access impact metrics"
      className="border-y border-[var(--border)] bg-[var(--surface)]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <dl className="grid grid-cols-1 divide-y divide-[var(--border)] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4">
          {IMPACT_STATS.map((stat, index) => {
            const borderClasses = [
              index >= 2 ? 'sm:border-t sm:border-[var(--border)] lg:border-t-0' : '',
              index % 2 === 1 ? 'sm:border-l sm:border-[var(--border)]' : '',
              index > 0 ? 'lg:border-l lg:border-[var(--border)]' : '',
            ]
              .filter(Boolean)
              .join(' ');

            return (
              <div
                key={stat.label}
                className={`group flex flex-col justify-between px-1 py-7 sm:px-6 sm:py-8 lg:px-7 lg:py-9 ${borderClasses}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-num text-xs font-medium tracking-[0.14em] text-[var(--brand-teal-text)] uppercase">
                    0{index + 1}
                  </span>
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-[var(--border-strong)] transition-colors duration-200 group-hover:bg-[var(--brand-teal)]"
                  />
                </div>

                <dd className="mt-4 font-display text-4xl font-semibold tracking-tight text-[var(--ink)] sm:text-[2.6rem] lg:text-[2.5rem]">
                  <span className="font-mono-num tracking-[-0.03em]">{stat.value}</span>
                </dd>

                <dt className="mt-2.5 text-[15px] font-semibold leading-snug text-[var(--ink)]">
                  {stat.label}
                </dt>

                <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--ink-muted)]">
                  {stat.detail}
                </p>
              </div>
            );
          })}
        </dl>
      </div>
    </section>
  );
}
