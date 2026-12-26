import { NextRequest, NextResponse } from 'next/server';
import { PUNE_HOSPITALS, PATIENT_PRESETS } from '@/data/hospitals';
import { MANDATORY_DISCLAIMER } from '@/data/triageData';
import { routeEmergencyCase } from '@/lib/routingEngine';
import { analyzeSymptomInput } from '@/lib/severityParser';
import type { LanguageCode, TriageResult } from '@/types/pulses';

const VALID_LANGS = new Set<LanguageCode>(['en', 'hi', 'mr', 'ta', 'bn', 'te']);
const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';

async function enhanceWithGroq(
  userText: string,
  base: TriageResult,
): Promise<string[] | null> {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey || apiKey === 'your_groq_api_key_here' || base.isEmergency) {
    return null;
  }

  const model = process.env.GROQ_MODEL?.trim() || 'llama-3.3-70b-versatile';
  const systemPrompt = [
    'You are a careful Indian public-health triage assistant.',
    'Do NOT diagnose diseases or prescribe medicines.',
    'Return exactly 3 concise bullet lines grounded strictly in the provided clinical guideline.',
    'Keep plain text only (no markdown headings or code fences).',
  ].join(' ');

  const userPrompt = [
    `Patient input (${base.detectedLanguage}): ${userText}`,
    `Department: ${base.department}`,
    `Guideline bullets: ${base.guidanceBullets.join(' | ')}`,
    `Source: ${base.sourceCitation}`,
  ].join('\n');

  try {
    const response = await fetch(GROQ_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_tokens: 180,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
      signal: AbortSignal.timeout(4000),
    });

    if (!response.ok) return null;
    const data = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const raw = data.choices?.[0]?.message?.content?.trim();
    if (!raw) return null;

    const lines = raw
      .split('\n')
      .map((line) => line.replace(/^[-*•\d.)\s]+/, '').trim())
      .filter((line) => line.length >= 12)
      .slice(0, 4);

    return lines.length >= 2 ? lines : null;
  } catch {
    return null;
  }
}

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

  const baseResult = analyzeSymptomInput(rawText, language);
  const groqBullets = await enhanceWithGroq(rawText, baseResult);

  const result: TriageResult = groqBullets
    ? {
        ...baseResult,
        guidanceBullets: groqBullets,
        disclaimer: MANDATORY_DISCLAIMER,
      }
    : baseResult;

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
      engine: groqBullets ? 'groq-llama3-rag' : 'deterministic-rag-rules',
      serverLatencyMs,
      requireTrauma: isTrauma,
      timestamp: new Date().toISOString(),
    },
  });
}
