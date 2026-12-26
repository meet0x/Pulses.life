'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { JSX } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Hospital,
  Mic,
  MicOff,
  PhoneCall,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  MANDATORY_DISCLAIMER,
  SUPPORTED_LANGUAGES,
  TRIAGE_PRESETS,
} from '@/data/triageData';
import { analyzeSymptomInput } from '@/lib/severityParser';
import type { LanguageCode, SeverityLevel, TriagePreset, TriageResult } from '@/types/pulses';
import { PulseWaveform } from './PulseWaveform';

interface VoiceTriageStudioProps {
  onEscalateToDispatch: (specialist: string, requireTrauma: boolean) => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  readonly length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: {
    readonly length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

interface WindowWithSpeech extends Window {
  SpeechRecognition?: SpeechRecognitionCtor;
  webkitSpeechRecognition?: SpeechRecognitionCtor;
}

const SEVERITY_CONFIG: Record<
  SeverityLevel,
  { badge: string; dot: string; cardBorder: string; label: string }
> = {
  CRITICAL: {
    badge: 'bg-[var(--emergency-soft)] text-[var(--emergency-dark)] border-[var(--emergency)]/35',
    dot: 'bg-[var(--emergency)]',
    cardBorder: 'border-[var(--emergency)]/40',
    label: 'CRITICAL',
  },
  MODERATE: {
    badge: 'bg-[var(--warning-soft)] text-[var(--warning)] border-[var(--warning)]/35',
    dot: 'bg-[var(--warning)]',
    label: 'MODERATE',
    cardBorder: 'border-[var(--warning)]/35',
  },
  LOW: {
    badge: 'bg-[var(--safe-soft)] text-[var(--safe)] border-[var(--safe)]/35',
    dot: 'bg-[var(--safe)]',
    cardBorder: 'border-[var(--safe)]/35',
    label: 'LOW',
  },
};

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as WindowWithSpeech;
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function VoiceTriageStudio({
  onEscalateToDispatch,
}: VoiceTriageStudioProps): JSX.Element {
  const initialPreset = TRIAGE_PRESETS[0];
  const [selectedLang, setSelectedLang] = useState<LanguageCode>(initialPreset.language);
  const [symptomText, setSymptomText] = useState<string>(initialPreset.phrase);
  const [result, setResult] = useState<TriageResult | null>(() =>
    analyzeSymptomInput(initialPreset.phrase, initialPreset.language),
  );
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const selectedLanguageMeta = useMemo(
    () => SUPPORTED_LANGUAGES.find((lang) => lang.code === selectedLang) ?? SUPPORTED_LANGUAGES[0],
    [selectedLang],
  );

  const totalLatencyMs = useMemo(
    () => (result ? result.traceSteps.reduce((acc, s) => acc + s.latencyMs, 0) : 0),
    [result],
  );

  const stopSpeechOutput = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const runAnalysis = (text: string, lang: LanguageCode) => {
    const cleaned = text.trim();
    if (!cleaned) {
      setNotice('Please type or speak a symptom phrase before running analysis.');
      return;
    }
    stopSpeechOutput();
    setNotice(null);
    setResult(analyzeSymptomInput(cleaned, lang));
  };

  const handlePresetClick = (preset: TriagePreset) => {
    setSelectedLang(preset.language);
    setSymptomText(preset.phrase);
    runAnalysis(preset.phrase, preset.language);
  };

  const handleToggleMic = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const RecognitionCtor = getSpeechRecognitionCtor();
    if (!RecognitionCtor) {
      setNotice(
        'Voice capture via Web Speech API is unavailable in this browser. Use a preset chip or type symptoms directly.',
      );
      return;
    }

    setNotice(null);
    try {
      const recognition = new RecognitionCtor();
      recognition.lang = selectedLanguageMeta.speechLocale;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        const transcript = event.results[0]?.[0]?.transcript?.trim() ?? '';
        if (transcript) {
          setSymptomText(transcript);
          runAnalysis(transcript, selectedLang);
        } else {
          setNotice('No speech was detected. Please try again closer to your microphone.');
        }
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setNotice('Microphone permission was denied. Allow mic access or type your symptoms.');
        } else if (event.error === 'no-speech') {
          setNotice('No speech heard. Tap the mic and describe symptoms clearly.');
        } else {
          setNotice('Voice capture could not complete. You can type or select a sample phrase.');
        }
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
      recognitionRef.current = null;
      setNotice('Unable to start microphone capture. Please type or tap a quick preset.');
    }
  };

