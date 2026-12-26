'use client';

import { type FormEvent, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { ArrowUpRight, CheckCheck, Phone, RotateCcw, SendHorizontal } from 'lucide-react';
import { PATIENT_PRESETS, PUNE_HOSPITALS } from '@/data/hospitals';
import { routeEmergencyCase } from '@/lib/routingEngine';
import { analyzeSymptomInput } from '@/lib/severityParser';
import type { LanguageCode, TriageResult } from '@/types/pulses';

interface MatchedHospital {
  name: string;
  totalScore: number;
  distanceKm: number;
  etaMinutes: number;
  cghsVerified: boolean;
}

interface TriageReply {
  triage: TriageResult;
  recommendedHospital: MatchedHospital;
}

type ChatMessage =
  | { id: number; kind: 'user'; text: string }
  | { id: number; kind: 'welcome' }
  | { id: number; kind: 'triage'; reply: TriageReply }
  | { id: number; kind: 'error'; retryText: string };

const MIN_TYPING_MS = 700;
const REQUEST_TIMEOUT_MS = 12_000;
const MAX_SYMPTOM_LENGTH = 600;

const EMERGENCY_LINE: Record<LanguageCode, string> = {
  en: 'This may be a medical emergency. Call 108 now.',
  hi: 'यह चिकित्सा आपातकाल हो सकता है। अभी 108 पर कॉल करें।',
  mr: 'ही वैद्यकीय आणीबाणी असू शकते. आत्ताच 108 वर कॉल करा.',
  ta: 'இது மருத்துவ அவசரநிலையாக இருக்கலாம். உடனே 108-ஐ அழைக்கவும்.',
  bn: 'এটি চিকিৎসা জরুরি অবস্থা হতে পারে। এখনই 108 নম্বরে কল করুন।',
  te: 'ఇది వైద్య అత్యవసర పరిస్థితి కావచ్చు. వెంటనే 108కు కాల్ చేయండి.',
};

const QUICK_PROMPTS: { lang: LanguageCode; label: string; text: string }[] = [
  { lang: 'hi', label: 'Hindi', text: 'मुझे तीन दिन से बुखार है' },
  { lang: 'ta', label: 'Tamil', text: 'எனக்கு மார்பு வலி உள்ளது' },
  { lang: 'bn', label: 'Bengali', text: 'শ্বাস নিতে পারছি না' },
  { lang: 'te', label: 'Telugu', text: 'నాకు తలనొప్పి ఉంది' },
  { lang: 'mr', label: 'Marathi', text: 'मला खोकला आहे' },
  { lang: 'en', label: 'English', text: 'Stomach pain and vomiting since morning' },
];

const SPECS = [
  { term: 'Scripts', value: '6 live / 22 planned' },
  { term: 'Escalation', value: 'Automatic 108/104/112' },
  { term: 'Retention', value: 'Session-scoped · DPDPA 2023' },
];

const SEED_TEXT = 'मला छाती दुखते';

function buildSeedReply(): TriageReply {
  const triage = analyzeSymptomInput(SEED_TEXT, 'mr');
  const { winnerScore } = routeEmergencyCase(
    PUNE_HOSPITALS,
    PATIENT_PRESETS[0].coordinates,
    triage.specialistRequired,
  );
  return {
    triage,
    recommendedHospital: { ...winnerScore, name: winnerScore.hospitalName },
  };
}

const SEED_MESSAGES: ChatMessage[] = [
  { id: 1, kind: 'welcome' },
  { id: 2, kind: 'user', text: SEED_TEXT },
  { id: 3, kind: 'triage', reply: buildSeedReply() },
];

async function requestTriage(text: string, signal: AbortSignal): Promise<TriageReply> {
  const response = await fetch('/api/triage', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
    signal,
  });
  if (!response.ok) throw new Error(`Triage request failed (${response.status})`);
  const data = (await response.json()) as Partial<TriageReply>;
  if (!data.triage || !data.recommendedHospital) {
    throw new Error('Triage response was incomplete');
  }
  return { triage: data.triage, recommendedHospital: data.recommendedHospital };
}

