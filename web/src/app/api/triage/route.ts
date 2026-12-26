import { NextRequest, NextResponse } from 'next/server';
import { PUNE_HOSPITALS, PATIENT_PRESETS } from '@/data/hospitals';
import { routeEmergencyCase } from '@/lib/routingEngine';
import { analyzeSymptomInput } from '@/lib/severityParser';
import type { LanguageCode } from '@/types/pulses';

const VALID_LANGS = new Set<LanguageCode>(['en', 'hi', 'mr', 'ta', 'bn', 'te']);

export async function POST(request: NextRequest) {
  const startedAt = performance.now();

  let body: { text?: unknown; language?: unknown; lat?: unknown; lng?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const rawText = typeof body.text === 'string' ? body.text.trim() : '';
  if (!rawText) {
    return NextResponse.json({ error: 'Symptom text is required.' }, { status: 400 });
  }
  if (rawText.length > 600) {
    return NextResponse.json(
      { error: 'Symptom description must be 600 characters or fewer.' },
      { status: 400 },
    );
  }

  const langCandidate = typeof body.language === 'string' ? body.language : 'en';
  const language: LanguageCode = VALID_LANGS.has(langCandidate as LanguageCode)
    ? (langCandidate as LanguageCode)
    : 'en';

  const result = analyzeSymptomInput(rawText, language);

  const lat =
    typeof body.lat === 'number' && Number.isFinite(body.lat)
      ? body.lat
      : PATIENT_PRESETS[0].coordinates.lat;
  const lng =
    typeof body.lng === 'number' && Number.isFinite(body.lng)
      ? body.lng
      : PATIENT_PRESETS[0].coordinates.lng;

  const isTrauma =
    result.matchedKeyword === 'accident' ||
    result.matchedKeyword === 'trauma' ||
    result.matchedKeyword === 'crash' ||
    result.matchedKeyword === 'bleeding';

  const routing = routeEmergencyCase(
    PUNE_HOSPITALS,
    { lat, lng },
    result.specialistRequired,
    [],
    isTrauma,
  );

  const serverLatencyMs = Math.max(1, Math.round(performance.now() - startedAt));

  return NextResponse.json({
    triage: result,
    recommendedHospital: {
      hospitalId: routing.bestHospital.hospitalId,
      name: routing.bestHospital.name,
      shortName: routing.bestHospital.shortName,
      totalScore: routing.winnerScore.totalScore,
      distanceKm: routing.winnerScore.distanceKm,
      etaMinutes: routing.winnerScore.etaMinutes,
      cghsVerified: routing.bestHospital.cghsVerified,
      isLevel1Trauma: routing.bestHospital.isLevel1Trauma,
      bedsAvailable: routing.bestHospital.bedsAvailable,
    },
    meta: {
      engine: 'deterministic-rag-rules',
      serverLatencyMs,
      requireTrauma: isTrauma,
      timestamp: new Date().toISOString(),
    },
  });
}