  const handleSpeakGuidance = () => {
    if (!result) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setNotice('Audio readout (Speech Synthesis) is not supported in this browser.');
      return;
    }

    if (isSpeaking) {
      stopSpeechOutput();
      return;
    }

    setNotice(null);
    try {
      window.speechSynthesis.cancel();
      const spokenText = `${result.guidanceTitle}. ${result.guidanceBullets.join(' ')} Recommended facility: ${result.recommendedFacility}.`;
      const utterance = new SpeechSynthesisUtterance(spokenText);
      utterance.lang = 'en-IN';
      utterance.rate = 0.96;
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => {
        setIsSpeaking(false);
        setNotice('Could not play spoken guidance on this device.');
      };
      setIsSpeaking(true);
      window.speechSynthesis.speak(utterance);
    } catch {
      setIsSpeaking(false);
      setNotice('Audio readout is unavailable right now.');
    }
  };

  const handleClear = () => {
    recognitionRef.current?.stop();
    setIsListening(false);
    stopSpeechOutput();
    setSymptomText('');
    setResult(null);
    setNotice(null);
  };

  const handleEmergencyDispatch = () => {
    if (!result) return;
    const requireTrauma =
      result.matchedKeyword === 'accident' || result.matchedKeyword === 'trauma';
    onEscalateToDispatch(result.specialistRequired, requireTrauma);
    const dispatchEl = document.getElementById('dispatch-lab');
    dispatchEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const severityMeta = result ? SEVERITY_CONFIG[result.severity] : null;

  return (
    <section
      id="voice-studio"
      className="border-b border-[var(--border)] bg-[var(--surface)] py-16 md:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1 text-xs font-semibold uppercase tracking-[0.08em] text-[var(--brand-teal-text)]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Interactive Voice & Script Workbench
          </div>
          <h2 className="font-display mt-3 text-3xl font-extrabold tracking-[-0.025em] text-[var(--ink)] sm:text-4xl">
            Test the Voice-First Triage Engine
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[var(--ink-secondary)]">
            Browser-local simulation of Sarvam Saaras → Mayura → ChromaDB RAG → 108 Override. Uses
            the repo&apos;s real 6-language keyword &amp; triage rules.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Input panel */}
          <div className="rounded-[22px] border border-[var(--border)] bg-[var(--bg)] p-5 sm:p-6 lg:col-span-5">
            <div>
              <span className="block text-xs font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
                1. Choose input language
              </span>
              <div className="mt-2.5 flex flex-wrap gap-2" role="group" aria-label="Language picker">
                {SUPPORTED_LANGUAGES.map((lang) => {
                  const isActive = lang.code === selectedLang;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setSelectedLang(lang.code)}
                      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors ${
                        isActive
                          ? 'border-[var(--brand-blue)] bg-[var(--brand-blue)] text-white shadow-[var(--shadow-xs)]'
                          : 'border-[var(--border)] bg-white text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]'
                      }`}
                    >
                      <span>{lang.native}</span>
                      <span
                        className={`text-xs ${
                          isActive ? 'text-white/80' : 'text-[var(--ink-muted)]'
                        }`}
                      >
                        {lang.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-5">
              <span className="block text-xs font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
                2. Or tap a quick phrase
              </span>
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {TRIAGE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handlePresetClick(preset)}
                    className={`flex min-h-[48px] flex-col items-start justify-center rounded-xl border px-3 py-2 text-left transition-colors ${
                      symptomText.trim() === preset.phrase
                        ? 'border-[var(--brand-teal)] bg-[var(--brand-teal-soft)]'
                        : 'border-[var(--border)] bg-white hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <span className="line-clamp-1 text-xs font-semibold text-[var(--ink)]">
                      {preset.phrase}
                    </span>
                    <span className="mt-0.5 text-xs text-[var(--ink-muted)]">
                      {preset.languageNative} · {preset.translationEn}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="symptom-input"
                  className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]"
                >
                  3. Speak or type symptoms
                </label>
                <span className="font-mono-num text-xs text-[var(--ink-muted)]">
                  Mic: {selectedLanguageMeta.speechLocale}
                </span>
              </div>
              <textarea
                id="symptom-input"
                rows={3}
                value={symptomText}
                onChange={(e) => setSymptomText(e.target.value)}
                placeholder="Type symptoms in English, Hindi, Marathi, Tamil, Bengali, or Telugu..."
                className="mt-2 w-full resize-none rounded-2xl border border-[var(--border-strong)] bg-white px-4 py-3 text-[15px] leading-relaxed text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--brand-blue)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-blue)]/20"
              />
            </div>

            {notice && (
              <div
                role="status"
                className="mt-3 flex items-start gap-2 rounded-xl border border-[var(--warning)]/30 bg-[var(--warning-soft)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--warning)]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{notice}</span>
              </div>
            )}

            <div className="mt-4 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleToggleMic}
                aria-pressed={isListening}
                className={`inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors ${
                  isListening
                    ? 'border-[var(--emergency)] bg-[#b91c1c] text-white'
                    : 'border-[var(--brand-teal)]/45 bg-[var(--brand-teal-soft)] text-[var(--ink)] hover:border-[var(--brand-teal)]'
                }`}
              >
                {isListening ? (
                  <>
                    <MicOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Stop Listening
                  </>
                ) : (
                  <>
                    <Mic className="h-4 w-4 shrink-0 text-[var(--brand-teal-text)]" aria-hidden="true" />
                    Speak Symptoms
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => runAnalysis(symptomText, selectedLang)}
                className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-full bg-[var(--brand-blue)] px-5 text-sm font-semibold text-white shadow-[var(--shadow-xs)] transition-colors hover:bg-[var(--brand-blue-hover)]"
              >
                Analyze Symptoms
              </button>

              <button
                type="button"
                onClick={handleClear}
                aria-label="Clear symptom input and result"
                className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-white px-4 text-sm font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Clear
              </button>
            </div>
          </div>

          {/* Output panel */}
          <div className="space-y-4 lg:col-span-7" aria-live="polite">
            {!result || !severityMeta ? (
              <div className="flex min-h-[380px] flex-col items-center justify-center rounded-[22px] border border-dashed border-[var(--border-strong)] bg-[var(--bg)] px-6 py-12 text-center">
                <div className="h-14 w-56 opacity-75">
                  <PulseWaveform active={false} />
                </div>
                <h3 className="font-display mt-5 text-xl font-bold text-[var(--ink)]">
                  Ready to triage your symptom phrase
                </h3>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-[var(--ink-secondary)]">
                  Select a native language preset, speak via the microphone, or type symptoms on the
                  left to inspect the 4-stage pipeline trace and clinical guidance.
                </p>
              </div>
            ) : (
              <>
                {result.isEmergency && (
                  <div className="rounded-[20px] border border-[var(--emergency-dark)] bg-[var(--emergency)] p-4 text-white shadow-[var(--shadow-sm)] sm:p-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-start gap-3">
                        <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
                        <div>
                          <div className="font-display text-base font-extrabold tracking-tight">
                            108 Emergency Override Active
                          </div>
                          <p className="mt-0.5 text-xs text-white/90 sm:text-sm">
                            {result.summaryForHospital}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <a
                          href="tel:108"
                          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-white px-4 text-sm font-bold text-[var(--emergency-dark)] transition hover:bg-[var(--emergency-soft)]"
                        >
                          <PhoneCall className="h-4 w-4 shrink-0" aria-hidden="true" />
                          Call <span className="font-mono-num">108</span>
                        </a>
                        <button
                          type="button"
                          onClick={handleEmergencyDispatch}
                          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-white/55 bg-[var(--emergency-dark)] px-4 text-sm font-semibold text-white transition hover:bg-white hover:text-[var(--emergency-dark)]"
                        >
                          Route Nearest Ambulance
                          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Triage result card */}
                <div
                  className={`overflow-hidden rounded-[22px] border bg-white shadow-[var(--shadow-sm)] ${severityMeta.cardBorder}`}
                >
                  <div className="p-5 sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${severityMeta.badge}`}
                          >
                            <span className={`h-2 w-2 rounded-full ${severityMeta.dot}`} />
                            {severityMeta.label}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1 text-xs font-semibold text-[var(--ink-secondary)]">
                            <Activity className="h-3.5 w-3.5 text-[var(--brand-teal-text)]" aria-hidden="true" />
                            <span className="font-mono-num uppercase">
                              {result.detectedLanguage}
                            </span>
                          </span>
                        </div>
                        <h3 className="font-display mt-3 text-xl font-bold text-[var(--ink)] sm:text-2xl">
                          {result.guidanceTitle}
                        </h3>
                        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                          Department: <strong className="text-[var(--ink)]">{result.department}</strong>{' '}
                          · Specialist:{' '}
                          <strong className="text-[var(--ink)]">{result.specialistRequired}</strong>
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={handleSpeakGuidance}
                        className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors ${
                          isSpeaking
                            ? 'border-[var(--brand-blue)] bg-[var(--brand-blue)] text-white'
                            : 'border-[var(--border-strong)] bg-[var(--bg)] text-[var(--ink)] hover:border-[var(--brand-blue)] hover:bg-[var(--brand-blue-soft)]'
                        }`}
                      >
                        {isSpeaking ? (
                          <>
                            <VolumeX className="h-4 w-4 shrink-0" aria-hidden="true" />
                            Stop Audio
                          </>
                        ) : (
                          <>
                            <Volume2 className="h-4 w-4 shrink-0 text-[var(--brand-blue)]" aria-hidden="true" />
                            Speak Guidance
                          </>
                        )}
                      </button>
                    </div>

                    <div className="mt-4 h-12 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1">
                      <PulseWaveform active emergency={result.isEmergency} />
                    </div>

                    {/* Predicted needs */}
                    <div className="mt-4 flex flex-wrap gap-2">
                      {result.predictedNeeds.map((need) => (
                        <span
                          key={need}
                          className="inline-flex items-center rounded-full border border-[var(--brand-teal)]/25 bg-[var(--brand-teal-soft)] px-3 py-1 text-xs font-semibold text-[var(--ink)]"
                        >
                          {need}
                        </span>
                      ))}
                    </div>

                    {/* Guidance bullets */}
                    <ul className="mt-5 space-y-2.5">
                      {result.guidanceBullets.map((bullet) => (
                        <li
                          key={bullet}
                          className="flex items-start gap-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]"
                        >
                          <CheckCircle2
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              result.isEmergency
                                ? 'text-[var(--emergency)]'
                                : 'text-[var(--brand-emerald)]'
                            }`}
                            aria-hidden="true"
                          />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>

                    {/* Recommended facility & RAG citation */}
                    <div className="mt-5 grid grid-cols-1 gap-3 border-t border-[var(--border)] pt-4 sm:grid-cols-2">
                      <div className="flex items-start gap-2.5 rounded-xl bg-[var(--bg)] p-3">
                        <Hospital
                          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-blue)]"
                          aria-hidden="true"
                        />
                        <div>
                          <div className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                            Recommended Facility
                          </div>
                          <div className="mt-0.5 text-xs font-semibold text-[var(--ink)]">
                            {result.recommendedFacility}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-start gap-2.5 rounded-xl bg-[var(--bg)] p-3">
                        <BookOpen
                          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand-teal-text)]"
                          aria-hidden="true"
                        />
                        <div>
                          <div className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                            RAG Source Citation
                          </div>
                          <div className="mt-0.5 text-xs font-semibold text-[var(--ink)]">
                            {result.sourceCitation}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-[var(--border)] bg-[var(--surface-muted)]/75 px-5 py-3 text-xs text-[var(--ink-secondary)] sm:px-6">
                    {MANDATORY_DISCLAIMER}
                  </div>
                </div>

                {/* 4-step pipeline trace cards */}
                <div className="rounded-[22px] border border-[var(--border)] bg-[var(--bg)] p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
                      4-Step Pipeline Trace
                    </span>
                    <span className="font-mono-num text-xs font-bold text-[var(--ink)]">
                      Total: {totalLatencyMs} ms
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {result.traceSteps.map((step, index) => (
                      <div
                        key={step.stage}
                        className="rounded-xl border border-[var(--border)] bg-white p-3.5 shadow-[var(--shadow-xs)]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 text-xs font-bold text-[var(--ink)]">
                            <span className="font-mono-num inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--brand-blue-soft)] text-xs text-[var(--brand-blue)]">
                              {index + 1}
                            </span>
                            {step.stage}
                          </span>
                          <span className="font-mono-num shrink-0 rounded-full bg-[var(--surface-muted)] px-2 py-0.5 text-xs font-semibold text-[var(--ink-secondary)]">
                            {step.latencyMs} ms
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                          {step.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
