import type { Coordinates, Hospital, HospitalScore, RoutingResult } from '../types/pulses';

export function haversineDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const earthRadiusKm = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadiusKm * c;
}

// Exact 100-point scoring weights from nextmodule/backend/routingEngine.js:
// Distance (45 pts) + Specialist Match (30 pts) + Bed Availability (15 pts) + Current Load (10 pts)
export function scoreHospital(
  hospital: Hospital,
  patientLocation: Coordinates,
  specialistRequired: string,
): HospitalScore {
  const dist = haversineDistance(
    patientLocation.lat,
    patientLocation.lng,
    hospital.coordinates.lat,
    hospital.coordinates.lng,
  );
  const distanceKm = Math.round(dist * 10) / 10;
  const distanceScore = Math.max(0, Math.round(45 * (1 - dist / 30)));

  const isAvailable = hospital.bedsAvailable > 0;
  const bedScore = isAvailable
    ? Math.round(15 * (hospital.bedsAvailable / hospital.bedsTotal))
    : 0;

  const specialistsLower = hospital.specialistsOnDuty.map((s) => s.toLowerCase());
  const requiredLower = (specialistRequired || 'general').toLowerCase();
  const hasSpecialist = specialistsLower.includes(requiredLower);

  let specialistScore = 0;
  if (hasSpecialist) {
    specialistScore = 30;
  } else if (specialistsLower.includes('general')) {
    specialistScore = 10;
  }

  const loadScore = Math.round(10 * (1 - hospital.currentLoad / 100));
  const totalScore = distanceScore + bedScore + specialistScore + loadScore;
  const etaMinutes = Math.max(3, Math.round((distanceKm / 28) * 60 + 2));

  return {
    hospitalId: hospital.hospitalId,
    hospitalName: hospital.name,
    shortName: hospital.shortName,
    distanceKm,
    distanceScore,
    bedScore,
    specialistScore,
    loadScore,
    totalScore,
    hasSpecialist,
    isAvailable,
    isLevel1Trauma: hospital.isLevel1Trauma,
    bedsAvailable: hospital.bedsAvailable,
    bedsTotal: hospital.bedsTotal,
    currentLoad: hospital.currentLoad,
    cghsVerified: hospital.cghsVerified,
    etaMinutes,
  };
}

export function routeEmergencyCase(
  hospitals: Hospital[],
  patientLocation: Coordinates,
  specialistRequired: string,
  excludedIds: string[] = [],
  requireLevel1Trauma = false,
): RoutingResult {
  let candidates = hospitals.filter((h) => !excludedIds.includes(h.hospitalId));
  if (candidates.length === 0) {
    candidates = [...hospitals];
  }

  if (requireLevel1Trauma) {
    const traumaOnly = candidates.filter((h) => h.isLevel1Trauma);
    if (traumaOnly.length > 0) {
      candidates = traumaOnly;
    }
  }

  const allScores = candidates
    .map((h) => scoreHospital(h, patientLocation, specialistRequired))
    .sort((a, b) => {
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      return a.distanceKm - b.distanceKm;
    });

  const winnerScore = allScores.find((s) => s.isAvailable) ?? allScores[0];
  const bestHospital =
    candidates.find((h) => h.hospitalId === winnerScore.hospitalId) ?? candidates[0];

  return { bestHospital, winnerScore, allScores };
}
