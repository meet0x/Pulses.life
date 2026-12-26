'use client';

import type { FormEvent } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type * as Leaflet from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ArrowRight, Loader2, Mic, Phone, Square, Volume2, VolumeX } from 'lucide-react';
import { PATIENT_PRESETS, PUNE_HOSPITALS } from '@/data/hospitals';
import { SUPPORTED_LANGUAGES } from '@/data/triageData';
import type {
  Ambulance,
  Coordinates,
  Hospital,
  HospitalScore,
  LanguageCode,
  RoutingResult,
  SeverityLevel,
  TriageResult,
} from '@/types/pulses';
import { AudioPulseBars } from './AudioPulseBars';

/* ------------------------------------------------------------------ types */

interface TriageResponse {
  triage: TriageResult;
  meta: { serverLatencyMs: number; requireTrauma: boolean };
}

interface DispatchResponse extends RoutingResult {
  assignedAmbulance: Ambulance;
  meta: { serverLatencyMs: number };
}

interface RouteParams {
  patient: Coordinates;
  specialist: string;
  requireTrauma: boolean;
  excludedIds: string[];
}

interface DispatchRun {
  status: 'standby' | 'enroute' | 'arrived';
  progress: number;
}

type MicState = 'idle' | 'starting' | 'listening';
type ApiState = 'checking' | 'ready' | 'offline';
type ChimeKind = 'on' | 'alert' | 'dispatch';

interface SpeechResultEvent {
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
}

interface SpeechRecognizer {
  lang: string;
  interimResults: boolean;
  onstart: (() => void) | null;
  onresult: ((event: SpeechResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognizer;
  webkitSpeechRecognition?: new () => SpeechRecognizer;
};

/* -------------------------------------------------------------- constants */

const TRIP_DURATION_MS = 9000;
const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const FLEET_SIZE = PUNE_HOSPITALS.reduce((sum, h) => sum + h.ambulances.length, 0);

const QUICK_TRIGGERS: { phrase: string; language: LanguageCode; tag: string }[] = [
  { phrase: 'मला छाती दुखते', language: 'mr', tag: 'MR · Cardiac' },
  { phrase: 'बुखार 3 दिन से', language: 'hi', tag: 'HI · Fever' },
  { phrase: 'மார்பு வலி', language: 'ta', tag: 'TA · Cardiac' },
  { phrase: 'Road accident', language: 'en', tag: 'EN · Trauma' },
];

const SEVERITY_CLASS: Record<SeverityLevel, string> = {
  CRITICAL: 'bg-[var(--emergency-soft)] text-[#9f1239]',
  MODERATE: 'bg-[var(--amber-soft)] text-[var(--amber)]',
  LOW: 'bg-[var(--pulse-soft)] text-[var(--pulse)]',
};

const API_LABEL: Record<ApiState, string> = {
  checking: 'API CHECKING',
  ready: 'API READY',
  offline: 'API OFFLINE',
};

const INITIAL_PARAMS: RouteParams = {
  patient: PATIENT_PRESETS[0].coordinates,
  specialist: 'General',
  requireTrauma: false,
  excludedIds: [],
};

const STANDBY: DispatchRun = { status: 'standby', progress: 0 };

/* ---------------------------------------------------------------- helpers */

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'Unexpected error.';

async function postJson<T>(url: string, body: unknown, signal: AbortSignal): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  const payload = (await response.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!response.ok || !payload) {
    throw new Error(payload?.error ?? `Request failed (${response.status}).`);
  }
  return payload;
}

function formatCountdown(totalSeconds: number): string {
  const seconds = Math.max(0, Math.ceil(totalSeconds));
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

function playChime(context: AudioContext, kind: ChimeKind) {
  const notes = { on: [660], alert: [740, 587], dispatch: [523, 784] }[kind];
  notes.forEach((frequency, i) => {
    const start = context.currentTime + i * 0.18;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.08, start + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.5);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.52);
  });
}

/* ------------------------------------------------------------ map markers */

