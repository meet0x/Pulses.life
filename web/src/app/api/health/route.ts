import { NextResponse } from 'next/server';
import { PUNE_HOSPITALS } from '@/data/hospitals';
import { PUNE_WARDS } from '@/data/siteContent';

export async function GET() {
  const bunRuntime = (globalThis as { Bun?: { version?: string } }).Bun;
  return NextResponse.json({
    status: 'ok',
    service: 'pulses-life-web',
    runtime: bunRuntime?.version ? `bun/${bunRuntime.version}` : `node/${process.version}`,
    llmEnhanced: Boolean(process.env.GROQ_API_KEY),
    datasets: {
      hospitals: PUNE_HOSPITALS.length,
      wards: PUNE_WARDS.length,
      languagesSupported: 22,
      triageScripts: ['en', 'hi', 'mr', 'ta', 'bn', 'te'],
    },
    timestamp: new Date().toISOString(),
  });
}
