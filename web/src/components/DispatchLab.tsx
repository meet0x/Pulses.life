'use client';

import type { JSX } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type * as LeafletNS from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Ambulance as AmbulanceIcon,
  CheckCircle2,
  Clock,
  Crosshair,
  MapPin,
  Phone,
  RotateCcw,
  ShieldAlert,
  Stethoscope,
} from 'lucide-react';
import { PATIENT_PRESETS, PUNE_HOSPITALS, SPECIALIST_OPTIONS } from '../data/hospitals';
import { routeEmergencyCase } from '../lib/routingEngine';
import type { Coordinates, Hospital, HospitalScore } from '../types/pulses';
import { ScoreBreakdown } from './ScoreBreakdown';

type DispatchStatus = 'STANDBY' | 'EN_ROUTE' | 'ARRIVED';

const TRIP_DURATION_MS = 10000;
const DARK_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

// leaflet.css loads after globals.css here and wins equal-specificity ties, so the dark theme needs !important.
const MAP_THEME_CLASSES = [
  'bg-[#0a171e]!',
  '[font-family:var(--font-body)]!',
  '[&_.leaflet-control-attribution]:bg-[rgba(8,19,26,0.88)]!',
  '[&_.leaflet-control-attribution]:text-[#c2d4d8]!',
  '[&_.leaflet-popup-content-wrapper]:bg-[#0e1e27]!',
  '[&_.leaflet-popup-content-wrapper]:text-[#eef6f5]!',
  '[&_.leaflet-popup-content-wrapper]:shadow-[0_14px_34px_rgba(0,0,0,0.45)]!',
  '[&_.leaflet-popup-tip]:bg-[#0e1e27]!',
].join(' ');

function formatCountdown(seconds: number): string {
  const clamped = Math.max(0, Math.round(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function createPatientIconElement(): HTMLElement {
  const wrapper = document.createElement('div');
  wrapper.style.position = 'relative';
  wrapper.style.width = '32px';
  wrapper.style.height = '32px';
  wrapper.style.display = 'flex';
  wrapper.style.alignItems = 'center';
  wrapper.style.justifyContent = 'center';

  const ring = document.createElement('div');
  ring.className = 'animate-pulse-ring';
  ring.style.position = 'absolute';
  ring.style.inset = '0';
  ring.style.borderRadius = '9999px';
  ring.style.border = '2px solid rgba(239, 68, 68, 0.85)';
  ring.style.backgroundColor = 'rgba(220, 38, 38, 0.25)';

  const core = document.createElement('div');
  core.style.position = 'relative';
  core.style.width = '14px';
  core.style.height = '14px';
  core.style.borderRadius = '9999px';
  core.style.backgroundColor = '#dc2626';
  core.style.border = '2.5px solid #ffffff';
  core.style.boxShadow = '0 2px 6px rgba(0, 0, 0, 0.5)';

  wrapper.appendChild(ring);
  wrapper.appendChild(core);
  return wrapper;
}

function createHospitalIconElement(
  shortName: string,
  state: 'winner' | 'selected' | 'eligible' | 'excluded',
): HTMLElement {
  const wrapper = document.createElement('div');
  wrapper.style.display = 'flex';
  wrapper.style.flexDirection = 'column';
  wrapper.style.alignItems = 'center';
  wrapper.style.gap = '3px';

  const dot = document.createElement('div');
  dot.style.display = 'flex';
  dot.style.alignItems = 'center';
  dot.style.justifyContent = 'center';
  dot.style.borderRadius = '9999px';
  dot.style.fontFamily = 'var(--font-mono)';
  dot.style.fontWeight = '700';
  dot.style.fontSize = '12px';
  dot.textContent = state === 'excluded' ? '×' : 'H';

  if (state === 'winner') {
    dot.style.width = '28px';
    dot.style.height = '28px';
    dot.style.backgroundColor = '#059669';
    dot.style.color = '#ffffff';
    dot.style.border = '2.5px solid #a7f3d0';
    dot.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.55)';
  } else if (state === 'selected') {
    dot.style.width = '24px';
    dot.style.height = '24px';
    dot.style.backgroundColor = '#0b63ce';
    dot.style.color = '#ffffff';
    dot.style.border = '2px solid #bae6fd';
    dot.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.5)';
  } else if (state === 'eligible') {
    dot.style.width = '22px';
    dot.style.height = '22px';
    dot.style.backgroundColor = '#0f766e';
    dot.style.color = '#e6f7f5';
    dot.style.border = '2px solid rgba(94, 234, 212, 0.7)';
    dot.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.45)';
  } else {
    dot.style.width = '20px';
    dot.style.height = '20px';
    dot.style.backgroundColor = '#334155';
    dot.style.color = '#94a3b8';
    dot.style.border = '1.5px dashed #64748b';
    dot.style.opacity = '0.72';
  }

  const label = document.createElement('span');
  label.textContent = shortName;
  label.style.whiteSpace = 'nowrap';
  label.style.padding = '1px 6px';
  label.style.borderRadius = '6px';
  label.style.fontSize = '12px';
  label.style.fontWeight = state === 'winner' ? '700' : '600';
  label.style.fontFamily = 'var(--font-body)';
  label.style.lineHeight = '1.3';
  label.style.backgroundColor =
    state === 'winner'
      ? 'rgba(6, 78, 59, 0.94)'
      : state === 'excluded'
        ? 'rgba(15, 23, 42, 0.78)'
        : 'rgba(8, 19, 26, 0.88)';
  label.style.color =
    state === 'winner' ? '#d1fae5' : state === 'excluded' ? '#94a3b8' : '#e2f1ef';
  label.style.border =
    state === 'winner'
      ? '1px solid rgba(52, 211, 153, 0.55)'
      : '1px solid rgba(255, 255, 255, 0.14)';

  wrapper.appendChild(dot);
  wrapper.appendChild(label);
  return wrapper;
}

