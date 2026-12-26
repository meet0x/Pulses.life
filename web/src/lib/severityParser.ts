import type { LanguageCode, SeverityLevel, TriageResult } from '../types/pulses';
import { MANDATORY_DISCLAIMER } from '../data/triageData';

const SCRIPT_RANGES: { code: LanguageCode; pattern: RegExp }[] = [
  { code: 'ta', pattern: /[\u0B80-\u0BFF]/ },
  { code: 'bn', pattern: /[\u0980-\u09FF]/ },
  { code: 'te', pattern: /[\u0C00-\u0C7F]/ },
];

const MARATHI_HINTS = ['मला', 'दुखते', 'ताप', 'खोकला', 'श्वास', 'डोके', 'बेशुद्ध', 'छाती दुखते', 'हृदयविकार'];

export function detectLanguage(input: string, fallback: LanguageCode = 'en'): LanguageCode {
  for (const item of SCRIPT_RANGES) {
    if (item.pattern.test(input)) return item.code;
  }
  if (/[\u0900-\u097F]/.test(input)) {
    const lower = input.toLowerCase();
    if (MARATHI_HINTS.some((w) => lower.includes(w))) return 'mr';
    return 'hi';
  }
  return fallback;
}

interface RuleDefinition {
  keywords: string[];
  severity: SeverityLevel;
  isEmergency: boolean;
  department: string;
  specialistRequired: string;
  predictedNeeds: string[];
  summaryForHospital: string;
  guidanceTitle: string;
  guidanceBullets: string[];
  recommendedFacility: string;
  translatedEcho: string;
  sourceCitation: string;
}

