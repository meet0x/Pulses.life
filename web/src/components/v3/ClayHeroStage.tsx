'use client';

import type { PointerEvent as ReactPointerEvent } from 'react';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import {
  ArrowDownRight,
  CheckCircle2,
  Mic,
  PhoneCall,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';

const LIVE_FLOW_ROWS = [
  {
    id: 'mr-chest',
    lang: 'MR',
    phrase: 'मला छाती दुखते',
    meaning: 'Chest pain',
    dept: 'Cardiology ER',
    hospital: 'Sassoon General · 85/100',
    eta: '7 min',
    source: 'NHP Cardiac SOP',
    emergency: true,
  },
  {
    id: 'hi-fever',
    lang: 'HI',
    phrase: 'मुझे तीन दिन से बुखार है',
    meaning: '3-day fever',
    dept: 'General OPD',
    hospital: 'Nearest Govt. PHC',
    eta: 'Walk-in',
    source: 'WHO Primary Care',
    emergency: false,
  },
  {
    id: 'ta-cardiac',
    lang: 'TA',
    phrase: 'எனக்கு மார்பு வலி',
    meaning: 'Chest pain',
    dept: 'Cardiac Override',
    hospital: 'Ruby Hall Clinic · 78/100',
    eta: '8 min',
    source: 'NHP Cardiac SOP',
    emergency: true,
  },
  {
    id: 'en-trauma',
    lang: 'EN',
    phrase: 'Road accident bleeding',
    meaning: 'Severe trauma',
    dept: 'Level-1 Trauma',
    hospital: 'Sassoon General · 88/100',
    eta: '6 min',
    source: 'MoHFW Trauma Guide',
    emergency: true,
  },
];

export function ClayHeroStage() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setActiveIdx((i) => (i + 1) % LIVE_FLOW_ROWS.length);
    }, 3400);
    return () => window.clearInterval(timer);
  }, [paused]);

  const current = LIVE_FLOW_ROWS[activeIdx];

  const handleMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 4.5, ry: nx * 5.5 });
  };

  return (
    <section
      aria-label="Pulses.life interactive Clay-style 3D hero"
      className="relative overflow-x-clip bg-[#fdf8ed] pb-10 pt-8 md:pb-16 md:pt-11"
    >
      <div className="relative mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl text-center">
          <h1 className="font-display text-[2.65rem] font-black leading-[1.01] tracking-[-0.04em] text-[#111827] sm:text-6xl lg:text-[4.65rem]">
            Healthcare that speaks{' '}
            <span className="font-editorial text-[#1d4ed8]">every</span> language.
          </h1>
          <p className="mx-auto mt-5 max-w-[58ch] text-base leading-relaxed text-[#374151] sm:text-lg">
            Speak symptoms in Hindi, Marathi, Tamil, Bengali, Telugu, or 17+ more. Pulses.life
            grounds triage in verified medical sources, matches government-verified hospitals, and
            routes <strong className="text-[#111827]">108</strong> ambulances in seconds.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <a
              href="#cockpit"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#111827] px-7 text-sm font-semibold text-white shadow-[0_10px_28px_rgba(17,24,39,0.16)] transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[#1f2937]"
            >
              <Mic className="h-4 w-4 text-[#34d399]" aria-hidden="true" />
              <span>Try Live Voice Cockpit</span>
            </a>
            <a
              href="#whatsapp"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-[#c9bca5] bg-white px-7 text-sm font-semibold text-[#111827] transition-all hover:-translate-y-0.5 hover:border-[#111827]"
            >
              <span>Preview WhatsApp Bot</span>
              <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Full-Width Bespoke 3D Claymation Diorama + Live Kinetic Pipeline Nodes */}
        <div
          onPointerMove={handleMove}
          onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
          className="relative mx-auto mt-8 max-w-[1220px] [perspective:1400px]"
        >
          <div
            className="relative overflow-hidden rounded-[32px] border border-[#e6dcc6] bg-[#fdf8ed] shadow-[0_28px_72px_rgba(17,24,39,0.1)] transition-transform duration-200 ease-out"
            style={{
              transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
            }}
          >
            <Image
              src="/hero-diorama.webp"
              alt="3D sculpted miniature pipeline showing a cobalt microphone channeling multilingual voice waves through emerald health arches to a red-and-white ambulance and hospital"
              width={1344}
              height={756}
              priority
              className="block h-auto w-full object-cover"
            />

            {/* Floating Node 1 — Left: Live Spoken Symptom */}
            <div className="animate-float-soft absolute left-[4%] top-[8%] hidden max-w-[230px] items-center gap-2.5 rounded-2xl border border-[#bfdbfe] bg-white/95 px-3.5 py-2.5 shadow-[0_12px_32px_rgba(29,78,216,0.14)] backdrop-blur-sm md:flex">
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white ${
                  current.emergency ? 'bg-[#be123c]' : 'bg-[#1d4ed8]'
                }`}
              >
                <Mic className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="font-mono-num text-xs font-bold text-[#1d4ed8]">
                  1 · VOICE · {current.lang}
                </p>
                <p className="truncate text-sm font-bold text-[#111827]">{current.phrase}</p>
              </div>
            </div>

            {/* Floating Node 2 — Center-Top: RAG Grounding */}
            <div className="animate-float-delayed absolute left-1/2 top-[6%] hidden -translate-x-1/2 items-center gap-2 rounded-2xl border border-[#a7f3d0] bg-white/95 px-3.5 py-2 shadow-[0_12px_32px_rgba(4,120,87,0.12)] backdrop-blur-sm lg:flex">
              <Sparkles className="h-4 w-4 text-[#047857]" aria-hidden="true" />
              <span className="font-mono-num text-xs font-bold text-[#065f46]">
                2 · RAG · {current.source}
              </span>
            </div>

            {/* Floating Node 3 — Right: Live Matched ER & Ambulance */}
            <div className="animate-float-soft absolute right-[4%] top-[8%] hidden items-center gap-2.5 rounded-2xl border border-[#e4dac8] bg-white/95 px-3.5 py-2.5 shadow-[0_12px_32px_rgba(17,24,39,0.12)] backdrop-blur-sm md:flex">
              {current.emergency ? (
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#ffe4e6] text-[#be123c]">
                  <ShieldAlert className="h-5 w-5" aria-hidden="true" />
                </span>
              ) : (
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#d1fae5] text-[#047857]">
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                </span>
              )}
              <div>
                <p className="text-sm font-bold text-[#111827]">{current.hospital}</p>
                <p className="font-mono-num text-xs font-medium text-[#4b5563]">
                  {current.dept} · ETA {current.eta}
                </p>
              </div>
            </div>
          </div>

          {/* Interactive Live Switcher Pill Dock Beneath the Sculpture */}
          <div className="mx-auto mt-5 flex max-w-4xl flex-wrap items-center justify-center gap-2.5">
            {LIVE_FLOW_ROWS.map((row, idx) => {
              const isActive = idx === activeIdx;
              return (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => {
                    setPaused(true);
                    setActiveIdx(idx);
                  }}
                  className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 text-xs font-bold transition-all ${
                    isActive
                      ? row.emergency
                        ? 'border-[#be123c] bg-[#be123c] text-white shadow-[0_8px_20px_rgba(190,18,60,0.22)]'
                        : 'border-[#047857] bg-[#047857] text-white shadow-[0_8px_20px_rgba(4,120,87,0.22)]'
                      : 'border-[#dfd5c2] bg-white text-[#111827] hover:-translate-y-0.5 hover:border-[#111827]'
                  }`}
                >
                  <span className="font-mono-num">{row.lang}</span>
                  <span>{row.phrase}</span>
                </button>
              );
            })}
            {current.emergency && (
              <a
                href="tel:108"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#111827] px-4 text-xs font-bold text-white hover:bg-[#be123c]"
              >
                <PhoneCall className="h-3.5 w-3.5 text-[#fda4af]" aria-hidden="true" />
                <span>Call 108</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
