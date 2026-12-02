// @ts-nocheck
import type { DafPageData, TalmudSentence } from '../types/talmud';
import type {
  ShasMatchMode,
  ShasSearchHistoryEntry,
  ShasSearchResponse,
  ShasSearchResultItem,
  ShasSectionCounts,
  ShasSectionFilter,
  ShasSnippetSegment,
} from '../types/shasSearch';
import { CURATED_DAPIM } from '../data/curatedDapim';
import { TRACTATES, toHebrewDafNumber } from '../data/tractates';
import { abbreviationSpan, normalizeHebrewWord, wordsMatch } from './dibburHamatchilMatcher';
import { tokenizeQuery } from './dafSearch';
import { getAllOfflineDafRecords } from './offlineTalmudStorage';

export const SHAS_SEARCH_SECTIONS: readonly ShasSectionFilter[] = [
  'mishnah',
  'gemara',
  'rashi',
  'tosafot',
];

export const SHAS_SECTION_LABELS: Record<
  ShasSectionFilter,
  { ka: string; he: string; domSectionId: string }
> = {
  mishnah: { ka: 'მიშნა', he: 'משנה', domSectionId: 'daf-section-mishnah' },
  gemara: { ka: 'გემარა', he: 'גמרא', domSectionId: 'daf-section-gemara' },
  rashi: { ka: 'რაში', he: 'רש״י', domSectionId: 'daf-section-rashi' },
  tosafot: { ka: 'თოსაფოთი', he: 'תוספות', domSectionId: 'daf-section-tosafot' },
};

const SHAS_HISTORY_STORAGE_KEY = 'talmud-shas-search-history-v1';
const MAX_SHAS_HISTORY = 10;

const FINALS_MAP: Record<string, string> = {
  'ך': 'כ',
  'ם': 'מ',
  'ן': 'נ',
  'ף': 'פ',
  'ץ': 'צ',
};

const MISHNAH_TO_BAVLI_OVERRIDES: Record<string, { tractateId: string; defaultDaf: string }> = {
  'Mishnah Berakhot': { tractateId: 'Berakhot', defaultDaf: '2a' },
  'Mishnah Shabbat': { tractateId: 'Shabbat', defaultDaf: '2a' },
  'Mishnah Eruvin': { tractateId: 'Eruvin', defaultDaf: '2a' },
  'Mishnah Pesachim': { tractateId: 'Pesachim', defaultDaf: '2a' },
  'Mishnah Yoma': { tractateId: 'Yoma', defaultDaf: '2a' },
  'Mishnah Sukkah': { tractateId: 'Sukkah', defaultDaf: '2a' },
  'Mishnah Beitzah': { tractateId: 'Beitzah', defaultDaf: '2a' },
  'Mishnah Rosh Hashanah': { tractateId: 'Rosh_Hashanah', defaultDaf: '2a' },
  'Mishnah Taanit': { tractateId: 'Taanit', defaultDaf: '2a' },
  'Mishnah Megillah': { tractateId: 'Megillah', defaultDaf: '2a' },
  'Mishnah Moed Katan': { tractateId: 'Moed_Katan', defaultDaf: '2a' },
  'Mishnah Chagigah': { tractateId: 'Chagigah', defaultDaf: '2a' },
  'Mishnah Yevamot': { tractateId: 'Yevamot', defaultDaf: '2a' },
  'Mishnah Ketubot': { tractateId: 'Ketubot', defaultDaf: '2a' },
  'Mishnah Nedarim': { tractateId: 'Nedarim', defaultDaf: '2a' },
  'Mishnah Nazir': { tractateId: 'Nazir', defaultDaf: '2a' },
  'Mishnah Sotah': { tractateId: 'Sotah', defaultDaf: '2a' },
  'Mishnah Gittin': { tractateId: 'Gittin', defaultDaf: '2a' },
  'Mishnah Kiddushin': { tractateId: 'Kiddushin', defaultDaf: '2a' },
  'Mishnah Bava Kamma': { tractateId: 'Bava_Kamma', defaultDaf: '2a' },
  'Mishnah Bava Metzia': { tractateId: 'Bava_Metzia', defaultDaf: '2a' },
  'Mishnah Bava Batra': { tractateId: 'Bava_Batra', defaultDaf: '2a' },
  'Mishnah Sanhedrin': { tractateId: 'Sanhedrin', defaultDaf: '2a' },
  'Mishnah Makkot': { tractateId: 'Makkot', defaultDaf: '2a' },
  'Mishnah Shevuot': { tractateId: 'Shevuot', defaultDaf: '2a' },
  'Mishnah Avodah Zarah': { tractateId: 'Avodah_Zarah', defaultDaf: '2a' },
  'Mishnah Horayot': { tractateId: 'Horayot', defaultDaf: '2a' },
  'Mishnah Zevachim': { tractateId: 'Zevachim', defaultDaf: '2a' },
  'Mishnah Menachot': { tractateId: 'Menachot', defaultDaf: '2a' },
  'Mishnah Chullin': { tractateId: 'Chullin', defaultDaf: '2a' },
  'Mishnah Bekhorot': { tractateId: 'Bekhorot', defaultDaf: '2a' },
  'Mishnah Arakhin': { tractateId: 'Arakhin', defaultDaf: '2a' },
  'Mishnah Temurah': { tractateId: 'Temurah', defaultDaf: '2a' },
  'Mishnah Keritot': { tractateId: 'Keritot', defaultDaf: '2a' },
  'Mishnah Meilah': { tractateId: 'Meilah', defaultDaf: '2a' },
  'Mishnah Tamid': { tractateId: 'Tamid', defaultDaf: '25b' },
  'Mishnah Niddah': { tractateId: 'Niddah', defaultDaf: '2a' },
};

