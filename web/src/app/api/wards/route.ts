import { NextRequest, NextResponse } from 'next/server';
import { PUNE_WARDS } from '@/data/siteContent';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawMult = Number(searchParams.get('aqiMultiplier') ?? '1');
  const multiplier = Number.isFinite(rawMult)
    ? Math.min(1.5, Math.max(0.7, Math.round(rawMult * 10) / 10))
    : 1;
  const riskFilter = searchParams.get('risk') ?? 'all';

  const adjusted = PUNE_WARDS.map((ward) => {
    const adjustedAqi = Math.round(ward.aqi * multiplier);
    const adjustedRisk: 'high' | 'medium' | 'low' =
      adjustedAqi >= 175 || (ward.risk === 'high' && multiplier >= 0.9)
        ? 'high'
        : adjustedAqi >= 120 || (ward.risk === 'medium' && multiplier >= 0.9)
          ? 'medium'
          : 'low';
    return {
      ...ward,
      adjustedAqi,
      adjustedRisk,
    };
  });

  const filtered =
    riskFilter === 'high' || riskFilter === 'medium' || riskFilter === 'low'
      ? adjusted.filter((w) => w.adjustedRisk === riskFilter)
      : adjusted;

  const avgAqi = Math.round(
    adjusted.reduce((sum, w) => sum + w.adjustedAqi, 0) / adjusted.length,
  );
  const totalCases = adjusted.reduce((sum, w) => sum + w.reportedCases, 0);
  const highRiskCount = adjusted.filter((w) => w.adjustedRisk === 'high').length;

  return NextResponse.json({
    wards: filtered,
    summary: {
      multiplier,
      totalWards: adjusted.length,
      filteredCount: filtered.length,
      totalCases,
      avgAqi,
      highRiskCount,
    },
    source: 'simulated-pune-ward-surveillance',
    timestamp: new Date().toISOString(),
  });
}
