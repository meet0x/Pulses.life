import type { EcosystemModule, WardData } from '../types/pulses';

export const IMPACT_STATS = [
  {
    value: '500M+',
    label: 'Target Rural & Semi-Urban Users',
    detail: 'Non-English-first citizens across 17 states (NSSO Language Survey).',
  },
  {
    value: '22+',
    label: 'Scheduled Indian Languages',
    detail: 'Voice ASR, translation, and TTS pipeline built for native speech.',
  },
  {
    value: '40%',
    label: 'Avoidable OPD Revisits',
    detail: 'Linked to language barriers in rural district care (IJCM 2019).',
  },
  {
    value: '₹3k–5k',
    label: 'Estimated Cost Saved / Visit',
    detail: 'Per averted wrong-department hospital trip (NHP costing data).',
  },
];

export const PUNE_WARDS: WardData[] = [
  {
    id: 'w1',
    name: 'Kasba Peth',
    zone: 'Zone 1 · Central',
    risk: 'high',
    dominantSignal: 'Viral Fever Cluster',
    reportedCases: 142,
    aqi: 168,
    phcCount: 4,
    trendDelta: '+18% wk',
    advisory: 'Deploy mobile fever triage desk and vector-control check near dense market lanes.',
    x: 52,
    y: 44,
  },
  {
    id: 'w2',
    name: 'Hadapsar',
    zone: 'Zone 2 · East',
    risk: 'high',
    dominantSignal: 'Respiratory & PM2.5 Spike',
    reportedCases: 129,
    aqi: 214,
    phcCount: 5,
    trendDelta: '+24% wk',
    advisory: 'Trigger asthma & COPD voice advisories in Marathi and Hindi for sensitive wards.',
    x: 78,
    y: 55,
  },
  {
    id: 'w3',
    name: 'Shivajinagar',
    zone: 'Zone 1 · Central',
    risk: 'medium',
    dominantSignal: 'Seasonal Cough',
    reportedCases: 78,
    aqi: 142,
    phcCount: 6,
    trendDelta: '+6% wk',
    advisory: 'Keep Respiratory OPD stocked and broadcast hydration/mask reminders.',
    x: 42,
    y: 34,
  },
  {
    id: 'w4',
    name: 'Kothrud',
    zone: 'Zone 3 · West',
    risk: 'low',
    dominantSignal: 'Baseline OPD Traffic',
    reportedCases: 34,
    aqi: 96,
    phcCount: 5,
    trendDelta: '-4% wk',
    advisory: 'Normal capacity across Deenanath & Sahyadri corridors; routine monitoring.',
    x: 24,
    y: 48,
  },
  {
    id: 'w5',
    name: 'Yerawada',
    zone: 'Zone 2 · North-East',
    risk: 'medium',
    dominantSignal: 'Gastro / Waterborne Watch',
    reportedCases: 89,
    aqi: 155,
    phcCount: 3,
    trendDelta: '+11% wk',
    advisory: 'Issue ORS voice guidance and verify chlorinated water supply checkpoints.',
    x: 64,
    y: 26,
  },
  {
    id: 'w6',
    name: 'Katraj',
    zone: 'Zone 4 · South',
    risk: 'medium',
    dominantSignal: 'Heat & Hydration Alerts',
    reportedCases: 61,
    aqi: 121,
    phcCount: 4,
    trendDelta: '+8% wk',
    advisory: 'Send afternoon heat-stress guidance to outdoor workers and senior citizens.',
    x: 48,
    y: 78,
  },
  {
    id: 'w7',
    name: 'Aundh',
    zone: 'Zone 3 · North-West',
    risk: 'low',
    dominantSignal: 'Preventive Check-ins',
    reportedCases: 28,
    aqi: 88,
    phcCount: 4,
    trendDelta: '-7% wk',
    advisory: 'All clinics operating under 45% load; zero active outbreak flags.',
    x: 28,
    y: 24,
  },
];

