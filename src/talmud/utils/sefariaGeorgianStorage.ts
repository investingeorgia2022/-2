// @ts-nocheck
import { readPreference, writePreference } from './appPreferences';

export type SefariaReadingMode = 'parallel' | 'stacked-auto' | 'hebrew-tap';
export type SefariaPaperTheme = 'light' | 'sepia' | 'dark';

export interface SefariaReaderSettings {
  readingMode: SefariaReadingMode;
  paperTheme: SefariaPaperTheme;
  fontScale: number; // 0.7 .. 2.4
  showNikud: boolean;
}

export interface SefariaBookmark {
  id: string;
  ref: string;
  bookTitle: string;
  heRef: string;
  excerptHe: string;
  note?: string;
  savedAt: string;
}

export interface SefariaHistoryEntry {
  ref: string;
  bookTitle: string;
  heRef: string;
  category?: string;
  visitedAt: string;
}

export interface SefariaSheetBlock {
  id: string;
  kind: 'source' | 'note';
  ref?: string;
  heRef?: string;
  sourceTitleKa?: string;
  hebrewText?: string;
  georgianText?: string;
  noteText?: string;
}

export interface SefariaSourceSheet {
  id: string;
  title: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  blocks: SefariaSheetBlock[];
}

const KEY_SETTINGS = 'sefaria_ka_settings_v1';
const KEY_BOOKMARKS = 'sefaria_ka_bookmarks_v1';
const KEY_HISTORY = 'sefaria_ka_history_v1';
const KEY_SHEETS = 'sefaria_ka_source_sheets_v1';
const KEY_TRANS_CACHE = 'sefaria_ka_trans_cache_v1';

export const DEFAULT_SEFARIA_SETTINGS: SefariaReaderSettings = {
  readingMode: 'parallel',
  paperTheme: 'light',
  fontScale: 1,
  showNikud: true,
};

export function formatShortTimestamp(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  return `${dd}.${mm}.${yyyy} ${hh}:${min}`;
}

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = readPreference(key, '');
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  try {
    writePreference(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

export function loadSefariaSettings(defaultDark: boolean): SefariaReaderSettings {
  const saved = safeReadJson<Partial<SefariaReaderSettings> | null>(KEY_SETTINGS, null);
  const base: SefariaReaderSettings = {
    ...DEFAULT_SEFARIA_SETTINGS,
    paperTheme: defaultDark ? 'dark' : 'light',
  };
  if (!saved || typeof saved !== 'object') return base;
  const mode =
    saved.readingMode === 'parallel' ||
    saved.readingMode === 'stacked-auto' ||
    saved.readingMode === 'hebrew-tap'
      ? saved.readingMode
      : base.readingMode;
  const theme =
    saved.paperTheme === 'light' || saved.paperTheme === 'sepia' || saved.paperTheme === 'dark'
      ? saved.paperTheme
      : base.paperTheme;
  const fontScale =
    typeof saved.fontScale === 'number' && Number.isFinite(saved.fontScale)
      ? Math.min(2.4, Math.max(0.7, saved.fontScale))
      : base.fontScale;
  return {
    readingMode: mode,
    paperTheme: theme,
    fontScale,
    showNikud: typeof saved.showNikud === 'boolean' ? saved.showNikud : true,
  };
}

export function saveSefariaSettings(settings: SefariaReaderSettings): void {
  safeWriteJson(KEY_SETTINGS, settings);
}

export function loadSefariaBookmarks(): SefariaBookmark[] {
  const list = safeReadJson<unknown>(KEY_BOOKMARKS, []);
  return Array.isArray(list) ? (list as SefariaBookmark[]) : [];
}

export function saveSefariaBookmarks(bookmarks: SefariaBookmark[]): void {
  safeWriteJson(KEY_BOOKMARKS, bookmarks.slice(0, 200));
}

export function loadSefariaHistory(): SefariaHistoryEntry[] {
  const list = safeReadJson<unknown>(KEY_HISTORY, []);
  return Array.isArray(list) ? (list as SefariaHistoryEntry[]) : [];
}

export function saveSefariaHistory(history: SefariaHistoryEntry[]): void {
  safeWriteJson(KEY_HISTORY, history.slice(0, 60));
}

export function loadSefariaSheets(): SefariaSourceSheet[] {
  const list = safeReadJson<unknown>(KEY_SHEETS, []);
  return Array.isArray(list) ? (list as SefariaSourceSheet[]) : [];
}

export function saveSefariaSheets(sheets: SefariaSourceSheet[]): void {
  safeWriteJson(KEY_SHEETS, sheets.slice(0, 80));
}

// Per-segment Georgian translation cache (persisted up to 350 entries)
let memoryTransCache: Record<string, string> | null = null;

function ensureTransCache(): Record<string, string> {
  if (!memoryTransCache) {
    const loaded = safeReadJson<Record<string, string>>(KEY_TRANS_CACHE, {});
    memoryTransCache = loaded && typeof loaded === 'object' ? { ...loaded } : {};
  }
  return memoryTransCache;
}

export function getCachedGeorgianTranslation(cacheKey: string): string | null {
  const cache = ensureTransCache();
  return cache[cacheKey] || null;
}

export function setCachedGeorgianTranslation(cacheKey: string, translationKa: string): void {
  if (!cacheKey || !translationKa.trim()) return;
  const cache = ensureTransCache();
  cache[cacheKey] = translationKa.trim();
  const keys = Object.keys(cache);
  if (keys.length > 350) {
    const trimmed: Record<string, string> = {};
    for (const k of keys.slice(keys.length - 300)) {
      trimmed[k] = cache[k];
    }
    memoryTransCache = trimmed;
  }
  safeWriteJson(KEY_TRANS_CACHE, memoryTransCache);
}

/** Format a Source Sheet as clean plain text for copying / sharing / printing. */
export function formatSourceSheetAsText(sheet: SefariaSourceSheet): string {
  const lines: string[] = [sheet.title];
  if (sheet.description.trim()) {
    lines.push(sheet.description.trim());
  }
  lines.push(`განახლდა: ${sheet.updatedAt}`);
  lines.push('────────────────────────────────');
  sheet.blocks.forEach((b, idx) => {
    if (b.kind === 'source') {
      lines.push(`\n${idx + 1}. ${b.sourceTitleKa || b.ref || 'წყარო'}${b.heRef ? ` (${b.heRef})` : ''}`);
      if (b.hebrewText) lines.push(b.hebrewText);
      if (b.georgianText) lines.push(b.georgianText);
    } else if (b.noteText) {
      lines.push(`\n[შენიშვნა ${idx + 1}]\n${b.noteText}`);
    }
  });
  return lines.join('\n').trim();
}