function el(style: Partial<CSSStyleDeclaration>, text?: string, className?: string): HTMLElement {
  const node = document.createElement('div');
  Object.assign(node.style, style);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function patientMarkerElement(): HTMLElement {
  const root = el({ position: 'relative', width: '32px', height: '32px' });
  root.append(
    el(
      { position: 'absolute', inset: '4px', borderRadius: '50%', background: '#ef3330' },
      undefined,
      'animate-beacon',
    ),
    el({
      position: 'absolute',
      inset: '8px',
      borderRadius: '50%',
      background: '#ef3330',
      border: '3px solid #ffffff',
    }),
  );
  return root;
}

function hospitalMarkerElement(
  hospital: Hospital,
  score: HospitalScore | undefined,
  isWinner: boolean,
  isExcluded: boolean,
): HTMLElement {
  const inactive = isExcluded || !score;
  const root = el({ position: 'relative', width: '28px', height: '28px' });
  root.append(
    el(
      {
        display: 'grid',
        placeItems: 'center',
        width: '28px',
        height: '28px',
        borderRadius: '6px',
        font: '600 13px/1 var(--font-mono)',
        background: isWinner ? '#047857' : '#ffffff',
        color: isWinner ? '#ffffff' : inactive ? '#6b7280' : '#111827',
        border: `1.5px ${inactive ? 'dashed' : 'solid'} ${isWinner ? '#047857' : '#9ca3af'}`,
      },
      isExcluded ? '×' : score ? String(score.totalScore) : 'H',
    ),
  );
  if (isWinner) {
    root.append(
      el(
        {
          position: 'absolute',
          top: '32px',
          left: '50%',
          transform: 'translateX(-50%)',
          whiteSpace: 'nowrap',
          padding: '3px 7px',
          borderRadius: '4px',
          font: '600 12px/1.2 var(--font-body)',
          background: '#ffffff',
          color: '#111827',
        },
        hospital.shortName,
      ),
    );
  }
  return root;
}

function hospitalPopupElement(hospital: Hospital, score: HospitalScore | undefined): HTMLElement {
  const root = el({ font: '500 13px/1.5 var(--font-body)' });
  root.append(
    el({ fontWeight: '700', fontSize: '14px' }, hospital.name),
    el({ color: '#4b5563' }, hospital.facilityType),
    el(
      { fontFamily: 'var(--font-mono)', marginTop: '6px' },
      score
        ? `${score.totalScore}/100 · ${score.distanceKm} km · ${score.bedsAvailable} beds`
        : `${hospital.bedsAvailable} beds · not in current ranking`,
    ),
    el({ color: '#4b5563', marginTop: '4px' }, `On duty: ${hospital.specialistsOnDuty.join(', ')}`),
  );
  return root;
}

function ambulanceMarkerElement(): HTMLElement {
  return el(
    {
      display: 'grid',
      placeItems: 'center',
      width: '40px',
      height: '24px',
      borderRadius: '5px',
      background: '#ffffff',
      color: '#b91c1c',
      border: '2px solid #ef3330',
      font: '700 13px/1 var(--font-mono)',
    },
    '108',
  );
}

/* -------------------------------------------------------------------- map */

interface CockpitMapProps {
  patient: Coordinates;
  route: DispatchResponse | null;
  excludedIds: string[];
  ambulance: Coordinates | null;
  onPickLocation: (point: Coordinates) => void;
}

function CockpitMap({ patient, route, excludedIds, ambulance, onPickLocation }: CockpitMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pickRef = useRef(onPickLocation);
  const ambulanceMarkerRef = useRef<Leaflet.Marker | null>(null);
  const [stage, setStage] = useState<{ L: typeof Leaflet; map: Leaflet.Map } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    pickRef.current = onPickLocation;
  }, [onPickLocation]);

  useEffect(() => {
    let cancelled = false;
    let map: Leaflet.Map | null = null;
    let observer: ResizeObserver | null = null;

    const init = async () => {
      try {
        const mod = await import('leaflet');
        const container = containerRef.current;
        if (cancelled || !container) return;
        const L = (mod as typeof mod & { default?: typeof Leaflet }).default ?? mod;

        map = L.map(container, {
          center: [18.515, 73.856],
          zoom: 13,
          minZoom: 10,
          // Matches the service corridor accepted by /api/dispatch.
          maxBounds: [
            [17.5, 72.5],
            [19.5, 75],
          ],
          maxBoundsViscosity: 1,
          scrollWheelZoom: false,
          // One-finger swipes must keep scrolling the page on touch screens.
          dragging: !window.matchMedia('(pointer: coarse)').matches,
          attributionControl: false,
        });
        L.control.attribution({ position: 'topright', prefix: false }).addTo(map);
        L.tileLayer(TILE_URL, {
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
          maxZoom: 19,
        }).addTo(map);
        map.on('click', (event: Leaflet.LeafletMouseEvent) => {
          pickRef.current({
            lat: Number(event.latlng.lat.toFixed(5)),
            lng: Number(event.latlng.lng.toFixed(5)),
          });
        });

        const created = map;
        observer = new ResizeObserver(() => created.invalidateSize());
        observer.observe(container);
        setStage({ L, map });
      } catch {
        if (!cancelled) setFailed(true);
      }
    };
    void init();

    return () => {
      cancelled = true;
      observer?.disconnect();
      map?.remove();
      ambulanceMarkerRef.current = null;
      setStage(null);
    };
  }, []);

  useEffect(() => {
    if (!stage) return;
    const { L, map } = stage;
    const marker = L.marker([patient.lat, patient.lng], {
      icon: L.divIcon({
        html: patientMarkerElement(),
        className: '',
        iconSize: [32, 32],
      }),
      title: 'Patient location',
      interactive: false,
      keyboard: false,
      zIndexOffset: 700,
    }).addTo(map);
    return () => {
      marker.remove();
    };
  }, [stage, patient]);

  useEffect(() => {
    if (!stage) return;
    const { L, map } = stage;
    const layer = L.layerGroup().addTo(map);

    for (const hospital of PUNE_HOSPITALS) {
      const score = route?.allScores.find((s) => s.hospitalId === hospital.hospitalId);
      const isWinner = route?.bestHospital.hospitalId === hospital.hospitalId;
      const isExcluded = excludedIds.includes(hospital.hospitalId);
      L.marker([hospital.coordinates.lat, hospital.coordinates.lng], {
        icon: L.divIcon({
          html: hospitalMarkerElement(hospital, score, isWinner, isExcluded),
          className: '',
          iconSize: [28, 28],
        }),
        title: hospital.name,
        zIndexOffset: isWinner ? 500 : 0,
      })
        .bindPopup(hospitalPopupElement(hospital, score))
        .addTo(layer);
    }

    if (route) {
      const { lat, lng } = route.bestHospital.coordinates;
      const line = L.polyline(
        [
          [lat, lng],
          [patient.lat, patient.lng],
        ],
        { color: '#047857', weight: 4, dashArray: '7 8', interactive: false },
      ).addTo(layer);
      if (!map.getBounds().pad(-0.12).contains(line.getBounds())) {
        map.fitBounds(line.getBounds(), {
          paddingTopLeft: [48, 48],
          paddingBottomRight: [48, 120],
          maxZoom: 13,
          animate: !prefersReducedMotion(),
        });
      }
    }

    return () => {
      layer.remove();
    };
  }, [stage, route, patient, excludedIds]);

  useEffect(() => {
    if (!stage) return;
    if (!ambulance) {
      ambulanceMarkerRef.current?.remove();
      ambulanceMarkerRef.current = null;
      return;
    }
    if (ambulanceMarkerRef.current) {
      ambulanceMarkerRef.current.setLatLng([ambulance.lat, ambulance.lng]);
      return;
    }
    const { L, map } = stage;
    ambulanceMarkerRef.current = L.marker([ambulance.lat, ambulance.lng], {
      icon: L.divIcon({ html: ambulanceMarkerElement(), className: '', iconSize: [40, 24] }),
      title: 'Ambulance 108',
      interactive: false,
      keyboard: false,
      zIndexOffset: 900,
    }).addTo(map);
  }, [stage, ambulance]);

  return (
    <div className="relative h-[360px] lg:h-auto lg:min-h-[480px] lg:flex-1">
      <div
        ref={containerRef}
        role="region"
        aria-label="Pune hospital map. Click to move the patient pin, or use the area buttons below."
        className="obsidian-map isolate !absolute inset-0"
      />
      {failed && (
        <p
          role="alert"
          className="absolute inset-0 grid place-items-center px-6 text-center text-sm text-[var(--obs-ink-muted)]"
        >
          The map could not load. Area buttons and hospital matching still work.
        </p>
      )}
    </div>
  );
}