export const ECOSYSTEM_MODULES: EcosystemModule[] = [
  {
    id: 'voice-rag',
    badge: 'Core AI',
    title: 'Voice-First Multilingual Assistant',
    repoPath: 'backend/ + frontend/',
    runtime: 'Express.js · Next.js 14 · Groq Llama-3 · Sarvam AI',
    summary:
      'Captures native speech via Sarvam Saaras, translates with Mayura, grounds answers in ChromaDB clinical sources, and speaks responses back with Bulbul TTS.',
    capabilities: [
      'Sub-2s primary inference via Groq Llama-3 70B',
      'OpenRouter multi-model fallback (StepFun 3.5, Nemotron 3 Nano)',
      'Structured markdown triage with mandatory clinical disclaimers',
      'Plain Leaflet hospital modal for zero-crash map rendering',
    ],
    architectureLine: 'Voice → Saaras ASR → Mayura → RAG (NHP/WHO) → Groq → Bulbul TTS',
    portInfo: 'API :5002 · Web :3000',
  },
  {
    id: 'dispatch',
    badge: 'Golden Hour',
    title: '3-Screen Real-Time Emergency Dispatch',
    repoPath: 'nextmodule/',
    runtime: 'Node.js · Socket.io · Vite · Leaflet.js',
    summary:
      'Connects Patient phone, Admin command center, and Hospital tablet over live WebSockets using the 100-point Haversine + Specialist + Beds + Load scoring engine.',
    capabilities: [
      'Patient app extracts severity and tracks live ambulance ETA',
      'Admin center displays city map, case queue, and explainable scores',
      'Hospital tablet supports one-tap Dispatch or Reject & Auto Re-Route',
      'Level-1 Trauma Center override for high-severity accident cases',
    ],
    architectureLine: 'Patient (case:new) → Routing Engine → Admin + Hospital → Live ETA',
    portInfo: 'API :3000 · Patient :5173 · Admin :5174 · Hospital :5175',
  },
  {
    id: 'whatsapp',
    badge: 'Zero Install',
    title: 'WhatsApp Rural Access Bot',
    repoPath: 'whatsapp bot/',
    runtime: 'Python 3.11 · FastAPI · Twilio Sandbox',
    summary:
      'Brings Pulses.life to 500M+ Indian WhatsApp users with zero app download, instant emergency keyword detection, and localized 108/104/112 escalation.',
    capabilities: [
      'Detects EN, HI, MR, TA, BN, and TE scripts automatically',
      'Immediate emergency override for cardiac, stroke, and airway flags',
      'Guided symptom triage for fever, cough, headache, and GI complaints',
      'Session-scoped privacy with zero long-term PII storage',
    ],
    architectureLine: 'WhatsApp → Twilio Webhook → FastAPI Triage → Localized Reply + 108',
    portInfo: 'Webhook POST /webhook · :8000',
  },
  {
    id: 'swasthic',
    badge: 'Mobile App',
    title: 'SWASTHIC Flutter Companion',
    repoPath: 'SWASTHIC/',
    runtime: 'Flutter · Dart · Material 3',
    summary:
      'Rich cross-platform mobile companion offering symptom timelines, daily health habits, government health scheme discovery, privacy consent, and live ambulance tracking.',
    capabilities: [
      '17+ dedicated screens from splash and language pick to tracking',
      'Government health schemes browser & personal insights feed',
      'Dedicated privacy & DPDPA consent flow before symptom entry',
      'City health dashboard & alerts inbox for proactive care',
    ],
    architectureLine: 'Flutter Client → Shared Health State → Triage & Ambulance APIs',
    portInfo: 'iOS · Android · Web targets',
  },
  {
    id: 'aikosh',
    badge: 'Sovereign Data',
    title: 'AIKosh Government Hospital Layer',
    repoPath: 'backend/scripts/',
    runtime: 'Open Govt. License India · ChromaDB · Node Ingestion',
    summary:
      'Indexes three sovereign IndiaAI/AIKosh datasets instead of relying solely on commercial maps — surfacing PHCs and sub-centres 2 km away that commercial apps miss.',
    capabilities: [
      'National Hospital Directory with geocodes (updated monthly)',
      'CGHS Empaneled Hospital List for government-verified trust badges',
      'Telangana Health Centres for granular PHC & sub-centre coverage',
      'Automated normalization & cleaning scripts in backend/scripts/',
    ],
    architectureLine: 'AIKosh CSVs → normalize & clean → ChromaDB → CGHS Trust Flag',
    portInfo: '3 national open datasets',
  },
];

export const SAFETY_PILLARS = [
  {
    title: 'No Diagnosis or Prescriptions',
    detail:
      'Built strictly for symptom triage, department guidance, and emergency navigation — never autonomous clinical diagnosis.',
  },
  {
    title: 'RAG-Grounded Responses Only',
    detail:
      'Retrieves exclusively from curated NHP India, WHO, and peer-reviewed clinical guidelines to structurally prevent hallucination.',
  },
  {
    title: 'Deterministic 108 Override',
    detail:
      'Cardiac, stroke, airway, and severe trauma keywords bypass general chat and immediately surface Call 108 + nearest trauma hospital.',
  },
  {
    title: 'DPDPA 2023 Privacy-First',
    detail:
      'Session-scoped symptom queries with no long-term storage of identifiable health data; zero tracking cookies or ad resale.',
  },
];

export const EMERGENCY_NUMBERS = [
  { number: '108', label: 'National Ambulance', note: 'Free · 24×7' },
  { number: '104', label: 'Health Helpline', note: 'Multilingual' },
  { number: '112', label: 'National Emergency', note: 'Unified SOS' },
];
