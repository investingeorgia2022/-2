import { readPreference, writePreference } from './appPreferences';

export type SefariaTtsReadingMode = 'selected' | 'paragraph' | 'chapter' | 'continuous';
export type SefariaAudioLanguage = 'ka' | 'he' | 'en';
export type SefariaAudioSourceChoice = 'original' | 'ka' | 'en';
export type SefariaAudioEngineMode = 'auto' | 'cloud' | 'local';
export type SefariaAudioQuality = 'standard' | 'hd';
export type SefariaVoiceGenderPref = 'any' | 'female' | 'male';

export const SEFARIA_TTS_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5] as const;

export const SEFARIA_CLOUD_VOICES: ReadonlyArray<{
  id: string;
  labelKa: string;
  gender: 'female' | 'male';
}> = [
  { id: 'Kore', labelKa: 'კორე (მკაფიო ქალი)', gender: 'female' },
  { id: 'Puck', labelKa: 'პაკი (თბილი მამაკაცი)', gender: 'male' },
  { id: 'Charon', labelKa: 'ხარონი (ღრმა მამაკაცი)', gender: 'male' },
  { id: 'Zephyr', labelKa: 'ზეფირი (ნათელი ქალი)', gender: 'female' },
  { id: 'Fenrir', labelKa: 'ფენრირი (მტკიცე მამაკაცი)', gender: 'male' },
  { id: 'Aoede', labelKa: 'აოედე (მელოდიური ქალი)', gender: 'female' },
  { id: 'Leda', labelKa: 'ლედა (მშვიდი ქალი)', gender: 'female' },
  { id: 'Iapetus', labelKa: 'იაფეტუსი (სწავლული მამაკაცი)', gender: 'male' },
];

export interface SefariaAudioSettings {
  defaultSpeed: number;
  volume: number;
  muted: boolean;
  preferredLanguage: 'auto' | SefariaAudioLanguage;
  enginePreference: SefariaAudioEngineMode;
  defaultCloudVoice: string;
  defaultLocalVoiceURI: string;
  voiceGender: SefariaVoiceGenderPref;
  autoContinue: boolean;
  highlightWord: boolean;
  highlightSentence: boolean;
  autoScroll: boolean;
  backgroundPlayback: boolean;
  audioQuality: SefariaAudioQuality;
  rememberPosition: boolean;
}

export interface SefariaAudioLastPosition {
  ref: string;
  sectionRef: string;
  passageId: string;
  passageIndex: number;
  charOffset: number;
  elapsedSec: number;
  sourceChoice: SefariaAudioSourceChoice;
  readingMode: SefariaTtsReadingMode;
  updatedAt: string;
}

export const DEFAULT_SEFARIA_AUDIO_SETTINGS: SefariaAudioSettings = {
  defaultSpeed: 1,
  volume: 1,
  muted: false,
  preferredLanguage: 'auto',
  enginePreference: 'auto',
  defaultCloudVoice: 'Kore',
  defaultLocalVoiceURI: '',
  voiceGender: 'any',
  autoContinue: true,
  highlightWord: true,
  highlightSentence: true,
  autoScroll: true,
  backgroundPlayback: true,
  audioQuality: 'standard',
  rememberPosition: true,
};

const KEY_AUDIO_SETTINGS = 'sefaria_ka_audio_settings_v1';
const KEY_AUDIO_LAST_POS = 'sefaria_ka_audio_last_pos_v1';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = readPreference(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    writePreference(key, JSON.stringify(value));
  } catch {
    // ignore storage quota failure
  }
}