function createAmbulanceIconElement(): HTMLElement {
  const badge = document.createElement('div');
  badge.style.display = 'flex';
  badge.style.alignItems = 'center';
  badge.style.justifyContent = 'center';
  badge.style.width = '30px';
  badge.style.height = '20px';
  badge.style.borderRadius = '6px';
  badge.style.backgroundColor = '#f59e0b';
  badge.style.color = '#08131a';
  badge.style.border = '2px solid #fef3c7';
  badge.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.55)';
  badge.style.fontFamily = 'var(--font-mono)';
  badge.style.fontSize = '12px';
  badge.style.fontWeight = '800';
  badge.style.letterSpacing = '0.02em';
  badge.textContent = '108';
  return badge;
}

function createHospitalPopupContent(
  hospital: Hospital,
  score: HospitalScore | undefined,
  isWinner: boolean,
  isExcluded: boolean,
): HTMLElement {
  const container = document.createElement('div');
  container.style.minWidth = '195px';
  container.style.fontFamily = 'var(--font-body)';

  const titleRow = document.createElement('div');
  titleRow.style.fontWeight = '700';
  titleRow.style.fontSize = '13px';
  titleRow.style.color = '#eef6f5';
  titleRow.style.marginBottom = '2px';
  titleRow.textContent = hospital.name;
  container.appendChild(titleRow);

  const sub = document.createElement('div');
  sub.style.fontSize = '12px';
  sub.style.color = '#9eb7bd';
  sub.style.marginBottom = '8px';
  sub.textContent = hospital.facilityType;
  container.appendChild(sub);

  if (isWinner) {
    const tag = document.createElement('div');
    tag.style.display = 'inline-block';
    tag.style.marginBottom = '8px';
    tag.style.padding = '2px 8px';
    tag.style.borderRadius = '9999px';
    tag.style.backgroundColor = 'rgba(16, 185, 129, 0.2)';
    tag.style.color = '#6ee7b7';
    tag.style.fontSize = '12px';
    tag.style.fontWeight = '700';
    tag.style.letterSpacing = '0.04em';
    tag.textContent = 'OPTIMAL MATCH';
    container.appendChild(tag);
  } else if (isExcluded) {
    const tag = document.createElement('div');
    tag.style.display = 'inline-block';
    tag.style.marginBottom = '8px';
    tag.style.padding = '2px 8px';
    tag.style.borderRadius = '9999px';
    tag.style.backgroundColor = 'rgba(239, 68, 68, 0.18)';
    tag.style.color = '#fca5a5';
    tag.style.fontSize = '12px';
    tag.style.fontWeight = '700';
    tag.textContent = 'EXCLUDED · DIVERTED';
    container.appendChild(tag);
  }

  const stats = document.createElement('div');
  stats.style.display = 'grid';
  stats.style.gridTemplateColumns = '1fr 1fr';
  stats.style.gap = '4px 10px';
  stats.style.fontSize = '12px';
  stats.style.color = '#cbd5e1';

  const addStat = (label: string, value: string) => {
    const row = document.createElement('div');
    const lbl = document.createElement('span');
    lbl.style.color = '#9eb7bd';
    lbl.textContent = `${label}: `;
    const val = document.createElement('strong');
    val.style.color = '#eef6f5';
    val.style.fontFamily = 'var(--font-mono)';
    val.textContent = value;
    row.appendChild(lbl);
    row.appendChild(val);
    stats.appendChild(row);
  };

  if (score) {
    addStat('Score', `${score.totalScore}/100`);
    addStat('ETA', `${score.etaMinutes}m`);
    addStat('Dist', `${score.distanceKm} km`);
  }
  addStat('Beds', `${hospital.bedsAvailable}/${hospital.bedsTotal}`);
  addStat('Load', `${hospital.currentLoad}%`);
  addStat('Fleet', `${hospital.ambulances.length} units`);
  container.appendChild(stats);

  const specs = document.createElement('div');
  specs.style.marginTop = '8px';
  specs.style.paddingTop = '6px';
  specs.style.borderTop = '1px solid rgba(255,255,255,0.1)';
  specs.style.fontSize = '12px';
  specs.style.color = '#9eb7bd';
  specs.textContent = `On duty: ${hospital.specialistsOnDuty.join(', ')}`;
  container.appendChild(specs);

  return container;
}

