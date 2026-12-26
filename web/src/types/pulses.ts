export type LanguageCode = 'en' | 'hi' | 'mr' | 'ta' | 'bn' | 'te';

export type SeverityLevel = 'CRITICAL' | 'MODERATE' | 'LOW';

export type LegalDocType = 'privacy' | 'terms' | null;

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface Ambulance {
  ambulanceId: string;
  driverName: string;
  driverPhone: string;
  vehicleNumber: string;
  status: 'AVAILABLE' | 'DISPATCHED';
  currentLocation: Coordinates;
  assignedCaseId: string | null;
}

export interface Hospital {
  hospitalId: string;
  name: string;
  shortName: string;
  coordinates: Coordinates;
  bedsAvailable: number;
  bedsTotal: number;
  isLevel1Trauma: boolean;
  specialistsOnDuty: string[];
  currentLoad: number;
  activeCases: number;
  cghsVerified: boolean;
  facilityType: string;
  ambulances: Ambulance[];
}

export interface HospitalScore {
  hospitalId: string;
  hospitalName: string;
  shortName: string;
  distanceKm: number;
  distanceScore: number;
  bedScore: number;
  specialistScore: number;
  loadScore: number;
  totalScore: number;
  hasSpecialist: boolean;
  isAvailable: boolean;
  isLevel1Trauma: boolean;
  bedsAvailable: number;
  bedsTotal: number;
  currentLoad: number;
  cghsVerified: boolean;
  etaMinutes: number;
}

export interface RoutingResult {
  bestHospital: Hospital;
  winnerScore: HospitalScore;
  allScores: HospitalScore[];
}

export interface PatientPreset {
  id: string;
  label: string;
  area: string;
  coordinates: Coordinates;
}

export interface TriagePreset {
  id: string;
  language: LanguageCode;
  languageNative: string;
  phrase: string;
  translationEn: string;
  category: 'cardiac' | 'stroke' | 'respiratory' | 'fever' | 'cough' | 'stomach';
}

export interface TriageResult {
  detectedLanguage: LanguageCode;
  severity: SeverityLevel;
  isEmergency: boolean;
  department: string;
  specialistRequired: string;
  predictedNeeds: string[];
  summaryForHospital: string;
  matchedKeyword: string | null;
  guidanceTitle: string;
  guidanceBullets: string[];
  recommendedFacility: string;
  translatedEcho: string;
  traceSteps: {
    stage: string;
    detail: string;
    latencyMs: number;
  }[];
  sourceCitation: string;
  disclaimer: string;
}

export interface WardData {
  id: string;
  name: string;
  zone: string;
  risk: 'high' | 'medium' | 'low';
  dominantSignal: string;
  reportedCases: number;
  aqi: number;
  phcCount: number;
  trendDelta: string;
  advisory: string;
  x: number;
  y: number;
}

export interface EcosystemModule {
  id: string;
  badge: string;
  title: string;
  repoPath: string;
  runtime: string;
  summary: string;
  capabilities: string[];
  architectureLine: string;
  portInfo: string;
}

export interface TeamMember {
  name: string;
  initials: string;
  role: string;
  bio: string;
  focus: string;
  linkedinUrl: string;
  githubUrl: string;
  accent: string;
}

export interface FAQItem {
  q: string;
  a: string;
}
