import type { JSX } from 'react';
import { ArrowRight, Phone, Siren } from 'lucide-react';

export function EmergencyBanner(): JSX.Element {
  return (
    <aside
      role="region"
      aria-label="Emergency helpline notice"
      className="relative z-40 w-full border-b border-red-950/30 text-white"
      style={{
        background: 'linear-gradient(95deg, #991b1b 0%, #b91c1c 52%, #991b1b 100%)',
      }}
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-4 lg:py-2.5">
        <div className="flex min-w-0 items-start gap-2.5 sm:items-center">
          <span
            aria-hidden="true"
            className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/25 sm:mt-0"
          >
            <Siren className="h-4 w-4 text-white" />
          </span>
          <p className="text-sm font-semibold leading-snug tracking-[-0.01em] text-white sm:text-[15px]">
            Experiencing chest pain, stroke signs, or breathing trouble?
            <span className="ml-2 hidden font-normal text-red-100 xl:inline">
              Call emergency services immediately.
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
          <a
            href="tel:108"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-white px-4 text-sm font-bold text-[#991b1b] shadow-sm transition-colors duration-150 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:min-h-[38px]"
          >
            <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Call 108 Ambulance</span>
          </a>

          <a
            href="tel:112"
            className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-white/40 bg-white/10 px-3.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:min-h-[38px]"
          >
            112
          </a>

          <a
            href="tel:104"
            className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-white/40 bg-white/10 px-3.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:min-h-[38px]"
          >
            104
          </a>

          <a
            href="#dispatch-lab"
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-3 text-sm font-semibold text-white underline-offset-4 transition-colors duration-150 hover:bg-white/10 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:min-h-[38px]"
          >
            <span>Open Live Dispatch Lab</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </div>
    </aside>
  );
}