/* -------------------------------------------------------------- score bars */

function ScoreBars({ score }: { score: HospitalScore }) {
  const rows = [
    { label: 'DIST', value: score.distanceScore, max: 45 },
    { label: 'SPEC', value: score.specialistScore, max: 30 },
    { label: 'BEDS', value: score.bedScore, max: 15 },
    { label: 'LOAD', value: score.loadScore, max: 10 },
  ];
  return (
    <dl className="grid grid-cols-4 gap-3">
      {rows.map((row) => (
        <div key={row.label}>
          <dt className="font-mono-num text-xs text-[var(--obs-ink-muted)]">{row.label}</dt>
          <dd className="font-mono-num text-sm text-[var(--obs-ink)]">
            {row.value}
            <span className="text-xs text-[var(--obs-ink-muted)]"> /{row.max}</span>
            <span aria-hidden="true" className="mt-1.5 block h-[2px] bg-[var(--obs-line-strong)]">
              <span
                className="block h-full origin-left bg-[var(--pulse)] transition-transform duration-300 ease-[var(--ease-out)]"
                style={{ transform: `scaleX(${row.value / row.max})` }}
              />
            </span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

/* ---------------------------------------------------------------- cockpit */

export function LivingCockpit() {
  const [apiState, setApiState] = useState<ApiState>('checking');
  const [soundOn, setSoundOn] = useState(false);

  const [text, setText] = useState('');
  const [language, setLanguage] = useState<LanguageCode>('mr');
  const [micState, setMicState] = useState<MicState>('idle');
  const [speaking, setSpeaking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [triage, setTriage] = useState<TriageResult | null>(null);
  const [latency, setLatency] = useState<{ roundTrip: number; server: number } | null>(null);
  const [triageLoading, setTriageLoading] = useState(false);

  const [params, setParams] = useState<RouteParams>(INITIAL_PARAMS);
  const [route, setRoute] = useState<DispatchResponse | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [run, setRun] = useState<DispatchRun>(STANDBY);

  const paramsRef = useRef<RouteParams>(INITIAL_PARAMS);
  const triageAbortRef = useRef<AbortController | null>(null);
  const routeAbortRef = useRef<AbortController | null>(null);
  const recognizerRef = useRef<SpeechRecognizer | null>(null);
  const chimeRef = useRef<AudioContext | null>(null);
  const rafRef = useRef(0);

  const isEmergency = triage?.isEmergency ?? false;
  const routeLoading = !route && !routeError;

  const chime = useCallback((kind: ChimeKind) => {
    if (chimeRef.current) playChime(chimeRef.current, kind);
  }, []);

  const requestRoute = useCallback(async (patch: Partial<RouteParams>) => {
    cancelAnimationFrame(rafRef.current);
    setRun(STANDBY);

    const next = { ...paramsRef.current, ...patch };
    paramsRef.current = next;
    setParams(next);
    // A match for the previous pin must never stay on screen for the new one.
    setRoute(null);
    setRouteError(null);

    routeAbortRef.current?.abort();
    const controller = new AbortController();
    routeAbortRef.current = controller;
    try {
      const response = await postJson<DispatchResponse>(
        '/api/dispatch',
        {
          ...next.patient,
          specialist: next.specialist,
          requireTrauma: next.requireTrauma,
          excludedIds: next.excludedIds,
        },
        controller.signal,
      );
      if (!controller.signal.aborted) setRoute(response);
    } catch (error) {
      if (!controller.signal.aborted) setRouteError(errorMessage(error));
    }
  }, []);

  const stopSpeaking = useCallback(() => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  const runTriage = useCallback(
    async (rawText: string, lang: LanguageCode) => {
      const symptom = rawText.trim();
      if (!symptom) {
        setNotice('Type or speak a symptom first.');
        return;
      }
      stopSpeaking();
      setNotice(null);
      setTriageLoading(true);

      triageAbortRef.current?.abort();
      const controller = new AbortController();
      triageAbortRef.current = controller;
      const startedAt = performance.now();
      try {
        const response = await postJson<TriageResponse>(
          '/api/triage',
          { text: symptom, language: lang, ...paramsRef.current.patient },
          controller.signal,
        );
        if (controller.signal.aborted) return;
        setLatency({
          roundTrip: Math.round(performance.now() - startedAt),
          server: response.meta.serverLatencyMs,
        });
        setTriage(response.triage);
        if (response.triage.isEmergency) chime('alert');
        void requestRoute({
          specialist: response.triage.specialistRequired,
          requireTrauma: response.meta.requireTrauma,
          excludedIds: [],
        });
      } catch (error) {
        if (controller.signal.aborted) return;
        setTriage(null);
        setLatency(null);
        setNotice(`Triage failed: ${errorMessage(error)} In an emergency, call 108.`);
      } finally {
        if (!controller.signal.aborted) setTriageLoading(false);
      }
    },
    [chime, requestRoute, stopSpeaking],
  );

  useEffect(() => {
    void requestRoute({});

    const health = new AbortController();
    fetch('/api/health', { signal: health.signal })
      .then((response) => setApiState(response.ok ? 'ready' : 'offline'))
      .catch(() => {
        if (!health.signal.aborted) setApiState('offline');
      });

    return () => {
      health.abort();
      routeAbortRef.current?.abort();
      triageAbortRef.current?.abort();
      cancelAnimationFrame(rafRef.current);
      const recognizer = recognizerRef.current;
      if (recognizer) {
        recognizer.onstart = recognizer.onresult = recognizer.onerror = recognizer.onend = null;
        recognizer.abort();
        recognizerRef.current = null;
      }
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      void chimeRef.current?.close();
      chimeRef.current = null;
    };
  }, [requestRoute]);

  const toggleSound = () => {
    if (chimeRef.current) {
      void chimeRef.current.close();
      chimeRef.current = null;
      setSoundOn(false);
      return;
    }
    try {
      chimeRef.current = new AudioContext();
      setSoundOn(true);
      chime('on');
    } catch {
      setNotice('Sound is unavailable in this browser.');
    }
  };

  const toggleMic = () => {
    if (recognizerRef.current) {
      recognizerRef.current.stop();
      return;
    }
    const speechWindow = window as SpeechWindow;
    const Recognizer = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!Recognizer) {
      setNotice('Voice input is not supported in this browser. Type the symptom instead.');
      return;
    }

    stopSpeaking();
    setNotice(null);
    const recognizer = new Recognizer();
    recognizer.lang = SUPPORTED_LANGUAGES.find((l) => l.code === language)?.speechLocale ?? 'en-IN';
    recognizer.interimResults = true;
    recognizer.onstart = () => setMicState('listening');
    recognizer.onresult = (event) => {
      const results = Array.from(event.results);
      const transcript = results.map((result) => result[0]?.transcript ?? '').join('').trim();
      setText(transcript);
      if (transcript && results.every((result) => result.isFinal)) {
        recognizer.stop();
        void runTriage(transcript, language);
      }
    };
    recognizer.onerror = ({ error }) => {
      if (error === 'aborted') return;
      setNotice(
        error === 'not-allowed' || error === 'service-not-allowed'
          ? 'Microphone access was denied. Allow it in the browser, or type the symptom.'
          : error === 'no-speech'
            ? 'No speech heard. Tap the mic and try again.'
            : 'Voice capture stopped. Try again, or type the symptom.',
      );
    };
    recognizer.onend = () => {
      recognizerRef.current = null;
      setMicState('idle');
    };

    recognizerRef.current = recognizer;
    setMicState('starting');
    try {
      recognizer.start();
    } catch {
      recognizerRef.current = null;
      setMicState('idle');
      setNotice('The microphone could not start. Type the symptom instead.');
    }
  };

  const toggleSpeech = () => {
    if (!triage) return;
    if (speaking) {
      stopSpeaking();
      return;
    }
    if (!('speechSynthesis' in window)) {
      setNotice('Read-aloud is not supported in this browser.');
      return;
    }
    const utterance = new SpeechSynthesisUtterance(
      `${triage.guidanceTitle}. ${triage.guidanceBullets.join(' ')}`,
    );
    utterance.lang = 'en-IN';
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const submitSymptom = (event: FormEvent) => {
    event.preventDefault();
    void runTriage(text, language);
  };

  const pickLocation = useCallback(
    (patient: Coordinates) => void requestRoute({ patient }),
    [requestRoute],
  );

  const startDispatch = () => {
    if (!route) return;
    chime('dispatch');
    cancelAnimationFrame(rafRef.current);
    setRun({ status: 'enroute', progress: 0 });
    const startedAt = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - startedAt) / TRIP_DURATION_MS));
      setRun({ status: progress < 1 ? 'enroute' : 'arrived', progress });
      if (progress < 1) rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
  };

  const rejectHospital = () => {
    if (!route) return;
    void requestRoute({ excludedIds: [...params.excludedIds, route.bestHospital.hospitalId] });
  };

  const winner = route?.winnerScore ?? null;
  const runnersUp =
    route?.allScores.filter((s) => s.hospitalId !== route.bestHospital.hospitalId).slice(0, 3) ?? [];
  // With every hospital excluded the API starts over, so keep the last one.
  const canReject = params.excludedIds.length < PUNE_HOSPITALS.length - 1;
  const rejectedNames = PUNE_HOSPITALS.filter((h) => params.excludedIds.includes(h.hospitalId)).map(
    (h) => h.shortName,
  );

  let ambulance: Coordinates | null = null;
  if (route && run.status !== 'standby') {
    const from = route.bestHospital.coordinates;
    const travelled = prefersReducedMotion() ? Math.floor(run.progress * 4) / 4 : run.progress;
    ambulance = {
      lat: from.lat + (params.patient.lat - from.lat) * travelled,
      lng: from.lng + (params.patient.lng - from.lng) * travelled,
    };
  }

  const detectedLanguage = SUPPORTED_LANGUAGES.find((l) => l.code === triage?.detectedLanguage);
  const micActive = micState !== 'idle';

  return (
    <section
      id="cockpit"
      aria-label="Live emergency cockpit"
      className="scroll-mt-14 bg-[var(--obs-0)] px-4 pt-8 pb-14 text-[var(--obs-ink)] sm:px-6 lg:min-h-[calc(100svh-56px)] lg:px-8"
    >
      <div className="mx-auto max-w-[1440px]">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <h2 className="font-display text-3xl font-extrabold leading-[1.06] tracking-[-0.03em] sm:text-4xl lg:text-5xl">
            Try the live voice-to-ER <span className="font-editorial text-[#047857]">cockpit.</span>
          </h2>
          <div className="flex items-center gap-3 lg:pb-1">
            <p className="font-mono-num text-xs leading-relaxed text-[var(--obs-ink-muted)] xl:whitespace-nowrap">
              PUN-CORRIDOR · {PUNE_HOSPITALS.length} HOSPITALS · {FLEET_SIZE} UNITS ·{' '}
              <span
                className={
                  apiState === 'ready'
                    ? 'text-[var(--pulse)]'
                    : apiState === 'offline'
                      ? 'text-[#9f1239]'
                      : undefined
                }
              >
                {API_LABEL[apiState]}
              </span>
            </p>
            <button
              type="button"
              aria-pressed={soundOn}
              aria-label="Sound ping"
              title={soundOn ? 'Mute sound ping' : 'Unmute sound ping'}
              onClick={toggleSound}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-[var(--obs-line)] text-[var(--obs-ink-muted)] transition-colors duration-150 hover:border-[var(--obs-line-strong)] hover:text-[var(--obs-ink)] aria-pressed:text-[var(--pulse)]"
            >
              {soundOn ? (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <div
          className={`mt-6 grid grid-cols-1 divide-y divide-[var(--obs-line)] overflow-hidden rounded-xl border bg-[var(--obs-1)] transition-colors duration-300 lg:grid-cols-12 lg:divide-x lg:divide-y-0 ${
            isEmergency ? 'border-[#ef3330]/70' : 'border-[var(--obs-line)]'
          }`}
        >
          {/* Voice & triage */}
          <div className="flex min-w-0 flex-col lg:col-span-3">
            <div className="flex items-center gap-3 border-b border-[var(--obs-line)] p-4">
              <button
                type="button"
                onClick={toggleMic}
                aria-pressed={micActive}
                aria-label={micActive ? 'Stop listening' : 'Speak your symptom'}
                className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition-colors duration-150 ${
                  micActive
                    ? 'bg-[var(--obs-ink)] text-[var(--obs-0)]'
                    : 'bg-[#047857] text-white hover:bg-[#065f46]'
                }`}
              >
                {micState === 'starting' ? (
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                ) : micState === 'listening' ? (
                  <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                ) : (
                  <Mic className="h-5 w-5" aria-hidden="true" />
                )}
              </button>
              <div className="min-w-0 flex-1">
                <AudioPulseBars
                  listening={micState === 'listening'}
                  emergency={isEmergency}
                  simulatedActive={triageLoading || speaking}
                />
              </div>
              <select
                aria-label="Spoken language"
                value={language}
                disabled={micActive}
                onChange={(event) => setLanguage(event.target.value as LanguageCode)}
                className="h-11 w-[84px] shrink-0 rounded-md border border-[var(--obs-line)] bg-[var(--obs-1)] px-2 text-[13px] text-[var(--obs-ink)] disabled:opacity-50"
              >
                {SUPPORTED_LANGUAGES.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.native}
                  </option>
                ))}
              </select>
            </div>

            <form onSubmit={submitSymptom} className="flex border-b border-[var(--obs-line)]">
              <input
                value={text}
                onChange={(event) => setText(event.target.value)}
                maxLength={600}
                aria-label="Describe the symptom"
                placeholder={micState === 'listening' ? 'Listening…' : 'Describe the symptom'}
                className="h-12 min-w-0 flex-1 bg-transparent px-4 text-base text-[var(--obs-ink)] placeholder:text-[var(--obs-ink-muted)] focus-visible:-outline-offset-2 lg:text-sm"
              />
              <button
                type="submit"
                disabled={triageLoading}
                className="inline-flex h-12 w-[72px] shrink-0 items-center justify-center border-l border-[var(--obs-line)] text-sm font-bold text-[var(--pulse)] transition-colors duration-150 hover:bg-[var(--obs-2)] focus-visible:-outline-offset-2 disabled:text-[var(--obs-ink-muted)]"
              >
                {triageLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-label="Running" />
                ) : (
                  'Run'
                )}
              </button>
            </form>

            <ul className="divide-y divide-[var(--obs-line)] border-b border-[var(--obs-line)]">
              {QUICK_TRIGGERS.map((trigger) => (
                <li key={trigger.phrase}>
                  <button
                    type="button"
                    onClick={() => {
                      setText(trigger.phrase);
                      setLanguage(trigger.language);
                      void runTriage(trigger.phrase, trigger.language);
                    }}
                    className="flex min-h-[44px] w-full items-center justify-between gap-2 px-4 text-left transition-colors duration-150 hover:bg-[var(--obs-2)] focus-visible:-outline-offset-2"
                  >
                    <span lang={trigger.language} className="text-[15px] font-medium">
                      {trigger.phrase}
                    </span>
                    <span className="font-mono-num shrink-0 text-xs text-[var(--obs-ink-muted)]">
                      {trigger.tag}
                    </span>
                  </button>
                </li>
              ))}
            </ul>

            <div aria-live="polite" className="flex flex-1 flex-col p-4">
              {notice && <p className="mb-3 text-sm text-[var(--amber)]">{notice}</p>}
              {triage ? (
                <div className={triageLoading ? 'opacity-50' : undefined}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="flex items-center gap-2 text-sm">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-bold ${SEVERITY_CLASS[triage.severity]}`}
                      >
                        {triage.severity}
                      </span>
                      <span className="text-[var(--obs-ink-muted)]">{detectedLanguage?.label}</span>
                    </p>
                    <button
                      type="button"
                      onClick={toggleSpeech}
                      aria-pressed={speaking}
                      aria-label={speaking ? 'Stop reading guidance' : 'Read guidance aloud'}
                      className="-my-2 -mr-2 inline-flex h-11 w-11 items-center justify-center rounded-md text-[var(--obs-ink-muted)] transition-colors duration-150 hover:bg-[var(--obs-2)] hover:text-[var(--obs-ink)]"
                    >
                      {speaking ? (
                        <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                      ) : (
                        <Volume2 className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  <p className="font-display mt-3 text-lg font-bold leading-tight tracking-[-0.02em]">
                    {triage.department}
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--obs-ink-muted)]">
                    {triage.guidanceBullets[0]}
                  </p>
                  {latency && (
                    <p className="font-mono-num mt-3 text-xs text-[var(--obs-ink-muted)]">
                      {latency.roundTrip} ms round trip · {latency.server} ms server
                    </p>
                  )}
                </div>
              ) : (
                !notice && (
                  <p className="text-sm leading-relaxed text-[var(--obs-ink-muted)]">
                    {triageLoading
                      ? 'Checking the symptom…'
                      : 'Tap a phrase or speak. Severity and department appear here.'}
                  </p>
                )
              )}
              <p className="mt-auto pt-4 text-xs leading-relaxed text-[var(--obs-ink-muted)]">
                General information, not a diagnosis.
              </p>
            </div>
          </div>

          {/* Map */}
          <div className="relative flex min-w-0 flex-col lg:col-span-5">
            <CockpitMap
              patient={params.patient}
              route={route}
              excludedIds={params.excludedIds}
              ambulance={ambulance}
              onPickLocation={pickLocation}
            />
            <div className="flex flex-wrap items-center gap-x-1 border-t border-[var(--obs-line)] bg-white/95 px-2 py-1 lg:absolute lg:inset-x-0 lg:bottom-0">
              <div role="group" aria-label="Patient area" className="flex flex-wrap">
                {PATIENT_PRESETS.map((preset) => {
                  const active =
                    preset.coordinates.lat === params.patient.lat &&
                    preset.coordinates.lng === params.patient.lng;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => pickLocation(preset.coordinates)}
                      className={`inline-flex h-11 items-center px-2.5 text-[13px] font-medium underline-offset-[6px] transition-colors duration-150 hover:text-[var(--obs-ink)] ${
                        active
                          ? 'text-[var(--obs-ink)] underline decoration-[var(--pulse)] decoration-2'
                          : 'text-[var(--obs-ink-muted)]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={params.requireTrauma}
                onClick={() => void requestRoute({ requireTrauma: !params.requireTrauma })}
                className="ml-auto inline-flex h-11 items-center gap-2 px-2.5 text-[13px] font-medium text-[var(--obs-ink)]"
              >
                Level-1 Trauma
                <span
                  aria-hidden="true"
                  className={`flex h-[18px] w-8 items-center rounded-full border px-[2px] transition-colors duration-150 ${
                    params.requireTrauma
                      ? 'border-[var(--pulse)] bg-[var(--pulse)]'
                      : 'border-[var(--obs-ink-dim)]'
                  }`}
                >
                  <span
                    className={`h-3 w-3 rounded-full transition-transform duration-150 ${
                      params.requireTrauma
                        ? 'translate-x-[14px] bg-[var(--obs-0)]'
                        : 'bg-[var(--obs-ink-muted)]'
                    }`}
                  />
                </span>
              </button>
            </div>
          </div>

          {/* Incoming ER */}
          <div className="flex min-w-0 flex-col lg:col-span-4" aria-busy={routeLoading}>
            <p className="sr-only" role="status">
              {run.status === 'enroute'
                ? 'Simulated ambulance en route.'
                : run.status === 'arrived'
                  ? 'Simulated ambulance reached the patient.'
                  : route
                    ? `Best match: ${route.bestHospital.name}, ${route.winnerScore.totalScore} out of 100.`
                    : ''}
            </p>

            {routeError && (
              <div role="alert" className="flex flex-1 flex-col items-start gap-4 p-5">
                <p className="text-sm leading-relaxed text-[var(--obs-ink)]">
                  Hospital matching failed: {routeError}
                </p>
                <button
                  type="button"
                  onClick={() => void requestRoute({})}
                  className="inline-flex h-11 items-center rounded-md border border-[var(--obs-line-strong)] px-4 text-sm font-bold hover:bg-[var(--obs-2)]"
                >
                  Try again
                </button>
              </div>
            )}

            {routeLoading && (
              <div className="grid min-h-[480px] flex-1 place-items-center">
                <p className="flex items-center gap-2 text-sm text-[var(--obs-ink-muted)]">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Ranking hospitals…
                </p>
              </div>
            )}

            {route && winner && (
              <>
                <div className="p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <h2 className="font-display text-[22px] font-extrabold leading-[1.1] tracking-[-0.03em]">
                        {route.bestHospital.name}
                      </h2>
                      <p className="mt-1.5 text-[13px] text-[var(--obs-ink-muted)]">
                        {winner.hasSpecialist
                          ? `${params.specialist === 'General' ? 'General physician' : params.specialist} on duty`
                          : `No ${params.specialist.toLowerCase()} on duty`}
                      </p>
                    </div>
                    <p className="font-mono-num shrink-0 text-[3.5rem] font-semibold leading-[0.85] tracking-[-0.06em]">
                      {winner.totalScore}
                      <span className="text-base font-normal tracking-normal text-[var(--obs-ink-muted)]">
                        /100
                      </span>
                    </p>
                  </div>
                  {params.requireTrauma && !winner.isLevel1Trauma && (
                    <p className="mt-3 text-sm text-[var(--amber)]">
                      No Level-1 trauma centre left. This is the best remaining hospital.
                    </p>
                  )}
                  <dl className="font-mono-num mt-5 grid grid-cols-3 text-xl font-semibold">
                    {[
                      {
                        label: 'ETA',
                        value:
                          run.status === 'standby'
                            ? `${winner.etaMinutes} min`
                            : formatCountdown(winner.etaMinutes * 60 * (1 - run.progress)),
                      },
                      { label: 'Distance', value: `${winner.distanceKm} km` },
                      { label: 'Beds open', value: `${winner.bedsAvailable}` },
                    ].map((stat) => (
                      <div key={stat.label} className="flex flex-col-reverse">
                        <dt className="font-body text-xs font-normal text-[var(--obs-ink-muted)]">
                          {stat.label}
                        </dt>
                        <dd>{stat.value}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="mt-5">
                    <ScoreBars score={winner} />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-[var(--obs-line)] px-5 py-3 text-sm">
                  <span className="min-w-0">
                    <span className="font-mono-num font-semibold">
                      {route.assignedAmbulance.vehicleNumber}
                    </span>
                    <span className="block text-[13px] text-[var(--obs-ink-muted)]">
                      {route.assignedAmbulance.driverName}
                    </span>
                  </span>
                  <span
                    className={`shrink-0 text-[13px] font-semibold ${
                      run.status === 'standby'
                        ? 'text-[var(--obs-ink-muted)]'
                        : 'text-[var(--pulse)]'
                    }`}
                  >
                    {run.status === 'standby'
                      ? 'Standing by'
                      : run.status === 'enroute'
                        ? 'En route'
                        : 'At patient'}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2 border-t border-[var(--obs-line)] p-5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                  <button
                    type="button"
                    onClick={startDispatch}
                    disabled={run.status === 'enroute'}
                    className="inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-md bg-[var(--pulse)] px-3 text-sm font-bold text-[var(--obs-0)] transition-colors duration-150 hover:bg-[#35dc91] disabled:bg-[var(--obs-3)] disabled:text-[var(--obs-ink-muted)]"
                  >
                    {run.status === 'enroute'
                      ? 'Dispatched'
                      : run.status === 'arrived'
                        ? 'Dispatch again'
                        : 'Accept & Dispatch'}
                    {run.status === 'standby' && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                  </button>
                  <button
                    type="button"
                    onClick={rejectHospital}
                    disabled={!canReject}
                    className="inline-flex h-12 items-center justify-center whitespace-nowrap rounded-md border border-[var(--obs-line-strong)] px-3 text-sm font-bold transition-colors duration-150 hover:bg-[var(--obs-2)] disabled:text-[var(--obs-ink-muted)]"
                  >
                    {canReject ? 'Reject & Re-Route' : 'Last hospital'}
                  </button>
                  {isEmergency && (
                    <a
                      href="tel:108"
                      className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-[#be123c] px-3 text-sm font-bold text-white transition-colors duration-150 hover:bg-[var(--emergency-dark)] sm:col-span-2 lg:col-span-1 xl:col-span-2"
                    >
                      <Phone className="h-4 w-4" aria-hidden="true" />
                      Real emergency? Call 108
                    </a>
                  )}
                </div>

                <div className="flex flex-1 flex-col border-t border-[var(--obs-line)] px-5 py-3">
                  {runnersUp.length > 0 && (
                    <>
                      <h3 className="font-body text-[13px] font-medium tracking-normal text-[var(--obs-ink-muted)]">
                        Next if rejected
                      </h3>
                      <ol className="mt-1">
                        {runnersUp.map((score) => (
                          <li
                            key={score.hospitalId}
                            className="flex items-baseline justify-between gap-3 py-1.5 text-sm"
                          >
                            <span className="truncate">{score.shortName}</span>
                            <span className="font-mono-num shrink-0 text-[13px] text-[var(--obs-ink-muted)]">
                              {score.distanceKm} km
                              <span className="ml-3 font-semibold text-[var(--obs-ink)]">
                                {score.totalScore}
                              </span>
                            </span>
                          </li>
                        ))}
                      </ol>
                    </>
                  )}
                  {rejectedNames.length > 0 && (
                    <p className="flex items-center justify-between gap-3 text-[13px] text-[var(--obs-ink-muted)]">
                      <span className="min-w-0">Rejected: {rejectedNames.join(', ')}</span>
                      <button
                        type="button"
                        onClick={() => void requestRoute({ excludedIds: [] })}
                        className="h-11 shrink-0 font-semibold text-[var(--obs-ink)] underline underline-offset-4"
                      >
                        Reset
                      </button>
                    </p>
                  )}
                  <p className="mt-auto pt-2 text-xs text-[var(--obs-ink-muted)]">
                    Simulation. No real ambulance is sent.
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