const TRACTATE_NAME_VARIANTS: Record<string, string> = {
  "ta'anit": 'Taanit',
  taanit: 'Taanit',
  tannit: 'Taanit',
  berachot: 'Berakhot',
  berakhot: 'Berakhot',
  bava_kama: 'Bava_Kamma',
  'bava kamma': 'Bava_Kamma',
  'bava metzia': 'Bava_Metzia',
  'bava batra': 'Bava_Batra',
  'rosh hashanah': 'Rosh_Hashanah',
  'moed katan': 'Moed_Katan',
  'avodah zarah': 'Avodah_Zarah',
  'maaser sheni': 'Maaser_Sheni',
  bechorot: 'Bekhorot',
  bekhorot: 'Bekhorot',
  arachin: 'Arakhin',
  arakhin: 'Arakhin',
  pesachim: 'Pesachim',
  chagigah: 'Chagigah',
  chullin: 'Chullin',
  challah: 'Challah',
};

export function emptySectionCounts(): ShasSectionCounts {
  return { mishnah: 0, gemara: 0, rashi: 0, tosafot: 0 };
}

export function stripHebrewNikudAndPunct(input: string): string {
  return String(input || '')
    .replace(/[\u0591-\u05C7]/g, '')
    .replace(/[^\u05D0-\u05EA0-9a-zA-Zა-ჰ\s"'״׳]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function containsHebrewChars(text: string): boolean {
  return /[\u05D0-\u05EA]/.test(String(text || ''));
}

export function normalizeTractateIdFromSefariaTitle(rawTitle: string): (typeof TRACTATES)[number] | null {
  const cleaned = String(rawTitle || '')
    .replace(/^Rashi on\s+/i, '')
    .replace(/^Tosafot on\s+/i, '')
    .replace(/^Mishnah\s+/i, '')
    .trim();

  if (!cleaned) return null;
  const lower = cleaned.toLowerCase();
  const underscored = lower.replace(/\s+/g, '_');

  const directAlias = TRACTATE_NAME_VARIANTS[lower] || TRACTATE_NAME_VARIANTS[underscored];
  if (directAlias) {
    const found = TRACTATES.find((t) => t.id === directAlias);
    if (found) return found;
  }

  return (
    TRACTATES.find(
      (t) =>
        t.id.toLowerCase() === underscored ||
        t.id.toLowerCase() === lower ||
        t.nameEn.toLowerCase() === lower ||
        t.nameHe === cleaned
    ) || null
  );
}

export interface ParsedSefariaSearchId {
  tractateId: string;
  tractateNameHe: string;
  tractateNameKa: string;
  sederId: string;
  dafId: string;
  section: ShasSectionFilter;
  sefariaRef: string;
  refHe: string;
}

/**
 * Parses a Sefaria search-wrapper `_id` such as:
 * - "Rashi on Horayot 7b:9:3 (Vilna Edition [he])"
 * - "Tosafot on Yevamot 13b:5:1 (Vilna Edition [he])"
 * - "Taanit 2a:5 (Wikisource Talmud Bavli [he])"
 * - "Mishnah Berakhot 1:1 (Torat Emet 357 [he])"
 */
export function parseSefariaSearchId(
  rawId: string,
  hintSection?: ShasSectionFilter,
  plainText?: string
): ParsedSefariaSearchId | null {
  if (!rawId || typeof rawId !== 'string') return null;

  // Strip trailing " (Version Title [lang])"
  const withoutVersion = rawId.replace(/\s+\([^)]*\[[^\]]+\][^)]*\)\s*$/, '').trim();
  if (!withoutVersion) return null;

  let detectedSection: ShasSectionFilter = hintSection || 'gemara';
  const workPart = withoutVersion;

  if (/^Rashi on\s+/i.test(workPart)) {
    detectedSection = 'rashi';
  } else if (/^Tosafot on\s+/i.test(workPart)) {
    detectedSection = 'tosafot';
  } else if (/^Mishnah\s+/i.test(workPart)) {
    detectedSection = 'mishnah';
  }

  // Match pattern "<BookTitle> <DafOrChapter>(:<segment>)*"
  const dafMatch = workPart.match(/^(.*?)\s+(\d{1,3}[ab])(?::\d+)*$/i);
  if (dafMatch) {
    const bookName = dafMatch[1].trim();
    const rawDaf = dafMatch[2].toLowerCase();
    const tr = normalizeTractateIdFromSefariaTitle(bookName);
    if (!tr) return null;

    const dafNum = Math.max(2, Math.min(tr.lastDaf, parseInt(rawDaf, 10) || 2));
    const amud = rawDaf.endsWith('b') ? 'b' : 'a';
    const canonicalDaf = `${dafNum}${amud}`;

    // Distinguish Mishnah inside Bavli text when snippet begins with מתני׳ / משנה
    if (
      detectedSection === 'gemara' &&
      plainText &&
      /(?:^|\s)(?:מתני׳|מתני'|משנה)\s/.test(stripHebrewNikudAndPunct(plainText))
    ) {
      detectedSection = 'mishnah';
    }

    const heDaf = toHebrewDafNumber(dafNum);
    const heAmud = amud === 'b' ? 'ע״ב' : 'ע״א';
    const sectionHe = SHAS_SECTION_LABELS[detectedSection].he;

    return {
      tractateId: tr.id,
      tractateNameHe: tr.nameHe,
      tractateNameKa: tr.nameKa,
      sederId: tr.sederId,
      dafId: canonicalDaf,
      section: detectedSection,
      sefariaRef: workPart,
      refHe: `${tr.nameHe} דף ${heDaf} ${heAmud} · ${sectionHe}`,
    };
  }

  // Standalone Mishnah chapter:verse ref e.g. "Mishnah Berakhot 1:1"
  const mishnahMatch = workPart.match(/^(Mishnah\s+[^0-9]+?)\s+(\d+)(?::(\d+))?/i);
  if (mishnahMatch) {
    const bookTitle = mishnahMatch[1].trim();
    const mapped = MISHNAH_TO_BAVLI_OVERRIDES[bookTitle];
    const tr = mapped
      ? TRACTATES.find((t) => t.id === mapped.tractateId) || null
      : normalizeTractateIdFromSefariaTitle(bookTitle);

    if (!tr) return null;

    const chapterNum = Math.max(1, parseInt(mishnahMatch[2], 10) || 1);
    const approxDaf =
      chapterNum === 1
        ? mapped?.defaultDaf || '2a'
        : `${Math.max(2, Math.min(tr.lastDaf, Math.round(((chapterNum - 1) / Math.max(1, tr.chapters)) * tr.lastDaf) + 2))}a`;

    const dafNum = parseInt(approxDaf, 10) || 2;
    const amud = approxDaf.endsWith('b') ? 'ע״ב' : 'ע״א';

    return {
      tractateId: tr.id,
      tractateNameHe: tr.nameHe,
      tractateNameKa: tr.nameKa,
      sederId: tr.sederId,
      dafId: approxDaf,
      section: 'mishnah',
      sefariaRef: workPart,
      refHe: `${tr.nameHe} פרק ${chapterNum} (דף ${toHebrewDafNumber(dafNum)} ${amud}) · משנה`,
    };
  }

  return null;
}

