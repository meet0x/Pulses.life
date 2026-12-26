import { IMPACT_STATS } from '@/data/siteContent';
import { SCHEDULED_LANGUAGE_CHIPS } from '@/data/triageData';

const TILE_ACCENTS = [
  'bg-white text-[#1e3a8a]',
  'bg-[#d1fae5] text-[#064e3b]',
  'bg-[#fef3c7] text-[#78350f]',
  'bg-[#ffe4e6] text-[#881337]',
];

export function ManifestoBand() {
  return (
    <section
      id="manifesto"
      aria-labelledby="manifesto-heading"
      className="scroll-mt-16 bg-[#1d4ed8] py-20 text-white md:py-28"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
        <h2
          id="manifesto-heading"
          className="max-w-[20ch] font-display text-[2.45rem] leading-[1.02] font-black tracking-[-0.04em] text-white sm:text-5xl lg:text-6xl"
        >
          500 million Indians face a{' '}
          <span className="font-editorial text-[#fde68a]">language wall</span> before they ever
          reach a doctor.
        </h2>

        <dl className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {IMPACT_STATS.map((stat, idx) => (
            <div
              key={stat.label}
              className={`flex flex-col rounded-[28px] p-6 shadow-[0_18px_40px_rgba(0,0,0,0.16)] ${TILE_ACCENTS[idx % TILE_ACCENTS.length]}`}
            >
              <dt className="order-2 mt-4 text-base font-bold">{stat.label}</dt>
              <dd className="order-1 font-display text-5xl leading-none font-black tracking-[-0.04em] whitespace-nowrap tabular-nums lg:text-6xl">
                {stat.value}
              </dd>
              <dd className="order-3 mt-2 text-sm leading-relaxed opacity-85">{stat.detail}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-12 border-t border-white/25 pt-7">
          <h3 className="text-xs font-bold tracking-[0.08em] text-blue-100 uppercase">
            22 Scheduled Languages of India
          </h3>
          <ul className="mt-4 flex flex-wrap gap-2">
            {SCHEDULED_LANGUAGE_CHIPS.map((language) => (
              <li
                key={language}
                className="rounded-full border border-white/25 bg-white/12 px-3.5 py-1.5 text-sm font-medium text-white backdrop-blur-xs"
              >
                <bdi>{language}</bdi>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
