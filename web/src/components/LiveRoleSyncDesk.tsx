'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Ambulance,
  CheckCircle2,
  Hospital as HospitalIcon,
  Monitor,
  RefreshCw,
  Server,
  ShieldAlert,
  Smartphone,
  Tablet,
  XCircle,
} from 'lucide-react';
import { PATIENT_PRESETS } from '@/data/hospitals';
import type { Hospital, HospitalScore, TriageResult } from '@/types/pulses';

interface DispatchApiResponse {
  bestHospital: Hospital;
  winnerScore: HospitalScore;
  allScores: HospitalScore[];
  assignedAmbulance: {
    ambulanceId: string;
    driverName: string;
    vehicleNumber: string;
  };
  meta: {
    serverLatencyMs: number;
    evaluatedHospitals: number;
    excludedCount: number;
    timestamp: string;
  };
}

interface TriageApiResponse {
  triage: TriageResult;
  meta: {
    serverLatencyMs: number;
    requireTrauma: boolean;
  };
}

type RoleTab = 'patient' | 'admin' | 'hospital';

const LIVE_SCENARIOS = [
  { id: 'cardiac', label: 'Cardiac (Marathi)', text: 'मला छाती दुखते', language: 'mr' as const, areaIdx: 0 },
  { id: 'trauma', label: 'Road Accident (EN)', text: 'Severe road accident with heavy bleeding', language: 'en' as const, areaIdx: 2 },
  { id: 'stroke', label: 'Stroke (Telugu)', text: 'స్పృహ తప్పింది, తక్షణ సహాయం కావాలి', language: 'te' as const, areaIdx: 1 },
  { id: 'fever', label: 'Fever (Hindi)', text: 'मुझे तीन दिन से बुखार है', language: 'hi' as const, areaIdx: 3 },
];

