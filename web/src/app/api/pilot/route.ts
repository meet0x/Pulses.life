import { NextRequest, NextResponse } from 'next/server';

const ALLOWED_ORG_TYPES = new Set([
  'District Health / Government',
  'Hospital / Trauma Network',
  'NGO / ASHA Program',
  'Research / University',
  'Developer / Contributor',
]);

export async function POST(request: NextRequest) {
  let body: {
    name?: unknown;
    contact?: unknown;
    organizationType?: unknown;
    region?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const contact = typeof body.contact === 'string' ? body.contact.trim() : '';
  const organizationType =
    typeof body.organizationType === 'string' && ALLOWED_ORG_TYPES.has(body.organizationType)
      ? body.organizationType
      : '';
  const region = typeof body.region === 'string' ? body.region.trim().slice(0, 80) : '';

  if (name.length < 2 || name.length > 100) {
    return NextResponse.json({ error: 'Please enter a valid full name.' }, { status: 400 });
  }
  if (contact.length < 5 || contact.length > 120) {
    return NextResponse.json(
      { error: 'Please enter a valid email address or phone number.' },
      { status: 400 },
    );
  }
  if (!organizationType) {
    return NextResponse.json({ error: 'Please select an organization type.' }, { status: 400 });
  }

  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  const referenceId = `PL-2026-${suffix}`;
  const receivedAt = new Date().toISOString();
  const webhookUrl = process.env.PILOT_WEBHOOK_URL?.trim();
  let forwarded = false;

  if (webhookUrl && webhookUrl.startsWith('https://')) {
    try {
      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          referenceId,
          name,
          contact,
          organizationType,
          region: region || 'India',
          receivedAt,
        }),
        signal: AbortSignal.timeout(4000),
      });
      forwarded = res.ok;
    } catch {
      forwarded = false;
    }
  }

  return NextResponse.json(
    {
      ok: true,
      referenceId,
      mode: forwarded ? 'webhook-delivered' : 'ephemeral-demo',
      summary: {
        name,
        organizationType,
        region: region || 'India',
        receivedAt,
      },
      note: forwarded
        ? 'Request validated and forwarded to the configured pilot webhook.'
        : 'Validated server-side via Next.js API route (set PILOT_WEBHOOK_URL in Vercel env for persistence).',
    },
    { status: 201 },
  );
}