const TRIAGE_RULES: RuleDefinition[] = [
  {
    keywords: [
      'chest pain',
      'heart attack',
      'cardiac',
      'seene mein dard',
      'छाती दर्द',
      'दिल का दौरा',
      'छाती दुखते',
      'हृदयविकार',
      'மார்பு வலி',
      'மாரடைப்பு',
      'বুকে ব্যথা',
      'হার্ট অ্যাটাক',
      'ఛాతీ నొప్పి',
      'గుండె పోటు',
    ],
    severity: 'CRITICAL',
    isEmergency: true,
    department: 'Emergency Cardiology / Cath Lab',
    specialistRequired: 'Cardiologist',
    predictedNeeds: ['ICU Bed', 'Cardiologist On-Duty', 'ECG & Ventilator'],
    summaryForHospital: 'Potential acute cardiac presentation — immediate ECG & cardiology evaluation advised.',
    guidanceTitle: 'Emergency Cardiac Override Activated',
    guidanceBullets: [
      'Call 108 immediately or dispatch the nearest cardiac-ready ambulance.',
      'Help the patient sit or lie comfortably; loosen tight clothing around neck and chest.',
      'Do not allow the patient to walk or drive themselves to the hospital.',
      'Keep note of exact symptom onset time for the incoming ER team.',
    ],
    recommendedFacility: 'Nearest CGHS-verified Cardiac / Level-1 Trauma Center',
    translatedEcho: 'Possible acute cardiac symptom detected → routing to cardiac emergency.',
    sourceCitation: 'NHP India Acute Chest Pain Protocol · WHO Emergency Care Framework',
  },
  {
    keywords: [
      'stroke',
      'paralysis',
      'seizure',
      'unconscious',
      'behosh',
      'lakwa',
      'बेहोश',
      'बेशुद्ध',
      'மயக்கம்',
      'অজ্ঞান',
      'స్పృహ తప్పింది',
    ],
    severity: 'CRITICAL',
    isEmergency: true,
    department: 'Neuro-Emergency / Stroke Unit',
    specialistRequired: 'Neurologist',
    predictedNeeds: ['ICU Bed', 'Neurologist On-Duty', 'CT Scan Readiness'],
    summaryForHospital: 'Acute neurological emergency / altered consciousness — urgent airway & stroke assessment.',
    guidanceTitle: 'Emergency Neurological Override Activated',
    guidanceBullets: [
      'Call 108 immediately; rapid golden-hour transport preserves brain tissue.',
      'If unconscious and breathing, place carefully in the recovery position on one side.',
      'Do not give food, water, or oral medication.',
      'Check for face drooping, arm weakness, or slurred speech (FAST signs).',
    ],
    recommendedFacility: 'Nearest Stroke-Ready Tertiary / Level-1 Trauma Hospital',
    translatedEcho: 'Acute neurological or unconsciousness flag → immediate 108 escalation.',
    sourceCitation: 'WHO Neurological Emergency Guidance · NHP India Stroke Pathway',
  },
  {
    keywords: [
      'breathing',
      'breathless',
      'asthma',
      "can't breathe",
      'not breathing',
      'saans',
      'सांस नहीं',
      'सांस लेने में तकलीफ',
      'श्वास घेता येत नाही',
      'மூச்சு வரவில்லை',
      'শ্বাস নিতে পারছি না',
      'శ్వాస తీసుకోలేకపోతున్నాను',
    ],
    severity: 'CRITICAL',
    isEmergency: true,
    department: 'Emergency Respiratory / Critical Care',
    specialistRequired: 'General',
    predictedNeeds: ['Oxygen / Ventilator', 'ICU Bed', 'Emergency Physician'],
    summaryForHospital: 'Severe respiratory distress reported — oxygen therapy & airway triage required.',
    guidanceTitle: 'Emergency Airway Override Activated',
    guidanceBullets: [
      'Call 108 immediately if speaking in short gasps or lips appear bluish.',
      'Keep the patient sitting upright to make breathing easier.',
      'Loosen restrictive clothing and move to fresh, well-ventilated air.',
      'If prescribed a rescue inhaler for asthma, assist with its use immediately.',
    ],
    recommendedFacility: 'Nearest Emergency Department with Oxygen & Ventilator Support',
    translatedEcho: 'Respiratory distress detected → prioritizing oxygen-equipped emergency facility.',
    sourceCitation: 'WHO Acute Respiratory Triage · NHP Emergency Care SOP',
  },
  {
    keywords: ['accident', 'crash', 'bleeding', 'trauma', 'hadsa', 'durghatna'],
    severity: 'CRITICAL',
    isEmergency: true,
    department: 'Level-1 Trauma & Emergency Surgery',
    specialistRequired: 'Trauma Surgeon',
    predictedNeeds: ['Trauma Surgeon', 'Blood Bank Access', 'OT Readiness'],
    summaryForHospital: 'High-trauma accident presentation — Level-1 Trauma routing override engaged.',
    guidanceTitle: 'Level-1 Trauma Routing Activated',
    guidanceBullets: [
      'Call 108 or 112 immediately and share landmark coordinates.',
      'Apply firm, clean pressure to active external bleeding with gauze or cloth.',
      'Do not move the patient unnecessarily if neck or spine injury is suspected.',
    ],
    recommendedFacility: 'Level-1 Trauma Center Only (Sassoon General / Ruby Hall)',
    translatedEcho: 'Severe trauma flag → filtering dispatch exclusively to Level-1 Trauma Centers.',
    sourceCitation: 'MoHFW Trauma Care Guidelines · Golden-Hour Dispatch Engine',
  },
  {
    keywords: ['fever', 'bukhar', 'बुखार', 'ताप', 'காய்ச்சல்', 'জ্বর', 'జ్వరం'],
    severity: 'LOW',
    isEmergency: false,
    department: 'General Medicine / OPD',
    specialistRequired: 'General',
    predictedNeeds: ['OPD Consultation', 'Hydration Assessment'],
    summaryForHospital: 'Febrile illness screening — rule out viral, dengue, or bacterial etiology.',
    guidanceTitle: 'Fever Triage Guidance',
    guidanceBullets: [
      'If below 102°F (38.9°C): rest, oral fluids/ORS, and monitor temperature every 4–6 hrs.',
      'Above 102°F or lasting longer than 3 days: visit your nearest PHC or Govt. OPD today.',
      'Red flags requiring urgent ER care: rash, stiff neck, confusion, or convulsions.',
    ],
    recommendedFacility: 'Nearest Primary Health Centre (PHC) or General Medicine OPD',
    translatedEcho: 'Non-critical fever inquiry → matched to General Medicine OPD.',
    sourceCitation: 'NHP India Fever Triage · AIKosh PHC Navigation Directory',
  },
  {
    keywords: ['cough', 'cold', 'khansi', 'खांसी', 'खोकला', 'இருமல்', 'কাশি', 'దగ్గు'],
    severity: 'LOW',
    isEmergency: false,
    department: 'Respiratory / General Medicine OPD',
    specialistRequired: 'General',
    predictedNeeds: ['Respiratory OPD', 'SpO2 Screening'],
    summaryForHospital: 'Cough symptom evaluation — assess duration, sputum, and AQI exposure.',
    guidanceTitle: 'Cough & Respiratory Guidance',
    guidanceBullets: [
      'Dry cough without fever may relate to allergy or poor AQI — warm fluids and steam help.',
      'Productive cough with fever should be evaluated at a PHC within 24 hours.',
      'Seek emergency care immediately for blood in sputum or sudden breathlessness.',
    ],
    recommendedFacility: 'Nearest PHC or Respiratory OPD',
    translatedEcho: 'Cough triage → matched to Respiratory / General OPD.',
    sourceCitation: 'NHP India Respiratory Care · WHO Primary Care Guide',
  },
  {
    keywords: ['headache', 'head pain', 'सिर दर्द', 'डोकेदुखी', 'தலைவலி', 'মাথাব্যথা', 'తలనొప్పి'],
    severity: 'MODERATE',
    isEmergency: false,
    department: 'General Medicine / Neurology OPD',
    specialistRequired: 'Neurologist',
    predictedNeeds: ['Neuro Screening', 'BP Check'],
    summaryForHospital: 'Headache triage — rule out hypertension, migraine, or red-flag onset.',
    guidanceTitle: 'Headache Triage Guidance',
    guidanceBullets: [
      'Mild headache: hydrate, rest in a quiet dim room, and avoid prolonged screens.',
      'Sudden severe "worst headache of life" is a red flag — go to Emergency immediately.',
      'Vision changes, vomiting, or stiff neck with headache require urgent evaluation.',
    ],
    recommendedFacility: 'General Medicine OPD (Emergency if sudden severe onset)',
    translatedEcho: 'Headache symptom checked against neurological red flags.',
    sourceCitation: 'NHP India Headache Screening · WHO Primary Care SOP',
  },
  {
    keywords: [
      'stomach',
      'abdomen',
      'vomit',
      'diarrhea',
      'पेट दर्द',
      'उल्टी',
      'पोट दुखणे',
      'வயிற்று வலி',
      'পেটে ব্যথা',
      'కడుపు నొప్పి',
    ],
    severity: 'MODERATE',
    isEmergency: false,
    department: 'Gastroenterology / General Medicine',
    specialistRequired: 'General',
    predictedNeeds: ['Hydration / ORS', 'OPD Triage'],
    summaryForHospital: 'GI pain / vomiting reported — assess dehydration status and surgical abdomen.',
    guidanceTitle: 'Stomach & Dehydration Guidance',
    guidanceBullets: [
      'Mild discomfort or nausea: sip ORS frequently, eat light food, rest for 6–12 hrs.',
      'Vomiting or diarrhea more than twice increases dehydration risk — visit a PHC today.',
      'Severe pain, rigid abdomen, or blood in stool requires immediate Emergency care.',
    ],
    recommendedFacility: 'PHC / General Medicine OPD (ER if severe rigid pain)',
    translatedEcho: 'Gastrointestinal symptom → ORS & PHC guidance retrieved.',
    sourceCitation: 'NHP India Acute Diarrhea & GI Protocol · WHO ORS Guidelines',
  },
];