export function LiveRoleSyncDesk() {
  const [activeTab, setActiveTab] = useState<RoleTab>('patient');
  const [scenarioId, setScenarioId] = useState(LIVE_SCENARIOS[0].id);
  const [excludedIds, setExcludedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [triageData, setTriageData] = useState<TriageApiResponse | null>(null);
  const [dispatchData, setDispatchData] = useState<DispatchApiResponse | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [eventLog, setEventLog] = useState<string[]>([
    'Connected to Next.js App Router API routes (/api/triage + /api/dispatch)',
  ]);

  const appendLog = useCallback((entry: string) => {
    const time = new Date().toLocaleTimeString('en-IN', { hour12: false });
    setEventLog((prev) => [`[${time}] ${entry}`, ...prev].slice(0, 6));
  }, []);

  const runLiveFlow = useCallback(
    async (nextScenarioId: string, nextExcluded: string[]) => {
      const scenario = LIVE_SCENARIOS.find((s) => s.id === nextScenarioId) ?? LIVE_SCENARIOS[0];
      const area = PATIENT_PRESETS[scenario.areaIdx] ?? PATIENT_PRESETS[0];
      setLoading(true);
      setError(null);
      setAccepted(false);

      try {
        const triageRes = await fetch('/api/triage', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: scenario.text,
            language: scenario.language,
            lat: area.coordinates.lat,
            lng: area.coordinates.lng,
          }),
        });
        if (!triageRes.ok) {
          throw new Error(`Triage API returned HTTP ${triageRes.status}`);
        }
        const triageJson = (await triageRes.json()) as TriageApiResponse;
        setTriageData(triageJson);

        const dispatchRes = await fetch('/api/dispatch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            lat: area.coordinates.lat,
            lng: area.coordinates.lng,
            specialist: triageJson.triage.specialistRequired,
            requireTrauma: triageJson.meta.requireTrauma,
            excludedIds: nextExcluded,
          }),
        });
        if (!dispatchRes.ok) {
          throw new Error(`Dispatch API returned HTTP ${dispatchRes.status}`);
        }
        const dispatchJson = (await dispatchRes.json()) as DispatchApiResponse;
        setDispatchData(dispatchJson);

        appendLog(
          `case:assigned → ${dispatchJson.bestHospital.shortName} (${dispatchJson.winnerScore.totalScore}/100, ${dispatchJson.meta.serverLatencyMs}ms API)`,
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to reach live API routes.';
        setError(msg);
      } finally {
        setLoading(false);
      }
    },
    [appendLog],
  );

  useEffect(() => {
    void runLiveFlow(LIVE_SCENARIOS[0].id, []);
  }, [runLiveFlow]);

  const handleScenarioChange = (id: string) => {
    setScenarioId(id);
    setExcludedIds([]);
    void runLiveFlow(id, []);
  };

  const handleRejectHospital = () => {
    if (!dispatchData) return;
    const rejectedName = dispatchData.bestHospital.shortName;
    const nextExcluded = [...excludedIds, dispatchData.bestHospital.hospitalId];
    setExcludedIds(nextExcluded);
    appendLog(`case:rejected by ${rejectedName} — triggering live API reroute`);
    void runLiveFlow(scenarioId, nextExcluded);
  };

  const handleAcceptDispatch = () => {
    if (!dispatchData) return;
    setAccepted(true);
    appendLog(
      `ambulance:dispatched → ${dispatchData.assignedAmbulance.vehicleNumber} (${dispatchData.assignedAmbulance.driverName})`,
    );
  };

  const activeScenario = LIVE_SCENARIOS.find((s) => s.id === scenarioId) ?? LIVE_SCENARIOS[0];
  const activeArea = PATIENT_PRESETS[activeScenario.areaIdx] ?? PATIENT_PRESETS[0];

  return (
    <section
      id="live-desk"
      aria-labelledby="live-desk-heading"
      className="border-y border-[var(--border)] bg-[var(--surface-muted)] py-16 md:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 font-mono-num text-xs font-semibold text-[var(--brand-teal-text)]">
              <Server className="h-3.5 w-3.5" aria-hidden="true" />
              <span>LIVE NEXT.JS API ROUTES · /api/triage + /api/dispatch</span>
            </p>
            <h2
              id="live-desk-heading"
              className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--ink)] sm:text-4xl"
            >
              Interactive 3-Screen Sync Desk
            </h2>
            <p className="mt-2 max-w-[62ch] text-base leading-relaxed text-[var(--ink-secondary)]">
              Trigger a real emergency scenario below and watch the live server API response sync
              across Patient, Admin Command, and Hospital Tablet views.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {LIVE_SCENARIOS.map((s) => {
              const selected = s.id === scenarioId;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleScenarioChange(s.id)}
                  disabled={loading}
                  className={`inline-flex min-h-[44px] items-center rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                    selected
                      ? 'border-[var(--brand-blue)] bg-[var(--brand-blue)] text-white'
                      : 'border-[var(--border-strong)] bg-white text-[var(--ink-secondary)] hover:border-[var(--brand-blue)] hover:text-[var(--ink)]'
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-8 overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--bg)] px-4 py-3 sm:px-6">
            <div role="tablist" aria-label="Device role view" className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'patient', label: 'Patient Phone', icon: Smartphone },
                  { id: 'admin', label: 'Admin Command', icon: Monitor },
                  { id: 'hospital', label: 'Hospital Tablet', icon: Tablet },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === id}
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3.5 text-sm font-semibold transition-colors ${
                    activeTab === id
                      ? 'bg-[var(--cmd-bg)] text-white'
                      : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              {dispatchData && (
                <span className="font-mono-num rounded-full border border-[var(--border)] bg-white px-3 py-1 text-xs font-semibold text-[var(--brand-teal-text)]">
                  API {dispatchData.meta.serverLatencyMs} ms
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  setExcludedIds([]);
                  void runLiveFlow(scenarioId, []);
                }}
                disabled={loading}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-white px-3 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-muted)]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>Re-run API</span>
              </button>
            </div>
          </div>

          {error && (
            <div className="border-b border-red-200 bg-red-50 px-6 py-3 text-sm font-medium text-[#991b1b]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 divide-y divide-[var(--border)] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
            <div className="p-5 sm:p-6 lg:col-span-8">
              {activeTab === 'patient' && (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono-num text-xs font-semibold text-[var(--ink-muted)] uppercase">
                      Device 1 · Patient Input ({activeArea.label})
                    </span>
                    {triageData && (
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          triageData.triage.isEmergency
                            ? 'bg-[#b91c1c] text-white'
                            : 'bg-[var(--safe-soft)] text-[var(--safe)]'
                        }`}
                      >
                        {triageData.triage.severity}
                      </span>
                    )}
                  </div>
                  <p className="mt-4 font-display text-2xl font-bold text-[var(--ink)]">
                    “{activeScenario.text}”
                  </p>
                  {triageData && (
                    <div className="mt-4 space-y-2 text-sm text-[var(--ink-secondary)]">
                      <p>
                        <strong className="text-[var(--ink)]">Matched Department:</strong>{' '}
                        {triageData.triage.department}
                      </p>
                      <p>
                        <strong className="text-[var(--ink)]">Specialist:</strong>{' '}
                        {triageData.triage.specialistRequired}
                      </p>
                    </div>
                  )}
                  {dispatchData && (
                    <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-[var(--border)] pt-4">
                      <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ink)]">
                        <Ambulance className="h-4 w-4 text-[var(--brand-emerald)]" aria-hidden="true" />
                        <span>
                          {accepted ? 'EN ROUTE from ' : 'Matched '}
                          {dispatchData.bestHospital.shortName}
                        </span>
                      </div>
                      <span className="font-mono-num text-sm font-bold text-[var(--brand-blue)]">
                        ETA {dispatchData.winnerScore.etaMinutes} min · {dispatchData.winnerScore.distanceKm} km
                      </span>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'admin' && dispatchData && (
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-num text-xs font-semibold text-[var(--ink-muted)] uppercase">
                      Device 2 · Admin Command Routing Matrix
                    </span>
                    <span className="font-mono-num text-xs font-medium text-[var(--ink-secondary)]">
                      {dispatchData.meta.evaluatedHospitals} evaluated · {dispatchData.meta.excludedCount} rejected
                    </span>
                  </div>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-[var(--border)] text-xs font-semibold text-[var(--ink-muted)] uppercase">
                        <tr>
                          <th className="py-2 pr-3">Hospital</th>
                          <th className="py-2 pr-3">Score</th>
                          <th className="py-2 pr-3">Dist</th>
                          <th className="py-2 pr-3">Beds</th>
                          <th className="py-2">Load</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border)]">
                        {dispatchData.allScores.map((row, idx) => (
                          <tr key={row.hospitalId} className={idx === 0 ? 'bg-[var(--safe-soft)]/70' : ''}>
                            <td className="py-2.5 pr-3 font-medium text-[var(--ink)]">
                              {row.shortName}
                              {idx === 0 && (
                                <span className="ml-2 rounded bg-[#047857] px-1.5 py-0.5 text-xs font-semibold text-white">
                                  WIN
                                </span>
                              )}
                            </td>
                            <td className="font-mono-num py-2.5 pr-3 font-bold text-[var(--ink)]">
                              {row.totalScore}/100
                            </td>
                            <td className="font-mono-num py-2.5 pr-3 text-[var(--ink-secondary)]">
                              {row.distanceKm} km
                            </td>
                            <td className="font-mono-num py-2.5 pr-3 text-[var(--ink-secondary)]">
                              {row.bedsAvailable}/{row.bedsTotal}
                            </td>
                            <td className="font-mono-num py-2.5 text-[var(--ink-secondary)]">
                              {row.currentLoad}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {activeTab === 'hospital' && dispatchData && (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono-num text-xs font-semibold text-[var(--ink-muted)] uppercase">
                      <HospitalIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      Device 3 · {dispatchData.bestHospital.name}
                    </span>
                    <span className="font-mono-num rounded-full bg-[var(--brand-blue-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--brand-blue)]">
                      Score {dispatchData.winnerScore.totalScore}/100
                    </span>
                  </div>

                  <p className="mt-4 text-base font-semibold text-[var(--ink)]">
                    Incoming {triageData?.triage.severity ?? 'CRITICAL'} Case —{' '}
                    {triageData?.triage.specialistRequired ?? 'Cardiologist'} Requested
                  </p>
                  <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                    Assigned ambulance:{' '}
                    <span className="font-mono-num font-semibold text-[var(--ink)]">
                      {dispatchData.assignedAmbulance.vehicleNumber}
                    </span>{' '}
                    ({dispatchData.assignedAmbulance.driverName})
                  </p>

                  <div className="mt-6 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={handleAcceptDispatch}
                      disabled={accepted || loading}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#047857] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#065f46] disabled:opacity-60"
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>{accepted ? 'Ambulance Dispatched' : 'Accept & Dispatch'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleRejectHospital}
                      disabled={loading || dispatchData.allScores.length <= 1}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#b91c1c]/40 bg-[#fef2f2] px-5 text-sm font-semibold text-[#991b1b] transition-colors hover:bg-[#b91c1c] hover:text-white disabled:opacity-50"
                    >
                      <XCircle className="h-4 w-4" aria-hidden="true" />
                      <span>Reject &amp; Live Re-Route</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="bg-[var(--cmd-bg)] p-5 text-[var(--cmd-ink)] sm:p-6 lg:col-span-4">
              <p className="flex items-center gap-2 font-mono-num text-xs font-semibold tracking-wide text-[#a6bec4] uppercase">
                <Activity className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                Live Event Stream
              </p>
              <ul className="mt-4 space-y-2.5 font-mono-num text-xs leading-relaxed text-[#d4e6ea]">
                {eventLog.map((line, i) => (
                  <li
                    key={`${line}-${i}`}
                    className={`border-l-2 pl-2.5 ${
                      line.includes('rejected')
                        ? 'border-amber-400 text-amber-200'
                        : line.includes('dispatched')
                          ? 'border-emerald-400 text-emerald-200'
                          : 'border-[var(--cmd-border)]'
                    }`}
                  >
                    {line}
                  </li>
                ))}
              </ul>
              <p className="mt-5 flex items-start gap-2 text-xs leading-relaxed text-[var(--cmd-ink-muted)]">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
                <span>Real HTTP calls execute live against Next.js serverless routes on Vercel.</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
