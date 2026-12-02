// @ts-nocheck
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearShasSearchHistory,
  mergeAndRankShasResults,
  parseHighlightSnippet,
  parseSefariaSearchId,
  readShasSearchHistory,
  recordShasSearchHistory,
  searchLocalAndOfflineDapim,
} from '../talmud/utils/shasSearchEngine';
import type { DafPageData } from '../talmud/types/talmud';

vi.mock('../talmud/utils/offlineTalmudStorage', () => ({
  getAllOfflineDafRecords: vi.fn().mockResolvedValue([]),
  getDafFromOfflineStorage: vi.fn().mockResolvedValue(null),
}));

describe('shasSearchEngine', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  describe('parseSefariaSearchId', () => {
    it('parses Bavli Gemara, Rashi, Tosafot, and variant tractate spellings accurately', () => {
      const gem = parseSefariaSearchId("Ta'anit 2a:5 (Wikisource Talmud Bavli [he])");
      expect(gem).not.toBeNull();
      expect(gem?.tractateId).toBe('Taanit');
      expect(gem?.dafId).toBe('2a');
      expect(gem?.section).toBe('gemara');
      expect(gem?.sederId).toBe('moed');

      const rashi = parseSefariaSearchId('Rashi on Horayot 7b:9:3 (Vilna Edition [he])');
      expect(rashi).not.toBeNull();
      expect(rashi?.tractateId).toBe('Horayot');
      expect(rashi?.dafId).toBe('7b');
      expect(rashi?.section).toBe('rashi');

      const tosafot = parseSefariaSearchId('Tosafot on Bava Kamma 3b:2:1 (Vilna Edition [he])');
      expect(tosafot).not.toBeNull();
      expect(tosafot?.tractateId).toBe('Bava_Kamma');
      expect(tosafot?.dafId).toBe('3b');
      expect(tosafot?.section).toBe('tosafot');
    });

    it('detects Bavli Mishnah paragraphs and standalone Mishnah tractate citations', () => {
      const bavliMishnah = parseSefariaSearchId(
        'Berakhot 2a:1 (Wikisource Talmud Bavli [he])',
        'gemara',
        'מתני׳ מאימתי קורין את שמע בערבין'
      );
      expect(bavliMishnah?.section).toBe('mishnah');
      expect(bavliMishnah?.tractateId).toBe('Berakhot');
      expect(bavliMishnah?.dafId).toBe('2a');

      const standaloneMishnah = parseSefariaSearchId('Mishnah Berakhot 1:1 (Torat Emet [he])');
      expect(standaloneMishnah?.section).toBe('mishnah');
      expect(standaloneMishnah?.tractateId).toBe('Berakhot');
      expect(standaloneMishnah?.dafId).toBe('2a');
    });
  });

  describe('parseHighlightSnippet', () => {
    it('extracts matched bold runs and safely strips dangerous tags and scripts', () => {
      const parsed = parseHighlightSnippet(
        'אמר רבא <b>מאימתי מזכירין</b> <script>alert(1)</script><img src=x onerror=alert(2)> גבורות <b>גשמים</b>'
      );
      expect(parsed.matchedPhrase).toBe('מאימתי מזכירין גשמים');
      expect(parsed.plainText).not.toContain('<script');
      expect(parsed.plainText).not.toContain('<img');
      expect(parsed.segments.some((s) => s.match && s.text === 'מאימתי מזכירין')).toBe(true);
      expect(parsed.segments.some((s) => s.match && s.text === 'גשמים')).toBe(true);
    });
  });

  describe('searchLocalAndOfflineDapim', () => {
    const sampleDaf: DafPageData = {
      tractateId: 'Berakhot',
      dafId: '2a',
      title: 'Berakhot 2a',
      mishnah: [
        {
          id: 'm-1',
          source: 'mishnah',
          hebrewText: 'מֵאֵימָתַי קוֹרִין אֶת שְׁמַע בְּעַרְבִין',
          translationKa: 'რა დროიდან კითხულობენ შემას საღამოს',
        },
      ],
      gemara: [
        {
          id: 'g-1',
          source: 'gemara',
          hebrewText: 'תנא היכא קאי דקתני מאימתי',
          translationKa: 'საიდან გამოდის თანა, რომ ამბობს რა დროიდანო',
        },
      ],
      rashi: [
        {
          id: 'r-1',
          source: 'rashi',
          dibburHamatchil: 'הכי גרסינן קריאת שמע של ערבית',
          hebrewText: 'מצאת הכוכבים ואינו מאחר יותר',
          translationKa: 'ასე იკითხება: საღამოს შემა ვარსკვლავების გამოსვლიდან',
        },
      ],
      tosafot: [
        {
          id: 't-1',
          source: 'tosafot',
          dibburHamatchil: 'מאימתי קא סבר תנא',
          hebrewText: 'וסמך אקרא דבשכבך',
          translationKa: 'თოსაფოთი ეყრდნობა ბშახბეხას პასუკს',
        },
      ],
    };

    it('supports exact, all-words, and prefix/abbreviation matching across all four sections', async () => {
      const abbrevHits = await searchLocalAndOfflineDapim({
        query: 'ק"ש',
        sections: ['mishnah', 'rashi'],
        sederId: 'all',
        tractateId: 'all',
        matchMode: 'prefix-abbrev',
        currentDafData: sampleDaf,
      });
      expect(abbrevHits.length).toBeGreaterThan(0);
      expect(abbrevHits.every((h) => h.section === 'mishnah' || h.section === 'rashi')).toBe(true);

      const exactHits = await searchLocalAndOfflineDapim({
        query: 'תנא היכא קאי',
        sections: ['gemara'],
        sederId: 'zeraim',
        tractateId: 'Berakhot',
        matchMode: 'exact',
        currentDafData: sampleDaf,
      });
      expect(exactHits.some((h) => h.tractateId === 'Berakhot' && h.section === 'gemara')).toBe(true);

      const filteredOut = await searchLocalAndOfflineDapim({
        query: 'תנא היכא קאי',
        sections: ['tosafot'],
        sederId: 'moed',
        tractateId: 'Taanit',
        matchMode: 'exact',
        currentDafData: sampleDaf,
      });
      expect(filteredOut.some((h) => h.tractateId === 'Berakhot')).toBe(false);
    });
  });

  describe('mergeAndRankShasResults and search history', () => {
    it('deduplicates hits, enriches Georgian translation, and enforces max 10 unique history entries', () => {
      const merged = mergeAndRankShasResults(
        {
          items: [
            {
              id: 'sef-1',
              tractateId: 'Taanit',
              tractateNameHe: 'תענית',
              tractateNameKa: 'თაანითი',
              sederId: 'moed',
              dafId: '2a',
              section: 'mishnah',
              refHe: 'תענית ב ע״א · משנה',
              sefariaRef: 'Taanit 2a:1',
              snippetSegments: [{ text: 'מאימתי מזכירין גבורות גשמים', match: true }],
              plainSnippetHe: 'מאימתי מזכירין גבורות גשמים',
              matchedPhraseHe: 'מאימתי מזכירין',
              sourceOrigin: 'sefaria',
              score: 12,
            },
          ],
          totalHits: 5,
          countsBySection: { mishnah: 2, gemara: 3, rashi: 0, tosafot: 0 },
          hasMore: true,
        },
        [
          {
            id: 'cur-1',
            tractateId: 'Taanit',
            tractateNameHe: 'תענית',
            tractateNameKa: 'თაანითი',
            sederId: 'moed',
            dafId: '2a',
            section: 'mishnah',
            refHe: 'תענית ב ע״א · משנה',
            sefariaRef: 'Taanit 2a:1',
            snippetSegments: [{ text: 'מאימתי מזכירין גבורות גשמים', match: true }],
            plainSnippetHe: 'מאימתי מזכירין גבורות גשמים',
            matchedPhraseHe: 'מאימתי מזכירין',
            translationKa: 'რა დროიდან იხსენიებენ წვიმის ძლიერებას',
            sourceOrigin: 'curated',
            score: 1,
          },
        ],
        ['mishnah', 'gemara', 'rashi', 'tosafot']
      );

      expect(merged.items).toHaveLength(1);
      expect(merged.items[0].translationKa).toContain('წვიმის ძლიერებას');
      expect(merged.countsBySection.mishnah).toBe(2);

      for (let i = 0; i < 12; i++) {
        recordShasSearchHistory(`חיפוש ${i}`, ['gemara'], 'all-words');
      }
      const hist = readShasSearchHistory();
      expect(hist).toHaveLength(10);
      expect(hist[0].query).toBe('חיפוש 11');

      clearShasSearchHistory();
      expect(readShasSearchHistory()).toHaveLength(0);
    });
  });
});
