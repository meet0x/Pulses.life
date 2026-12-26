import type { JSX } from 'react';
import { FAQ_ITEMS } from '../data/faqData';

export function FAQSection(): JSX.Element {
  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="border-t border-[var(--border)] bg-[var(--surface)] py-16 md:py-24"
    >
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10">
          <h2
            id="faq-heading"
            className="font-display text-3xl font-bold tracking-tight text-[var(--ink)] sm:text-4xl"
          >
            Frequently asked questions on safety, routing, and data.
          </h2>
          <p className="mt-3 max-w-[58ch] text-base leading-relaxed text-[var(--ink-secondary)]">
            Clear clinical, architectural, and privacy answers matched to our open-source
            repository and structured schema.
          </p>
        </div>

        <dl className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
          {FAQ_ITEMS.map((item) => (
            <div key={item.q} className="py-6">
              <dt>
                <h3 className="font-display text-lg font-semibold leading-snug text-[var(--ink)]">
                  {item.q}
                </h3>
              </dt>
              <dd className="mt-2.5 max-w-[56ch] text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                {item.a}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
