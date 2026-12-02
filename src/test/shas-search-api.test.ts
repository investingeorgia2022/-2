// @ts-nocheck
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildSefariaFilterPath,
  executeShasSearch,
  expandAbbreviationOrPrefixes,
  fetchShasContextPreview,
  sanitizeShasSearchRequest,
} from '../server/shasSearch';

describe('server/shasSearch', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('sanitizes input parameters safely with valid bounds', () => {
    const sanitized = sanitizeShasSearchRequest({
      query: '  מאימתי מזכירין  ',
      sections: ['rashi', 'invalid-sec', 'tosafot'],
      sederId: 'moed',
      tractateId: 'Taanit',
      matchMode: 'exact',
      page: 999,
      pageSize: 500,
    });
    expect(sanitized.query).toBe('מאימתי מזכירין');
    expect(sanitized.sections).toEqual(['rashi', 'tosafot']);
    expect(sanitized.tractateId).toBe('Taanit');
    expect(sanitized.page).toBe(20);
    expect(sanitized.pageSize).toBe(40);
  });

  it('builds valid Sefaria path filters for Bavli, Mishnah, Rashi, and Tosafot', () => {
    expect(buildSefariaFilterPath('bavli', 'all', 'all')).toBe('Talmud/Bavli');
    expect(buildSefariaFilterPath('bavli', 'moed', 'Taanit')).toBe(
      'Talmud/Bavli/Seder Moed/Taanit'
    );
    expect(buildSefariaFilterPath('mishnah', 'zeraim', 'Berakhot')).toBe(
      'Mishnah/Seder Zeraim/Mishnah Berakhot'
    );
    expect(buildSefariaFilterPath('rashi', 'moed', 'Taanit')).toBe(
      'Talmud Commentary/Rishonim on Talmud/Rashi/Seder Moed/Rashi on Taanit'
    );
    expect(buildSefariaFilterPath('tosafot', 'nezikin', 'Bava_Kamma')).toBe(
      'Talmud Commentary/Rishonim on Talmud/Tosafot/Seder Nezikin/Tosafot on Bava Kamma'
    );
  });

  it('expands Talmudic abbreviations cleanly', () => {
    expect(expandAbbreviationOrPrefixes('ק"ש')).toBe('קריאת שמע');
    expect(expandAbbreviationOrPrefixes('ה״ג')).toBe('הכי גרסינן');
  });

  it('executes parallel Sefaria bucket queries, preserves filters, and reports offline degradation when unreachable', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
      const payload = JSON.parse(String(init?.body || '{}'));
      const path = payload.filters?.[0] || '';
      if (path.includes('Rashi')) {
        return new Response(
          JSON.stringify({
            hits: {
              total: { value: 4 },
              hits: [
                {
                  _id: 'Rashi on Taanit 2a:1:1 (Vilna Edition [he])',
                  _score: 14.5,
                  highlight: { naive_lemmatizer: ['<b>מאימתי</b> מזכירין בברכה שניה'] },
                },
              ],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(
        JSON.stringify({
          hits: {
            total: { value: 2 },
            hits: [
              {
                _id: "Ta'anit 2a:2 (Wikisource Talmud Bavli [he])",
                _score: 11.2,
                highlight: { naive_lemmatizer: ['תנא היכא קאי דקתני <b>מאימתי</b>'] },
              },
            ],
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    });

    const result = await executeShasSearch({
      query: 'מאימתי',
      sections: ['gemara', 'rashi'],
      sederId: 'moed',
      tractateId: 'Taanit',
      matchMode: 'all-words',
      page: 0,
      pageSize: 20,
    });

    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(result.degradedOffline).toBe(false);
    expect(result.items.length).toBe(2);
    expect(result.countsBySection.rashi).toBe(4);
    expect(result.countsBySection.gemara).toBe(2);

    // Simulate network failure cleanly
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network down'));
    const offlineResult = await executeShasSearch({
      query: 'מכאן ואילך',
      sections: ['gemara'],
      sederId: 'all',
      tractateId: 'all',
      matchMode: 'all-words',
    });
    expect(offlineResult.degradedOffline).toBe(true);
    expect(offlineResult.items).toEqual([]);
  });

  it('fetches context preview from Sefaria texts endpoint cleanly', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          ref: 'Rashi on Taanit 2a:1:1',
          heRef: 'רש״י על תענית ב׳ א:א׳:א׳',
          he: ['<b>מאימתי מזכירין</b> בברכה שניה של תפילה'],
          text: ['From when do we mention the might of rains'],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const preview = await fetchShasContextPreview('Rashi on Taanit 2a:1:1');
    expect(preview).not.toBeNull();
    expect(preview?.referenceHe).toBe('רש״י על תענית ב׳ א:א׳:א׳');
    expect(preview?.hebrewParagraphs[0]).toBe('מאימתי מזכירין בברכה שניה של תפילה');
    expect(preview?.englishParagraphs?.[0]).toContain('might of rains');
  });
});