export function loadSefariaAudioSettings(): SefariaAudioSettings {
  const saved = readJson<Partial<SefariaAudioSettings>>(KEY_AUDIO_SETTINGS, {});
  const rawSpeed = Number(saved.defaultSpeed);
  const validSpeed = (SEFARIA_TTS_SPEEDS as readonly number[]).includes(rawSpeed)
    ? rawSpeed
    : DEFAULT_SEFARIA_AUDIO_SETTINGS.defaultSpeed;
  const rawVol = typeof saved.volume === 'number' && Number.isFinite(saved.volume)
    ? Math.min(1, Math.max(0, saved.volume))
    : DEFAULT_SEFARIA_AUDIO_SETTINGS.volume;
  const validCloudVoice = SEFARIA_CLOUD_VOICES.some((v) => v.id === saved.defaultCloudVoice)
    ? String(saved.defaultCloudVoice)
    : DEFAULT_SEFARIA_AUDIO_SETTINGS.defaultCloudVoice;

  return {
    defaultSpeed: validSpeed,
    volume: rawVol,
    muted: typeof saved.muted === 'boolean' ? saved.muted : DEFAULT_SEFARIA_AUDIO_SETTINGS.muted,
    preferredLanguage:
      saved.preferredLanguage === 'ka' ||
      saved.preferredLanguage === 'he' ||
      saved.preferredLanguage === 'en'
        ? saved.preferredLanguage
        : 'auto',
    enginePreference:
      saved.enginePreference === 'cloud' || saved.enginePreference === 'local'
        ? saved.enginePreference
        : 'auto',
    defaultCloudVoice: validCloudVoice,
    defaultLocalVoiceURI:
      typeof saved.defaultLocalVoiceURI === 'string' ? saved.defaultLocalVoiceURI : '',
    voiceGender:
      saved.voiceGender === 'female' || saved.voiceGender === 'male' ? saved.voiceGender : 'any',
    autoContinue:
      typeof saved.autoContinue === 'boolean'
        ? saved.autoContinue
        : DEFAULT_SEFARIA_AUDIO_SETTINGS.autoContinue,
    highlightWord:
      typeof saved.highlightWord === 'boolean'
        ? saved.highlightWord
        : DEFAULT_SEFARIA_AUDIO_SETTINGS.highlightWord,
    highlightSentence:
      typeof saved.highlightSentence === 'boolean'
        ? saved.highlightSentence
        : DEFAULT_SEFARIA_AUDIO_SETTINGS.highlightSentence,
    autoScroll:
      typeof saved.autoScroll === 'boolean'
        ? saved.autoScroll
        : DEFAULT_SEFARIA_AUDIO_SETTINGS.autoScroll,
    backgroundPlayback:
      typeof saved.backgroundPlayback === 'boolean'
        ? saved.backgroundPlayback
        : DEFAULT_SEFARIA_AUDIO_SETTINGS.backgroundPlayback,
    audioQuality: saved.audioQuality === 'hd' ? 'hd' : 'standard',
    rememberPosition:
      typeof saved.rememberPosition === 'boolean'
        ? saved.rememberPosition
        : DEFAULT_SEFARIA_AUDIO_SETTINGS.rememberPosition,
  };
}

export function saveSefariaAudioSettings(settings: SefariaAudioSettings): void {
  writeJson(KEY_AUDIO_SETTINGS, settings);
}

export function loadSefariaAudioLastPosition(): SefariaAudioLastPosition | null {
  const saved = readJson<Partial<SefariaAudioLastPosition> | null>(KEY_AUDIO_LAST_POS, null);
  if (!saved || typeof saved.ref !== 'string' || !saved.ref.trim()) return null;
  return {
    ref: saved.ref,
    sectionRef: typeof saved.sectionRef === 'string' ? saved.sectionRef : saved.ref,
    passageId: typeof saved.passageId === 'string' ? saved.passageId : saved.ref,
    passageIndex: typeof saved.passageIndex === 'number' ? Math.max(0, saved.passageIndex) : 0,
    charOffset: typeof saved.charOffset === 'number' ? Math.max(0, saved.charOffset) : 0,
    elapsedSec: typeof saved.elapsedSec === 'number' ? Math.max(0, saved.elapsedSec) : 0,
    sourceChoice:
      saved.sourceChoice === 'ka' || saved.sourceChoice === 'en' ? saved.sourceChoice : 'original',
    readingMode:
      saved.readingMode === 'selected' ||
      saved.readingMode === 'paragraph' ||
      saved.readingMode === 'continuous'
        ? saved.readingMode
        : 'chapter',
    updatedAt: typeof saved.updatedAt === 'string' ? saved.updatedAt : '',
  };
}

export function saveSefariaAudioLastPosition(pos: SefariaAudioLastPosition | null): void {
  if (!pos) {
    writePreference(KEY_AUDIO_LAST_POS, '');
    return;
  }
  writeJson(KEY_AUDIO_LAST_POS, pos);
}