export function DispatchLab({
  incomingSpecialist,
  incomingTrauma,
  onConsumeIncoming,
}: {
  incomingSpecialist: string | null;
  incomingTrauma: boolean;
  onConsumeIncoming: () => void;
}): JSX.Element {
  const [activePresetId, setActivePresetId] = useState<string>(PATIENT_PRESETS[0].id);
  const [patientLocation, setPatientLocation] = useState<Coordinates>(
    PATIENT_PRESETS[0].coordinates,
  );
  const [specialist, setSpecialist] = useState<string>('Cardiologist');
  const [requireTrauma, setRequireTrauma] = useState<boolean>(false);
  const [excludedIds, setExcludedIds] = useState<string[]>([]);
  const [selectedHospitalId, setSelectedHospitalId] = useState<string | null>(null);

  const [dispatchStatus, setDispatchStatus] = useState<DispatchStatus>('STANDBY');
  const [dispatchProgress, setDispatchProgress] = useState<number>(0);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const leafletRef = useRef<typeof LeafletNS | null>(null);
  const mapRef = useRef<LeafletNS.Map | null>(null);
  const patientMarkerRef = useRef<LeafletNS.Marker | null>(null);
  const hospitalMarkersRef = useRef<Map<string, LeafletNS.Marker>>(new Map());
  const routeLineRef = useRef<LeafletNS.Polyline | null>(null);
  const routeGlowRef = useRef<LeafletNS.Polyline | null>(null);
  const ambulanceMarkerRef = useRef<LeafletNS.Marker | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const rafRef = useRef<number | null>(null);
  const invalidateTimerRef = useRef<number | null>(null);
  const lastUiTickRef = useRef<number>(0);

  const routing = useMemo(
    () =>
      routeEmergencyCase(
        PUNE_HOSPITALS,
        patientLocation,
        specialist,
        excludedIds,
        requireTrauma,
      ),
    [patientLocation, specialist, excludedIds, requireTrauma],
  );

  const assignedAmbulance = useMemo(() => {
    const { ambulances } = routing.bestHospital;
    return ambulances.find((amb) => amb.status === 'AVAILABLE') ?? ambulances[0];
  }, [routing.bestHospital]);

  const stopDispatchAnimation = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (ambulanceMarkerRef.current && mapRef.current) {
      mapRef.current.removeLayer(ambulanceMarkerRef.current);
      ambulanceMarkerRef.current = null;
    }
  }, []);

  const resetDispatch = useCallback(() => {
    stopDispatchAnimation();
    setDispatchStatus('STANDBY');
    setDispatchProgress(0);
  }, [stopDispatchAnimation]);

  useEffect(() => {
    if (incomingSpecialist !== null) {
      const matched = SPECIALIST_OPTIONS.find(
        (opt) => opt.toLowerCase() === incomingSpecialist.toLowerCase(),
      );
      setSpecialist(matched ?? 'General');
      setRequireTrauma(incomingTrauma);
      setExcludedIds([]);
      setSelectedHospitalId(null);
      resetDispatch();
      onConsumeIncoming();
    }
  }, [incomingSpecialist, incomingTrauma, onConsumeIncoming, resetDispatch]);

  const startDispatch = useCallback(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!map || !L) return;

    stopDispatchAnimation();

    const origin = routing.bestHospital.coordinates;
    const destination = patientLocation;

    const icon = L.divIcon({
      html: createAmbulanceIconElement(),
      className: '',
      iconSize: [30, 20],
      iconAnchor: [15, 10],
    });

    const marker = L.marker([origin.lat, origin.lng], {
      icon,
      zIndexOffset: 900,
    }).addTo(map);
    ambulanceMarkerRef.current = marker;

    setDispatchStatus('EN_ROUTE');
    setDispatchProgress(0);
    lastUiTickRef.current = 0;

    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const ratio = Math.min(1, elapsed / TRIP_DURATION_MS);
      const lat = origin.lat + (destination.lat - origin.lat) * ratio;
      const lng = origin.lng + (destination.lng - origin.lng) * ratio;

      marker.setLatLng([lat, lng]);

      if (now - lastUiTickRef.current >= 75 || ratio >= 1) {
        lastUiTickRef.current = now;
        setDispatchProgress(ratio);
      }

      if (ratio < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        rafRef.current = null;
        setDispatchStatus('ARRIVED');
      }
    };

    rafRef.current = requestAnimationFrame(step);
  }, [patientLocation, routing.bestHospital.coordinates, stopDispatchAnimation]);

  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || mapRef.current) return;

    let cancelled = false;
    let rafId = 0;

    void import('leaflet').then((mod) => {
      if (cancelled || !mapContainerRef.current || mapRef.current) return;
      const L = mod.default ?? mod;
      leafletRef.current = L;

      const map = L.map(mapContainerRef.current, {
        center: [18.508, 73.858],
        zoom: 12,
        scrollWheelZoom: false,
        zoomControl: true,
      });

      L.tileLayer(DARK_TILE_URL, {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);

      const bounds = L.latLngBounds(
        PUNE_HOSPITALS.map((h) => [h.coordinates.lat, h.coordinates.lng] as [number, number]),
      );
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13 });

      map.on('click', (event: LeafletNS.LeafletMouseEvent) => {
        const { lat, lng } = event.latlng;
        setActivePresetId('custom');
        setPatientLocation({
          lat: Math.round(lat * 10000) / 10000,
          lng: Math.round(lng * 10000) / 10000,
        });
        stopDispatchAnimation();
        setDispatchStatus('STANDBY');
        setDispatchProgress(0);
      });

      mapRef.current = map;
      setMapReady(true);

      rafId = requestAnimationFrame(() => {
        map.invalidateSize();
      });
      invalidateTimerRef.current = window.setTimeout(() => {
        map.invalidateSize();
      }, 280);
    });

    const markersMap = hospitalMarkersRef.current;

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (invalidateTimerRef.current !== null) {
        window.clearTimeout(invalidateTimerRef.current);
        invalidateTimerRef.current = null;
      }
      stopDispatchAnimation();
      markersMap.clear();
      patientMarkerRef.current = null;
      routeLineRef.current = null;
      routeGlowRef.current = null;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      leafletRef.current = null;
      setMapReady(false);
    };
  }, [stopDispatchAnimation]);

  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!map || !L || !mapReady) return;

    const icon = L.divIcon({
      html: createPatientIconElement(),
      className: '',
      iconSize: [32, 32],
      iconAnchor: [16, 16],
    });

    if (!patientMarkerRef.current) {
      const marker = L.marker([patientLocation.lat, patientLocation.lng], {
        icon,
        zIndexOffset: 700,
      }).addTo(map);
      const popupEl = document.createElement('div');
      popupEl.style.fontSize = '12px';
      popupEl.style.fontWeight = '600';
      popupEl.style.color = '#eef6f5';
      popupEl.textContent = 'Patient Emergency Location';
      const coordEl = document.createElement('div');
      coordEl.style.fontSize = '12px';
      coordEl.style.fontFamily = 'var(--font-mono)';
      coordEl.style.color = '#9eb7bd';
      coordEl.style.marginTop = '2px';
      coordEl.textContent = `${patientLocation.lat.toFixed(4)}, ${patientLocation.lng.toFixed(4)}`;
      popupEl.appendChild(coordEl);
      marker.bindPopup(popupEl);
      patientMarkerRef.current = marker;
    } else {
      patientMarkerRef.current.setLatLng([patientLocation.lat, patientLocation.lng]);
      const popupEl = document.createElement('div');
      popupEl.style.fontSize = '12px';
      popupEl.style.fontWeight = '600';
      popupEl.style.color = '#eef6f5';
      popupEl.textContent = 'Patient Emergency Location';
      const coordEl = document.createElement('div');
      coordEl.style.fontSize = '12px';
      coordEl.style.fontFamily = 'var(--font-mono)';
      coordEl.style.color = '#9eb7bd';
      coordEl.style.marginTop = '2px';
      coordEl.textContent = `${patientLocation.lat.toFixed(4)}, ${patientLocation.lng.toFixed(4)}`;
      popupEl.appendChild(coordEl);
      patientMarkerRef.current.setPopupContent(popupEl);
    }
  }, [mapReady, patientLocation]);

  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    if (!map || !L || !mapReady) return;

    const scoreMap = new Map(routing.allScores.map((s) => [s.hospitalId, s]));
    const winnerId = routing.bestHospital.hospitalId;

    PUNE_HOSPITALS.forEach((hospital) => {
      const isWinner = hospital.hospitalId === winnerId;
      const isExcluded = excludedIds.includes(hospital.hospitalId);
      const isSelected = hospital.hospitalId === selectedHospitalId && !isWinner;
      const score = scoreMap.get(hospital.hospitalId);
      const markerState = isWinner
        ? 'winner'
        : isExcluded
          ? 'excluded'
          : isSelected
            ? 'selected'
            : 'eligible';

      const anchorY =
        markerState === 'winner'
          ? 14
          : markerState === 'selected'
            ? 12
            : markerState === 'eligible'
              ? 11
              : 10;

      const icon = L.divIcon({
        html: createHospitalIconElement(hospital.shortName, markerState),
        className: '',
        iconSize: [110, 46],
        iconAnchor: [55, anchorY],
        popupAnchor: [0, -anchorY],
      });

      const popupContent = createHospitalPopupContent(hospital, score, isWinner, isExcluded);
      const existing = hospitalMarkersRef.current.get(hospital.hospitalId);

      if (existing) {
        existing.setIcon(icon);
        existing.setZIndexOffset(isWinner ? 500 : isSelected ? 400 : isExcluded ? 100 : 250);
        existing.setPopupContent(popupContent);
      } else {
        const marker = L.marker([hospital.coordinates.lat, hospital.coordinates.lng], {
          icon,
          zIndexOffset: isWinner ? 500 : isSelected ? 400 : isExcluded ? 100 : 250,
        })
          .addTo(map)
          .bindPopup(popupContent);

        marker.on('click', () => {
          setSelectedHospitalId(hospital.hospitalId);
        });
        hospitalMarkersRef.current.set(hospital.hospitalId, marker);
      }
    });

    const routeCoords: [number, number][] = [
      [routing.bestHospital.coordinates.lat, routing.bestHospital.coordinates.lng],
      [patientLocation.lat, patientLocation.lng],
    ];

    if (!routeGlowRef.current) {
      routeGlowRef.current = L.polyline(routeCoords, {
        color: '#10b981',
        weight: 8,
        opacity: 0.18,
        lineCap: 'round',
      }).addTo(map);
    } else {
      routeGlowRef.current.setLatLngs(routeCoords);
    }

    if (!routeLineRef.current) {
      routeLineRef.current = L.polyline(routeCoords, {
        color: '#34d399',
        weight: 3,
        opacity: 0.95,
        dashArray: '8 8',
        lineCap: 'round',
      }).addTo(map);
    } else {
      routeLineRef.current.setLatLngs(routeCoords);
    }
  }, [excludedIds, mapReady, patientLocation, routing, selectedHospitalId]);

  const handleSelectPreset = (presetId: string, coords: Coordinates) => {
    setActivePresetId(presetId);
    setPatientLocation(coords);
    resetDispatch();
  };

  const handleSpecialistChange = (value: string) => {
    setSpecialist(value);
    resetDispatch();
  };

  const handleTraumaToggle = () => {
    setRequireTrauma((prev) => !prev);
    resetDispatch();
  };

  const handleSelectHospital = (id: string) => {
    setSelectedHospitalId(id);
    const marker = hospitalMarkersRef.current.get(id);
    const map = mapRef.current;
    if (marker && map) {
      marker.openPopup();
    }
  };

  const handleRejectHospital = (id: string) => {
    setExcludedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    if (id === routing.bestHospital.hospitalId) {
      resetDispatch();
    }
  };

  const handleRestoreAll = () => {
    setExcludedIds([]);
    resetDispatch();
  };

  const allTraumaExcluded =
    requireTrauma &&
    PUNE_HOSPITALS.filter((h) => h.isLevel1Trauma && !excludedIds.includes(h.hospitalId))
      .length === 0;

  const remainingKm = Math.max(
    0,
    Math.round(routing.winnerScore.distanceKm * (1 - dispatchProgress) * 10) / 10,
  );
  const remainingSeconds = routing.winnerScore.etaMinutes * 60 * (1 - dispatchProgress);
  const progressPct = Math.round(dispatchProgress * 100);

  return (
    <section
      id="dispatch-lab"
      className="cmd-grid-bg relative w-full overflow-x-clip border-y border-white/10 bg-[var(--cmd-bg)] py-14 text-[var(--cmd-ink)] sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-8 flex flex-col gap-4 lg:mb-10 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-teal-300">
                <Crosshair className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Golden-Hour Dispatch Engine · Simulation
              </span>
              <span className="inline-flex items-center rounded-full border border-amber-400/35 bg-amber-500/10 px-2.5 py-0.5 text-xs font-semibold tracking-wide text-amber-200">
                DEMO DATA · Interactive Pune Simulation
              </span>
            </div>

            <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-[42px] lg:leading-[1.08]">
              Not Just the Nearest Hospital.{' '}
              <span className="text-emerald-300">The Optimal One.</span>
            </h2>

            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--cmd-ink-muted)] sm:text-base">
              Test the live 100-point scoring algorithm ported directly from{' '}
              <code className="font-mono-num rounded bg-white/10 px-1.5 py-0.5 text-xs text-teal-200">
                nextmodule/backend/routingEngine.js
              </code>{' '}
              across real Pune hospitals from{' '}
              <code className="font-mono-num rounded bg-white/10 px-1.5 py-0.5 text-xs text-teal-200">
                nextmodule/shared/hospitalData.json
              </code>
              .
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2 rounded-xl border border-[var(--cmd-border)] bg-[var(--cmd-surface)] px-3.5 py-2.5 text-xs text-[var(--cmd-ink-muted)]">
            <span
              className="h-2 w-2 shrink-0 rounded-full bg-emerald-400"
              aria-hidden="true"
            />
            <span className="font-mono-num">
              {PUNE_HOSPITALS.length} Pune hospitals ·{' '}
              {PUNE_HOSPITALS.reduce((acc, h) => acc + h.ambulances.length, 0)} fleet units
            </span>
          </div>
        </div>

        <div className="mb-5 rounded-2xl border border-[var(--cmd-border)] bg-[var(--cmd-surface)] p-4 shadow-md">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-end">
            <div className="min-w-0 lg:col-span-6">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--cmd-ink)]">
                  <MapPin className="h-3.5 w-3.5 text-red-400" aria-hidden="true" />
                  Patient Location
                </span>
                <span className="text-xs text-[var(--cmd-ink-muted)]">
                  or click anywhere on map to move patient pin
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {PATIENT_PRESETS.map((preset) => {
                  const active = activePresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectPreset(preset.id, preset.coordinates)}
                      className={`inline-flex min-h-[44px] items-center rounded-xl border px-3 text-xs font-semibold transition-colors sm:min-h-[38px] ${
                        active
                          ? 'border-emerald-400/70 bg-emerald-500/15 text-emerald-200'
                          : 'border-[var(--cmd-border)] bg-[var(--cmd-elevated)] text-[var(--cmd-ink)] hover:border-white/30'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
                {activePresetId === 'custom' && (
                  <span className="font-mono-num inline-flex min-h-[44px] items-center rounded-xl border border-red-400/45 bg-red-500/15 px-3 text-xs font-semibold text-red-200 sm:min-h-[38px]">
                    Pin: {patientLocation.lat.toFixed(3)}, {patientLocation.lng.toFixed(3)}
                  </span>
                )}
              </div>
            </div>

            <div className="min-w-0 lg:col-span-3">
              <label
                htmlFor="dispatch-specialist"
                className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[var(--cmd-ink)]"
              >
                <Stethoscope className="h-3.5 w-3.5 text-teal-400" aria-hidden="true" />
                Specialist Required
              </label>
              <select
                id="dispatch-specialist"
                value={specialist}
                onChange={(e) => handleSpecialistChange(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[var(--cmd-border)] bg-[var(--cmd-elevated)] px-3 text-sm font-medium text-[var(--cmd-ink)] focus:border-teal-400 focus:outline-none sm:min-h-[38px]"
              >
                {SPECIALIST_OPTIONS.map((opt) => (
                  <option key={opt} value={opt} className="bg-[#0e1e27] text-white">
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-0 lg:col-span-3">
              <span className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[var(--cmd-ink)]">
                <ShieldAlert className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                Trauma Filter
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={requireTrauma}
                onClick={handleTraumaToggle}
                className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border px-3 text-xs font-semibold transition-colors sm:min-h-[38px] ${
                  requireTrauma
                    ? 'border-red-400/60 bg-red-500/15 text-red-200'
                    : 'border-[var(--cmd-border)] bg-[var(--cmd-elevated)] text-[var(--cmd-ink)] hover:border-white/30'
                }`}
              >
                <span>Level-1 Trauma Only</span>
                <span
                  aria-hidden="true"
                  className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors ${
                    requireTrauma ? 'bg-red-500' : 'bg-white/20'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-transform ${
                      requireTrauma ? 'translate-x-4' : 'translate-x-0.5'
                    }`}
                  />
                </span>
              </button>
            </div>
          </div>

          {allTraumaExcluded && (
            <p className="mt-3 rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
              All Level-1 Trauma centers are currently excluded — showing fallback hospitals from
              the active Pune network.
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
          <div className="min-w-0 space-y-3 lg:col-span-7">
            <div className="overflow-hidden rounded-2xl border border-[var(--cmd-border)] bg-[#0a171e] shadow-xl">
              <div
                ref={mapContainerRef}
                className={`pulses-leaflet-map isolate h-[380px] w-full md:h-[500px] ${MAP_THEME_CLASSES}`}
                aria-label="Interactive Pune emergency dispatch map"
              />

              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-[var(--cmd-border)] bg-[var(--cmd-surface)] px-4 py-2.5 text-xs text-[var(--cmd-ink-muted)]">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 ring-1 ring-emerald-200" />
                    Optimal
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-teal-600 ring-1 ring-teal-200/70" />
                    Eligible
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-600 ring-1 ring-slate-400" />
                    Excluded
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-red-600 ring-1 ring-white" />
                    Patient
                  </span>
                </div>
                <span className="font-mono-num text-xs text-[var(--cmd-ink-muted)]">
                  Click map to relocate pin
                </span>
              </div>
            </div>

            <div
              className="rounded-2xl border border-[var(--cmd-border)] bg-[var(--cmd-surface)] p-4 shadow-lg"
              aria-live="polite"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold uppercase tracking-wider ${
                      dispatchStatus === 'EN_ROUTE'
                        ? 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/40'
                        : dispatchStatus === 'ARRIVED'
                          ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/40'
                          : 'bg-white/10 text-[var(--cmd-ink-muted)] ring-1 ring-white/15'
                    }`}
                  >
                    {dispatchStatus === 'EN_ROUTE' ? (
                      <AmbulanceIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : dispatchStatus === 'ARRIVED' ? (
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {dispatchStatus === 'EN_ROUTE'
                      ? 'EN_ROUTE'
                      : dispatchStatus === 'ARRIVED'
                        ? 'ARRIVED'
                        : 'STANDBY'}
                  </span>

                  <span className="font-mono-num text-xs font-semibold text-[var(--cmd-ink)]">
                    {assignedAmbulance.vehicleNumber}
                  </span>
                  <span className="text-xs text-[var(--cmd-ink-muted)]">
                    {assignedAmbulance.driverName}
                  </span>
                </div>

                <div className="font-mono-num flex flex-wrap items-center gap-3 text-xs">
                  <span className="text-[var(--cmd-ink-muted)]">
                    Progress: <strong className="text-white">{progressPct}%</strong>
                  </span>
                  <span className="text-[var(--cmd-ink-muted)]">
                    Remaining:{' '}
                    <strong className="text-teal-200">{remainingKm.toFixed(1)} km</strong>
                  </span>
                  <span className="text-[var(--cmd-ink-muted)]">
                    ETA:{' '}
                    <strong className="text-emerald-300">
                      {dispatchStatus === 'ARRIVED' ? '00:00' : formatCountdown(remainingSeconds)}
                    </strong>
                  </span>
                </div>
              </div>

              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
                <div
                  className={`h-full rounded-full transition-all duration-150 ${
                    dispatchStatus === 'ARRIVED'
                      ? 'bg-emerald-400'
                      : dispatchStatus === 'EN_ROUTE'
                        ? 'bg-amber-400'
                        : 'bg-slate-600'
                  }`}
                  style={{ width: `${dispatchProgress * 100}%` }}
                />
              </div>
            </div>
          </div>

          <div className="min-w-0 space-y-4 lg:col-span-5">
            <div className="rounded-2xl border border-emerald-400/45 bg-[var(--cmd-surface)] p-4 shadow-lg sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-bold uppercase tracking-[0.12em] text-emerald-300">
                    Optimal Dispatch Match
                  </div>
                  <h3 className="mt-1 font-display text-lg font-bold leading-snug text-white">
                    {routing.bestHospital.name}
                  </h3>
                  <p className="mt-0.5 text-xs text-[var(--cmd-ink-muted)]">
                    {routing.bestHospital.facilityType}
                  </p>
                </div>

                <div className="shrink-0 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3 py-2 text-center">
                  <div className="font-mono-num text-2xl font-bold leading-none text-emerald-300">
                    {routing.winnerScore.totalScore}
                  </div>
                  <div className="font-mono-num mt-0.5 text-xs text-emerald-200/80">/100</div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-white/[0.08] bg-[var(--cmd-elevated)]/70 p-3 text-center">
                <div>
                  <div className="text-xs uppercase tracking-wider text-[var(--cmd-ink-muted)]">
                    Est. ETA
                  </div>
                  <div className="font-mono-num mt-0.5 text-base font-bold text-white">
                    {routing.winnerScore.etaMinutes} min
                  </div>
                </div>
                <div className="border-x border-white/[0.08]">
                  <div className="text-xs uppercase tracking-wider text-[var(--cmd-ink-muted)]">
                    Distance
                  </div>
                  <div className="font-mono-num mt-0.5 text-base font-bold text-white">
                    {routing.winnerScore.distanceKm} km
                  </div>
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wider text-[var(--cmd-ink-muted)]">
                    Beds Open
                  </div>
                  <div className="font-mono-num mt-0.5 text-base font-bold text-emerald-300">
                    {routing.winnerScore.bedsAvailable}/{routing.winnerScore.bedsTotal}
                  </div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--cmd-ink-muted)]">
                <span>Assigned unit</span>
                <span className="font-mono-num text-right font-semibold text-[var(--cmd-ink)]">
                  {assignedAmbulance.vehicleNumber} · {assignedAmbulance.driverName}
                </span>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {dispatchStatus === 'STANDBY' && (
                  <button
                    type="button"
                    onClick={startDispatch}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 text-sm font-bold text-[#042117] transition-colors hover:bg-emerald-400"
                  >
                    <AmbulanceIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Dispatch Ambulance</span>
                  </button>
                )}

                {dispatchStatus === 'EN_ROUTE' && (
                  <button
                    type="button"
                    onClick={resetDispatch}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 text-sm font-bold text-amber-200 transition-colors hover:bg-amber-500/25"
                  >
                    <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Cancel / Reset</span>
                  </button>
                )}

                {dispatchStatus === 'ARRIVED' && (
                  <button
                    type="button"
                    onClick={startDispatch}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 text-sm font-bold text-[#042117] transition-colors hover:bg-emerald-400"
                  >
                    <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Re-dispatch</span>
                  </button>
                )}

                <a
                  href="tel:108"
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-red-400/45 bg-red-600/20 px-4 text-sm font-semibold text-red-100 transition-colors hover:bg-red-600/35"
                >
                  <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>108</span>
                </a>
              </div>
            </div>

            <ScoreBreakdown
              scores={routing.allScores}
              winnerHospitalId={routing.bestHospital.hospitalId}
              excludedIds={excludedIds}
              onSelectHospital={handleSelectHospital}
              onRejectHospital={handleRejectHospital}
              onRestoreAll={handleRestoreAll}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
