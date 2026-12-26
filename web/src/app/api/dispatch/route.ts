import { NextRequest, NextResponse } from 'next/server';
import { PUNE_HOSPITALS, SPECIALIST_OPTIONS } from '@/data/hospitals';
import { routeEmergencyCase } from '@/lib/routingEngine';

const VALID_SPECIALISTS = new Set<string>(SPECIALIST_OPTIONS);

export async function POST(request: NextRequest) {
  const startedAt = performance.now();

  let body: {
    lat?: unknown;
    lng?: unknown;
    specialist?: unknown;
    requireTrauma?: unknown;
    excludedIds?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const lat = typeof body.lat === 'number' && Number.isFinite(body.lat) ? body.lat : NaN;
  const lng = typeof body.lng === 'number' && Number.isFinite(body.lng) ? body.lng : NaN;

  if (Number.isNaN(lat) || Number.isNaN(lng) || lat < 17.5 || lat > 19.5 || lng < 72.5 || lng > 75.0) {
    return NextResponse.json(
      { error: 'Coordinates must be valid numeric lat/lng values within the Pune service corridor.' },
      { status: 400 },
    );
  }

  const specialist =
    typeof body.specialist === 'string' && VALID_SPECIALISTS.has(body.specialist)
      ? body.specialist
      : 'General';

  const requireTrauma = Boolean(body.requireTrauma);
  const excludedIds = Array.isArray(body.excludedIds)
    ? body.excludedIds.filter((id): id is string => typeof id === 'string')
    : [];

  const routing = routeEmergencyCase(
    PUNE_HOSPITALS,
    { lat, lng },
    specialist,
    excludedIds,
    requireTrauma,
  );

  const unit =
    routing.bestHospital.ambulances.find((a) => a.status === 'AVAILABLE') ??
    routing.bestHospital.ambulances[0];

  const serverLatencyMs = Math.max(1, Math.round(performance.now() - startedAt));

  return NextResponse.json({
    ...routing,
    assignedAmbulance: unit,
    meta: {
      serverLatencyMs,
      evaluatedHospitals: routing.allScores.length,
      excludedCount: excludedIds.length,
      timestamp: new Date().toISOString(),
    },
  });
}
