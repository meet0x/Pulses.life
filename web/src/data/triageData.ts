import type { LanguageCode, TriagePreset } from '../types/pulses';

export const SUPPORTED_LANGUAGES: {
  code: LanguageCode;
  label: string;
  native: string;
  speechLocale: string;
}[] = [
  { code: 'mr', label: 'Marathi', native: 'मराठी', speechLocale: 'mr-IN' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी', speechLocale: 'hi-IN' },
  { code: 'en', label: 'English', native: 'English', speechLocale: 'en-IN' },
  { code: 'ta', label: 'Tamil', native: 'தமிழ்', speechLocale: 'ta-IN' },
  { code: 'bn', label: 'Bengali', native: 'বাংলা', speechLocale: 'bn-IN' },
  { code: 'te', label: 'Telugu', native: 'తెలుగు', speechLocale: 'te-IN' },
];

export const SCHEDULED_LANGUAGE_CHIPS = [
  'हिन्दी',
  'मराठी',
  'தமிழ்',
  'తెలుగు',
  'বাংলা',
  'ಕನ್ನಡ',
  'മലയാളം',
  'ગુજરાતી',
  'ਪੰਜਾਬੀ',
  'ଓଡ଼ିଆ',
  'অসমীয়া',
  'اردو',
  'मैथिली',
  'कोंकणी',
  'संस्कृत',
  'नेपाली',
  'डोगरी',
  'सिंधी',
  'बोडो',
  'मणिपुरी',
  'संताली',
  'कश्मीरी',
];

export const TRIAGE_PRESETS: TriagePreset[] = [
  {
    id: 'mr-chest',
    language: 'mr',
    languageNative: 'मराठी',
    phrase: 'मला छाती दुखते',
    translationEn: 'I have chest pain',
    category: 'cardiac',
  },
  {
    id: 'hi-fever',
    language: 'hi',
    languageNative: 'हिन्दी',
    phrase: 'मुझे तीन दिन से बुखार है',
    translationEn: 'I have had fever for 3 days',
    category: 'fever',
  },
  {
    id: 'ta-cardiac',
    language: 'ta',
    languageNative: 'தமிழ்',
    phrase: 'எனக்கு மார்பு வலி உள்ளது',
    translationEn: 'I am experiencing chest pain',
    category: 'cardiac',
  },
  {
    id: 'bn-breath',
    language: 'bn',
    languageNative: 'বাংলা',
    phrase: 'শ্বাস নিতে পারছি না',
    translationEn: 'I cannot breathe properly',
    category: 'respiratory',
  },
  {
    id: 'te-stroke',
    language: 'te',
    languageNative: 'తెలుగు',
    phrase: 'స్పృహ తప్పింది, తక్షణ సహాయం కావాలి',
    translationEn: 'Patient is unconscious, need urgent help',
    category: 'stroke',
  },
  {
    id: 'en-stomach',
    language: 'en',
    languageNative: 'English',
    phrase: 'Stomach pain and vomiting since morning',
    translationEn: 'Stomach pain and vomiting since morning',
    category: 'stomach',
  },
];

export const MANDATORY_DISCLAIMER =
  'General health information only. Pulses.life does not diagnose, prescribe, or replace a qualified clinician.';