function decodeBasicHtmlEntities(text: string): string {
  return text
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

/**
 * Safely converts Sefaria's ElasticSearch `<b>...</b>` highlight strings into structured text runs.
 * Strips every other HTML tag and returns pure strings (never uses raw HTML injection).
 */
export function parseHighlightSnippet(rawHtml: string): {
  segments: ShasSnippetSegment[];
  plainText: string;
  matchedPhrase: string;
} {
  const input = String(rawHtml || '');
  const segments: ShasSnippetSegment[] = [];
  const matchedParts: string[] = [];

  const boldRegex = /<b>([\s\S]*?)<\/b>/gi;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  const stripNonBoldTags = (s: string) =>
    decodeBasicHtmlEntities(s.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '));

  while ((match = boldRegex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      const before = stripNonBoldTags(input.slice(lastIndex, match.index));
      if (before) segments.push({ text: before, match: false });
    }
    const boldInner = stripNonBoldTags(match[1]).trim();
    if (boldInner) {
      segments.push({ text: boldInner, match: true });
      matchedParts.push(boldInner);
    }
    lastIndex = boldRegex.lastIndex;
  }

  if (lastIndex < input.length) {
    const tail = stripNonBoldTags(input.slice(lastIndex));
    if (tail) segments.push({ text: tail, match: false });
  }

  // Merge adjacent segments with identical match flag while preserving clean spacing
  const normalized: ShasSnippetSegment[] = [];
  for (const seg of segments) {
    if (!seg.text) continue;
    const prev = normalized[normalized.length - 1];
    if (prev && prev.match === seg.match) {
      prev.text = `${prev.text}${seg.text}`;
    } else {
      normalized.push({ ...seg });
    }
  }

  const plainText = normalized
    .map((s) => s.text)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();

  return {
    segments: normalized.length > 0 ? normalized : plainText ? [{ text: plainText, match: false }] : [],
    plainText,
    matchedPhrase: matchedParts.join(' ').trim() || plainText.split(' ').slice(0, 4).join(' '),
  };
}

function finalNorm(w: string): string {
  return w.replace(/[ךםןףץ]/g, (c) => FINALS_MAP[c] || c);
}

function sentenceMatchesQuery(
  sentence: TalmudSentence,
  query: string,
  matchMode: ShasMatchMode
): { matched: boolean; score: number; matchedPhrase: string; segments: ShasSnippetSegment[] } {
  const heRaw = [sentence.dibburHamatchil, sentence.hebrewText || sentence.hebrew]
    .filter(Boolean)
    .join(' ')
    .trim();
  const kaCombined = `${sentence.translationKa || ''} ${sentence.explanationKa || ''}`.trim();

  if (!heRaw && !kaCombined) {
    return { matched: false, score: 0, matchedPhrase: '', segments: [] };
  }

  const qTrim = query.trim();
  const qLower = qTrim.toLowerCase();
  const heNormFull = stripHebrewNikudAndPunct(heRaw);

  // Georgian / Latin query fallback against local translationKa / explanationKa
  if (!containsHebrewChars(qTrim)) {
    const qTokens = qLower.split(/\s+/).filter((t) => t.length >= 2);
    const kaLower = kaCombined.toLowerCase();
    if (qLower.length >= 2 && kaLower.includes(qLower)) {
      return {
        matched: true,
        score: 0.92,
        matchedPhrase: heRaw.split(' ').slice(0, 4).join(' '),
        segments: [{ text: heRaw.slice(0, 220), match: false }],
      };
    }
    if (
      matchMode === 'all-words' &&
      qTokens.length >= 2 &&
      qTokens.every((t) => kaLower.includes(t))
    ) {
      return {
        matched: true,
        score: 0.8,
        matchedPhrase: heRaw.split(' ').slice(0, 4).join(' '),
        segments: [{ text: heRaw.slice(0, 220), match: false }],
      };
    }
    return { matched: false, score: 0, matchedPhrase: '', segments: [] };
  }

  const qTokens = tokenizeQuery(qTrim);
  if (qTokens.length === 0) {
    return { matched: false, score: 0, matchedPhrase: '', segments: [] };
  }

  const heWordsRaw = heRaw.split(/\s+/).filter(Boolean);
  const heWordsNorm = heWordsRaw.map((w) => normalizeHebrewWord(w));

  // Exact contiguous phrase matching
  if (matchMode === 'exact') {
    const qPhraseNorm = qTokens.map((t) => normalizeHebrewWord(t)).join(' ');
    const joinedWords = heWordsNorm.join(' ');
    const idx = joinedWords.indexOf(qPhraseNorm);
    if (idx !== -1) {
      return buildSnippetFromWordMatches(heWordsRaw, qTokens, true, 1.0);
    }
    if (heNormFull.includes(stripHebrewNikudAndPunct(qTrim))) {
      return buildSnippetFromWordMatches(heWordsRaw, qTokens, true, 0.96);
    }
    return { matched: false, score: 0, matchedPhrase: '', segments: [] };
  }

  // All words anywhere in sentence (normalized)
  if (matchMode === 'all-words') {
    const allHit = qTokens.every((qt) => {
      const nq = finalNorm(normalizeHebrewWord(qt));
      return heWordsNorm.some((hw) => {
        const nhw = finalNorm(hw);
        return nhw === nq || (nq.length >= 3 && nhw.includes(nq));
      });
    });
    if (!allHit) return { matched: false, score: 0, matchedPhrase: '', segments: [] };
    return buildSnippetFromWordMatches(heWordsRaw, qTokens, false, 0.88);
  }

  // Prefix & Rabbinic abbreviation tolerant matching (reusing dibburHamatchilMatcher rules)
  const matchedIndices = new Set<number>();
  let totalQuality = 0;

  for (let qi = 0; qi < qTokens.length; qi++) {
    const qt = qTokens[qi];
    const nq = finalNorm(normalizeHebrewWord(qt));
    let foundToken = false;

    for (let wi = 0; wi < heWordsRaw.length; wi++) {
      const hw = heWordsRaw[wi];
      const nhw = finalNorm(normalizeHebrewWord(hw));

      if (nhw === nq || wordsMatch(qt, hw)) {
        matchedIndices.add(wi);
        totalQuality += 1;
        foundToken = true;
        break;
      }

      const abbrevSpan = abbreviationSpan(qt, heWordsRaw, wi);
      if (abbrevSpan > 0) {
        for (let k = wi; k < wi + abbrevSpan && k < heWordsRaw.length; k++) {
          matchedIndices.add(k);
        }
        totalQuality += 0.9;
        foundToken = true;
        break;
      }

      if (abbreviationSpan(hw, [qt], 0) > 0) {
        matchedIndices.add(wi);
        totalQuality += 0.9;
        foundToken = true;
        break;
      }

      // Prefix tolerance (ו/ה/ב/ל/מ/ש/כ/ד and word stem startsWith)
      if (nq.length >= 2) {
        const stem =
          nhw.length > nq.length && 'והבלמשכד'.includes(nhw[0]) ? nhw.slice(1) : nhw;
        if (nhw.startsWith(nq) || stem.startsWith(nq)) {
          matchedIndices.add(wi);
          totalQuality += 0.78;
          foundToken = true;
          break;
        }
      }
    }

    if (!foundToken) {
      return { matched: false, score: 0, matchedPhrase: '', segments: [] };
    }
  }

  return buildSnippetFromIndices(heWordsRaw, matchedIndices, totalQuality / qTokens.length);
}

function buildSnippetFromWordMatches(
  heWordsRaw: string[],
  qTokens: string[],
  preferPhrase: boolean,
  baseScore: number
): { matched: boolean; score: number; matchedPhrase: string; segments: ShasSnippetSegment[] } {
  const matchedIndices = new Set<number>();
  const qNorms = qTokens.map((t) => finalNorm(normalizeHebrewWord(t)));

  for (let i = 0; i < heWordsRaw.length; i++) {
    const hw = finalNorm(normalizeHebrewWord(heWordsRaw[i]));
    if (
      qNorms.some((nq) =>
        preferPhrase ? hw === nq || hw.includes(nq) : hw === nq || (nq.length >= 2 && hw.includes(nq))
      )
    ) {
      matchedIndices.add(i);
    }
  }

  return buildSnippetFromIndices(heWordsRaw, matchedIndices, baseScore);
}

function buildSnippetFromIndices(
  heWordsRaw: string[],
  matchedIndices: Set<number>,
  score: number
): { matched: boolean; score: number; matchedPhrase: string; segments: ShasSnippetSegment[] } {
  const sortedIdx = Array.from(matchedIndices).sort((a, b) => a - b);
  const firstIdx = sortedIdx.length > 0 ? sortedIdx[0] : 0;
  const start = Math.max(0, firstIdx - 6);
  const end = Math.min(heWordsRaw.length, Math.max(firstIdx + 14, (sortedIdx[sortedIdx.length - 1] ?? firstIdx) + 6));

  const segments: ShasSnippetSegment[] = [];
  if (start > 0) {
    segments.push({ text: '...', match: false });
  }
  for (let i = start; i < end; i++) {
    const isHit = matchedIndices.has(i);
    const wordText = i < end - 1 ? `${heWordsRaw[i]} ` : heWordsRaw[i];
    const prev = segments[segments.length - 1];
    if (prev && prev.match === isHit) {
      prev.text += wordText;
    } else {
      segments.push({ text: wordText, match: isHit });
    }
  }
  if (end < heWordsRaw.length) {
    segments.push({ text: ' ...', match: false });
  }

  const matchedWords = sortedIdx.map((idx) => heWordsRaw[idx]).filter(Boolean);
  const matchedPhrase =
    matchedWords.slice(0, 5).join(' ').trim() || heWordsRaw.slice(start, start + 4).join(' ');

  return {
    matched: true,
    score,
    matchedPhrase,
    segments,
  };
}

function searchDafRecord(
  dafData: DafPageData,
  query: string,
  origin: 'curated' | 'offline',
  sections: Set<ShasSectionFilter>,
  matchMode: ShasMatchMode,
  sederId: string,
  tractateId: string
): ShasSearchResultItem[] {
  const tr = TRACTATES.find((t) => t.id === dafData.tractateId);
  if (!tr) return [];
  if (sederId !== 'all' && tr.sederId !== sederId) return [];
  if (tractateId !== 'all' && tr.id !== tractateId) return [];

  const buckets: Array<{ section: ShasSectionFilter; list: TalmudSentence[] }> = [
    { section: 'mishnah', list: dafData.mishnah || [] },
    { section: 'gemara', list: dafData.gemara || [] },
    { section: 'rashi', list: dafData.rashi || [] },
    { section: 'tosafot', list: dafData.tosafot || [] },
  ];

  const dafNum = parseInt(dafData.dafId, 10) || 2;
  const heDaf = toHebrewDafNumber(dafNum);
  const heAmud = String(dafData.dafId || '').endsWith('b') ? 'ע״ב' : 'ע״א';

  const hits: ShasSearchResultItem[] = [];
  for (const bucket of buckets) {
    if (!sections.has(bucket.section)) continue;
    for (const sentence of bucket.list) {
      const m = sentenceMatchesQuery(sentence, query, matchMode);
      if (!m.matched) continue;
      const plainHe = [sentence.dibburHamatchil, sentence.hebrewText || sentence.hebrew]
        .filter(Boolean)
        .join(' ')
        .trim();
      hits.push({
        id: `${origin}:${tr.id}:${dafData.dafId}:${bucket.section}:${sentence.id}`,
        tractateId: tr.id,
        tractateNameHe: tr.nameHe,
        tractateNameKa: tr.nameKa,
        sederId: tr.sederId,
        dafId: dafData.dafId,
        section: bucket.section,
        refHe: `${tr.nameHe} דף ${heDaf} ${heAmud} · ${SHAS_SECTION_LABELS[bucket.section].he}`,
        sefariaRef:
          bucket.section === 'rashi'
            ? `Rashi on ${tr.nameEn} ${dafData.dafId}`
            : bucket.section === 'tosafot'
              ? `Tosafot on ${tr.nameEn} ${dafData.dafId}`
              : `${tr.nameEn} ${dafData.dafId}`,
        snippetSegments: m.segments,
        plainSnippetHe: plainHe.slice(0, 260),
        matchedPhraseHe: m.matchedPhrase,
        translationKa: sentence.translationKa || sentence.explanationKa || undefined,
        sourceOrigin: origin,
        score: m.score,
      });
    }
  }
  return hits;
}

export async function searchLocalAndOfflineDapim(params: {
  query: string;
  sections: ShasSectionFilter[];
  sederId: string;
  tractateId: string;
  matchMode: ShasMatchMode;
  currentDafData?: DafPageData | null;
}): Promise<ShasSearchResultItem[]> {
  const q = params.query.trim();
  if (q.length < 2) return [];

  const sectionSet = new Set<ShasSectionFilter>(
    params.sections.length > 0 ? params.sections : SHAS_SEARCH_SECTIONS
  );

  const collected: ShasSearchResultItem[] = [];
  const seenDafKeys = new Set<string>();

  if (params.currentDafData) {
    seenDafKeys.add(`${params.currentDafData.tractateId}:${params.currentDafData.dafId}`);
    collected.push(
      ...searchDafRecord(
        params.currentDafData,
        q,
        'curated',
        sectionSet,
        params.matchMode,
        params.sederId,
        params.tractateId
      )
    );
  }

  for (const [, dafData] of Object.entries(CURATED_DAPIM)) {
    if (!dafData) continue;
    const key = `${dafData.tractateId}:${dafData.dafId}`;
    if (seenDafKeys.has(key)) continue;
    seenDafKeys.add(key);
    collected.push(
      ...searchDafRecord(
        dafData,
        q,
        'curated',
        sectionSet,
        params.matchMode,
        params.sederId,
        params.tractateId
      )
    );
  }

  try {
    const offlineRecords = await getAllOfflineDafRecords();
    for (const rec of offlineRecords) {
      if (!rec?.dafData) continue;
      const key = `${rec.tractateId}:${rec.dafId}`;
      if (seenDafKeys.has(key)) continue;
      seenDafKeys.add(key);
      collected.push(
        ...searchDafRecord(
          rec.dafData,
          q,
          'offline',
          sectionSet,
          params.matchMode,
          params.sederId,
          params.tractateId
        )
      );
    }
  } catch {
    // IndexedDB unavailable in SSR or restricted mode
  }

  return collected.sort((a, b) => b.score - a.score);
}

/**
 * Deduplicates and merges remote Sefaria/AI hits with instant local/offline hits,
 * then computes clean per-section counters across all returned results.
 */
export function mergeAndRankShasResults(
  remote: ShasSearchResponse | null,
  localItems: ShasSearchResultItem[],
  activeSections: ShasSectionFilter[]
): ShasSearchResponse {
  const allowed = new Set<ShasSectionFilter>(
    activeSections.length > 0 ? activeSections : SHAS_SEARCH_SECTIONS
  );

  const dedupMap = new Map<string, ShasSearchResultItem>();

  const makeKey = (item: ShasSearchResultItem) => {
    const snippetKey = stripHebrewNikudAndPunct(item.plainSnippetHe).slice(0, 36);
    return `${item.section}|${item.tractateId}|${item.dafId}|${snippetKey}`;
  };

  const remoteItems = remote?.items || [];
  for (const item of remoteItems) {
    if (!allowed.has(item.section)) continue;
    const k = makeKey(item);
    if (!dedupMap.has(k)) {
      dedupMap.set(k, item);
    }
  }

  for (const local of localItems) {
    if (!allowed.has(local.section)) continue;
    const k = makeKey(local);
    const existing = dedupMap.get(k);
    if (!existing) {
      dedupMap.set(k, local);
    } else if (!existing.translationKa && local.translationKa) {
      // Enrich remote Sefaria hit with Georgian translation if available locally
      dedupMap.set(k, { ...existing, translationKa: local.translationKa });
    }
  }

  const merged = Array.from(dedupMap.values()).sort((a, b) => b.score - a.score);

  const countsBySection: ShasSectionCounts = remote?.countsBySection
    ? { ...remote.countsBySection }
    : emptySectionCounts();

  // Ensure local additions are never under-counted vs visible results
  const mergedLocalCounts = emptySectionCounts();
  for (const item of merged) {
    mergedLocalCounts[item.section] += 1;
  }
  for (const sec of SHAS_SEARCH_SECTIONS) {
    countsBySection[sec] = Math.max(countsBySection[sec] || 0, mergedLocalCounts[sec]);
  }

  const totalHits = Math.max(remote?.totalHits || 0, merged.length);

  return {
    items: merged,
    totalHits,
    countsBySection,
    hasMore: Boolean(remote?.hasMore),
    aiSuggestions: remote?.aiSuggestions,
    degradedOffline: Boolean(remote?.degradedOffline),
  };
}

export function readShasSearchHistory(): ShasSearchHistoryEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SHAS_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (x): x is ShasSearchHistoryEntry =>
          Boolean(x) && typeof x.query === 'string' && x.query.trim().length >= 2
      )
      .slice(0, MAX_SHAS_HISTORY);
  } catch {
    return [];
  }
}

export function recordShasSearchHistory(
  query: string,
  sections?: ShasSectionFilter[],
  matchMode?: ShasMatchMode
): ShasSearchHistoryEntry[] {
  const clean = query.trim();
  if (clean.length < 2) return readShasSearchHistory();
  const prev = readShasSearchHistory();
  const lower = clean.toLowerCase();
  const next: ShasSearchHistoryEntry[] = [
    { query: clean, sections, matchMode, timestamp: Date.now() },
    ...prev.filter((item) => item.query.toLowerCase() !== lower),
  ].slice(0, MAX_SHAS_HISTORY);

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SHAS_HISTORY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }
  return next;
}

export function clearShasSearchHistory(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SHAS_HISTORY_STORAGE_KEY);
  } catch {
    // ignore
  }
}