function CallAmbulance() {
  return (
    <a
      href="tel:108"
      className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[var(--emergency-dark)] px-4 text-sm font-bold text-white transition-colors duration-150 hover:bg-[#991b1b]"
    >
      <Phone className="h-4 w-4" aria-hidden="true" />
      Call 108 ambulance
    </a>
  );
}

function HospitalMatch({ hospital }: { hospital: MatchedHospital }) {
  return (
    <div className="border-y border-[var(--obs-line-strong)] py-3">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-bold leading-snug text-[var(--obs-ink)]">{hospital.name}</p>
        <p className="font-mono-num shrink-0 text-sm font-semibold text-[var(--pulse)]">
          <span className="sr-only">Match score </span>
          {hospital.totalScore}/100
        </p>
      </div>
      <p className="font-mono-num mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[var(--obs-ink-muted)]">
        <span>ETA {hospital.etaMinutes} min</span>
        <span>{hospital.distanceKm} km</span>
        <span className={hospital.cghsVerified ? 'text-[var(--pulse)]' : undefined}>
          {hospital.cghsVerified ? 'CGHS verified' : 'Not CGHS listed'}
        </span>
      </p>
    </div>
  );
}

function TriageBubble({ reply }: { reply: TriageReply }) {
  const { triage, recommendedHospital } = reply;
  return (
    <div className="space-y-3">
      {triage.isEmergency ? (
        <p
          lang={triage.detectedLanguage}
          className="text-[15px] font-bold leading-relaxed text-[#9f1239]"
        >
          {EMERGENCY_LINE[triage.detectedLanguage] ?? EMERGENCY_LINE.en}
        </p>
      ) : (
        <p className="text-[15px] font-bold leading-snug">{triage.guidanceTitle}</p>
      )}
      {triage.isEmergency && <CallAmbulance />}
      <p className="text-[13px] text-[var(--obs-ink-muted)]">
        Go to <span className="font-semibold text-[var(--obs-ink)]">{triage.department}</span>
      </p>
      <HospitalMatch hospital={recommendedHospital} />
      <ul className="list-disc space-y-1.5 pl-4 text-[13px] leading-relaxed marker:text-[var(--obs-ink-muted)]">
        {triage.guidanceBullets.map((bullet) => (
          <li key={bullet}>{bullet}</li>
        ))}
      </ul>
      <p className="text-xs leading-relaxed text-[var(--obs-ink-muted)]">{triage.disclaimer}</p>
    </div>
  );
}

export function WhatsAppStage() {
  const [messages, setMessages] = useState<ChatMessage[]>(SEED_MESSAGES);
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState(false);
  const nextId = useRef(SEED_MESSAGES.length + 1);
  const activeRequest = useRef<AbortController | null>(null);
  const threadRef = useRef<HTMLDivElement>(null);
  const phoneRef = useRef<HTMLDivElement>(null);

  useEffect(() => () => activeRequest.current?.abort(), []);

  useEffect(() => {
    const thread = threadRef.current;
    if (!thread) return;
    if (messages === SEED_MESSAGES) {
      thread.scrollTop = 0;
      return;
    }
    const userBubbles = thread.querySelectorAll<HTMLElement>('[data-kind="user"]');
    const latest = userBubbles[userBubbles.length - 1];
    if (latest) thread.scrollTop = latest.offsetTop - 12;
  }, [messages, pending]);

  async function send(rawText: string) {
    const text = rawText.trim();
    if (!text || activeRequest.current) return;

    const controller = new AbortController();
    activeRequest.current = controller;
    setMessages((prev) => [...prev, { id: nextId.current++, kind: 'user', text }]);
    setPending(true);

    let outcome: ChatMessage;
    try {
      const [reply] = await Promise.all([
        requestTriage(
          text,
          AbortSignal.any([controller.signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)]),
        ),
        new Promise((resolve) => setTimeout(resolve, MIN_TYPING_MS)),
      ]);
      outcome = { id: nextId.current++, kind: 'triage', reply };
    } catch {
      outcome = { id: nextId.current++, kind: 'error', retryText: text };
    }

    if (controller.signal.aborted) return;
    activeRequest.current = null;
    setPending(false);
    setMessages((prev) => [...prev, outcome]);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !draft.trim()) return;
    void send(draft);
    setDraft('');
  }

  function handleQuickPrompt(text: string) {
    void send(text);
    if (window.matchMedia('(max-width: 1023px)').matches) {
      phoneRef.current?.scrollIntoView({ block: 'center' });
    }
  }

  function reset() {
    activeRequest.current?.abort();
    activeRequest.current = null;
    setPending(false);
    setDraft('');
    setMessages(SEED_MESSAGES);
  }

  return (
    <section
      id="whatsapp"
      aria-labelledby="whatsapp-heading"
      className="font-body border-t border-[var(--obs-line)] bg-[var(--obs-0)] py-20 text-[var(--obs-ink)] md:py-28"
    >
      <div className="mx-auto grid max-w-[1440px] items-center gap-14 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
        <div className="min-w-0 lg:col-span-6">
          <h2
            id="whatsapp-heading"
            className="font-display text-[2.6rem] font-extrabold leading-[1] tracking-[-0.03em] sm:text-6xl xl:text-7xl"
          >
            Zero install.
            <br />
            Lives inside <span className="font-editorial text-[var(--pulse)]">WhatsApp.</span>
          </h2>
          <p className="mt-6 max-w-[54ch] text-base leading-relaxed text-[var(--obs-ink-muted)] md:text-lg">
            The <code className="font-mono-num text-[0.9em] text-[var(--obs-ink)]">whatsapp bot/</code>{' '}
            service runs on FastAPI and Twilio, built to reach 500M+ rural Indian users in the app they
            already have. People write in English, Hindi, Marathi, Tamil, Bengali or Telugu script, with
            nothing to download.
          </p>

          <dl className="mt-10 max-w-xl divide-y divide-[var(--obs-line)] border-y border-[var(--obs-line)]">
            {SPECS.map((spec) => (
              <div key={spec.term} className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-3.5">
                <dt className="text-sm text-[var(--obs-ink-muted)]">{spec.term}</dt>
                <dd className="font-mono-num text-sm font-medium">{spec.value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-8 overflow-hidden rounded-[28px] border border-[#e4dac8] bg-[#fdf8ed] p-3">
            <Image
              src="/clinic-diorama.webp"
              alt="3D miniature terracotta Indian village health clinic with neem trees, marigold flowers, ambulance, and floating cobalt chat bubble arch"
              width={480}
              height={480}
              className="mx-auto h-auto w-full max-w-[300px] object-contain"
            />
          </div>

          <h3 className="mt-8 text-base font-bold tracking-normal">Tap to send to the phone</h3>
          <ul className="mt-2 grid max-w-xl sm:grid-cols-2 sm:gap-x-8">
            {QUICK_PROMPTS.map((prompt) => (
              <li key={prompt.lang} className="border-b border-[var(--obs-line)]">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => handleQuickPrompt(prompt.text)}
                  className="group flex min-h-[60px] w-full items-center justify-between gap-3 py-2.5 text-left transition-colors duration-150 hover:text-[var(--pulse)] active:text-[var(--pulse)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="min-w-0">
                    <span lang={prompt.lang} className="block text-[15px] font-medium leading-snug">
                      {prompt.text}
                    </span>
                    <span className="text-xs text-[var(--obs-ink-muted)]">{prompt.label}</span>
                  </span>
                  <ArrowUpRight
                    className="h-4 w-4 shrink-0 text-[var(--obs-ink-muted)] group-hover:text-[var(--pulse)]"
                    aria-hidden="true"
                  />
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="min-w-0 lg:col-span-6">
          <div
            ref={phoneRef}
            role="group"
            aria-label="WhatsApp phone simulator"
            className="mx-auto max-w-[380px] overflow-hidden rounded-[32px] border border-[#c9bca5] bg-[#efeae2] shadow-[0_24px_56px_rgba(17,24,39,0.12)]"
          >
            <div className="flex items-center gap-3 border-b border-[#064e3b] bg-[#075e54] px-4 py-3 text-white">
              <span
                aria-hidden="true"
                className="font-display flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-lg font-extrabold text-[#075e54]"
              >
                P
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-bold text-white">Pulses.life Health Bot</p>
                <p className="flex items-center gap-1.5 text-xs text-emerald-100">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 shrink-0 rounded-full bg-[#34d399]"
                  />
                  Online · Verified
                </p>
              </div>
              <button
                type="button"
                onClick={reset}
                aria-label="Reset conversation"
                title="Reset conversation"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-emerald-100 transition-colors duration-150 hover:bg-white/15 hover:text-white active:bg-white/25"
              >
                <RotateCcw className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>
            </div>

            <div
              ref={threadRef}
              role="log"
              aria-label="Conversation"
              aria-busy={pending}
              tabIndex={0}
              className="relative h-[500px] space-y-3 overflow-y-auto [scrollbar-color:var(--obs-line-strong)_transparent] [scrollbar-width:thin] overscroll-contain px-3 py-4 focus-visible:-outline-offset-2"
            >
              {messages.map((message) =>
                message.kind === 'user' ? (
                  <div
                    key={message.id}
                    data-kind="user"
                    className="ml-auto flex w-fit max-w-[84%] items-end gap-2 rounded-2xl rounded-tr-sm border border-[#bde6b4] bg-[#d9fdd3] px-3 py-2 text-[#111827] shadow-xs"
                  >
                    <p className="min-w-0 whitespace-pre-wrap text-[15px] leading-relaxed [overflow-wrap:anywhere]">
                      <span className="sr-only">You: </span>
                      {message.text}
                    </p>
                    <CheckCheck
                      className="mb-1 h-3.5 w-3.5 shrink-0 text-[var(--pulse)]"
                      aria-hidden="true"
                    />
                  </div>
                ) : (
                  <div
                    key={message.id}
                    className="w-fit max-w-[92%] rounded-2xl rounded-tl-sm border border-[#e4dac8] bg-white px-3.5 py-3 text-[#111827] shadow-xs"
                  >
                    {message.kind === 'welcome' && (
                      <p className="text-[15px] leading-relaxed">
                        <span lang="mr">नमस्कार!</span> Describe your symptoms in any of six languages.
                        I will point you to the right department and hospital.
                      </p>
                    )}
                    {message.kind === 'triage' && <TriageBubble reply={message.reply} />}
                    {message.kind === 'error' && (
                      <div className="space-y-3">
                        <p className="text-[15px] leading-relaxed">
                          I could not check that symptom. If this is urgent, do not wait for a reply.
                        </p>
                        <CallAmbulance />
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => void send(message.retryText)}
                          className="min-h-[44px] w-full rounded-lg border border-[var(--obs-line-strong)] px-4 text-sm font-semibold transition-colors duration-150 hover:border-[var(--pulse)] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Try again
                        </button>
                      </div>
                    )}
                  </div>
                ),
              )}
              {pending && (
                <div className="flex w-fit items-center gap-1.5 rounded-2xl rounded-tl-sm bg-[#1a2723] px-4 py-4">
                  <span className="sr-only">Bot is typing</span>
                  {[0, 160, 320].map((delay) => (
                    <span
                      key={delay}
                      aria-hidden="true"
                      className="h-2 w-2 animate-pulse rounded-full bg-[var(--obs-ink-muted)]"
                      style={{ animationDelay: `${delay}ms` }}
                    />
                  ))}
                </div>
              )}
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 border-t border-[var(--obs-line)] bg-[#14201c] p-3"
            >
              <input
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                maxLength={MAX_SYMPTOM_LENGTH}
                autoComplete="off"
                enterKeyHint="send"
                aria-label="Describe a symptom"
                placeholder="Describe a symptom"
                className="h-11 min-w-0 flex-1 rounded-full border border-[var(--obs-line-strong)] bg-white px-4 text-base placeholder:text-[var(--obs-ink-muted)]"
              />
              <button
                type="submit"
                disabled={pending || !draft.trim()}
                aria-label="Send symptom"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--pulse)] text-[var(--obs-0)] transition-colors duration-150 hover:bg-[#3ddc93] disabled:cursor-not-allowed disabled:bg-[var(--obs-3)] disabled:text-[var(--obs-ink-muted)]"
              >
                <SendHorizontal className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>
            </form>
          </div>
          <p className="mx-auto mt-4 max-w-[380px] text-center text-[13px] leading-relaxed text-[var(--obs-ink-muted)]">
            Simulator running live triage rules. Hospital matches assume a patient in{' '}
            {PATIENT_PRESETS[0].area}. Bed data is simulated.
          </p>
        </div>
      </div>
    </section>
  );
}
