import type { FAQItem } from '../types/pulses';

export const FAQ_ITEMS: FAQItem[] = [
  {
    q: 'What is Pulses.life?',
    a: 'Pulses.life is a voice-first, multilingual AI health companion and Golden-Hour emergency dispatch platform built for India. Citizens can speak symptoms in 22+ scheduled Indian languages to receive RAG-grounded guidance, government-verified hospital matches, and one-tap 108 escalation.',
  },
  {
    q: 'Does Pulses.life diagnose medical conditions or prescribe medicine?',
    a: 'No. Pulses.life is strictly a symptom triage, department-navigation, and emergency routing assistant. All health responses are retrieved from curated NHP India, WHO, and clinical guidelines, and every response carries a mandatory disclaimer advising consultation with a qualified doctor.',
  },
  {
    q: 'How does the Golden-Hour 100-point hospital routing work?',
    a: 'Instead of sending an ambulance solely to the nearest building, Pulses.life scores each hospital on a transparent 100-point scale: Distance (45 pts via Haversine), Specialist Match (30 pts), Bed Availability (15 pts), and Current Load (10 pts). Severe trauma cases automatically filter to Level-1 Trauma Centers and support instant reject-and-reroute.',
  },
  {
    q: 'Why does Pulses.life use AIKosh sovereign hospital datasets?',
    a: 'Commercial mapping APIs primarily surface private corporate hospitals. Pulses.life indexes three open Government of India AIKosh datasets — the National Hospital Directory, the CGHS Empaneled List, and Telangana Health Centres — to flag government-verified quality and surface rural PHCs and sub-centres.',
  },
  {
    q: 'Can rural users access Pulses.life without installing an app?',
    a: 'Yes. The repository includes a FastAPI and Twilio WhatsApp bot that detects English, Hindi, Marathi, Tamil, Bengali, and Telugu scripts automatically. Users message or speak via WhatsApp with zero app download and receive localized guidance alongside 108, 104, and 112 helpline access.',
  },
  {
    q: 'How does Pulses.life handle privacy and DPDPA 2023 compliance?',
    a: 'Symptom queries are session-scoped with no long-term storage of identifiable personal health data. This preview site runs voice triage, dispatch scoring, and ward intelligence locally in your browser without tracking cookies, ad pixels, or external health data submission.',
  },
];