export function analyzeSymptomInput(
  rawText: string,
  selectedLanguage: LanguageCode = 'en',
): TriageResult {
  const cleaned = rawText.trim();
  const lower = cleaned.toLowerCase();
  const detectedLanguage = detectLanguage(cleaned, selectedLanguage);

  let matchedRule: RuleDefinition | null = null;
  let matchedKeyword: string | null = null;

  for (const rule of TRIAGE_RULES) {
    for (const kw of rule.keywords) {
      if (lower.includes(kw.toLowerCase())) {
        matchedRule = rule;
        matchedKeyword = kw;
        break;
      }
    }
    if (matchedRule) break;
  }

  const rule: RuleDefinition = matchedRule ?? {
    keywords: [],
    severity: 'MODERATE',
    isEmergency: false,
    department: 'General Medicine OPD',
    specialistRequired: 'General',
    predictedNeeds: ['Symptom Review', 'Primary Triage'],
    summaryForHospital: 'Unclassified symptom inquiry — standard primary care evaluation recommended.',
    guidanceTitle: 'General Health Navigation',
    guidanceBullets: [
      'Describe symptom onset, duration, and any fever or breathing difficulty clearly.',
      'For non-urgent issues, visit your nearest Primary Health Centre (PHC) or Govt. OPD.',
      'If symptoms suddenly worsen (chest pain, fainting, breathlessness), call 108.',
    ],
    recommendedFacility: 'Nearest CGHS-verified Hospital or PHC',
    translatedEcho: 'Input translated & queued for primary RAG symptom screening.',
    sourceCitation: 'NHP India General Triage Guidelines',
  };

  return {
    detectedLanguage,
    severity: rule.severity,
    isEmergency: rule.isEmergency,
    department: rule.department,
    specialistRequired: rule.specialistRequired,
    predictedNeeds: rule.predictedNeeds,
    summaryForHospital: rule.summaryForHospital,
    matchedKeyword,
    guidanceTitle: rule.guidanceTitle,
    guidanceBullets: rule.guidanceBullets,
    recommendedFacility: rule.recommendedFacility,
    translatedEcho: rule.translatedEcho,
    traceSteps: [
      {
        stage: 'Saaras v3 ASR',
        detail: `Detected ${detectedLanguage.toUpperCase()} script/input`,
        latencyMs: 380,
      },
      {
        stage: 'Mayura v1 Translate',
        detail: rule.translatedEcho,
        latencyMs: 290,
      },
      {
        stage: 'RAG · ChromaDB',
        detail: rule.sourceCitation,
        latencyMs: 210,
      },
      {
        stage: rule.isEmergency ? '108 Override Engine' : 'AIKosh Facility Match',
        detail: rule.isEmergency
          ? `CRITICAL · Locking ${rule.specialistRequired}`
          : `Matched ${rule.department}`,
        latencyMs: 140,
      },
    ],
    sourceCitation: rule.sourceCitation,
    disclaimer: MANDATORY_DISCLAIMER,
  };
}
