// @ts-nocheck
import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ALL_CRYSTAL_SHORTCUT_ORBS,
  DEFAULT_ACTIVE_ORB_IDS,
} from '../talmud/components/CrystalGlobeHelpers';
import {
  REALM_COLUMN_CONFIGS,
  SACRED_REALMS,
} from '../talmud/data/tanakhAndHalakhaData';
import {
  cleanSefariaText,
  FALLBACK_SEFARIA_CATALOG,
  flattenSefariaCatalog,
  hasGeorgianScript,
  localizeBookTitleKa,
  localizeCategoryKa,
  localizeRefKa,
  localizeSectionLabelKa,
  matchesCatalogBookGeorgian,
  parseSearchSnippetParts,
  resolveGeorgianBookRefQuery,
  SEFARIA_TOP_CATEGORIES,
  stripHebrewNikud,
} from '../talmud/utils/sefariaGeorgianCatalog';
import {
  normalizeGeorgianJewishTerms,
  transliterateHebrewToGeorgian,
} from '../talmud/utils/georgianTranslator';
import {
  formatSourceSheetAsText,
  loadSefariaBookmarks,
  loadSefariaHistory,
  loadSefariaSettings,
  loadSefariaSheets,
} from '../talmud/utils/sefariaGeorgianStorage';

const apiMocks = vi.hoisted(() => ({
  fetchSefariaCatalog: vi.fn(),
  fetchSefariaBookToc: vi.fn(),
  fetchSefariaText: vi.fn(),
  fetchSefariaLinks: vi.fn(),
  searchSefariaLibrary: vi.fn(),
  translateSefariaSegmentKa: vi.fn(),
}));

vi.mock('../talmud/utils/sefariaGeorgianApi', () => ({
  fetchSefariaCatalog: apiMocks.fetchSefariaCatalog,
  fetchSefariaBookToc: apiMocks.fetchSefariaBookToc,
  fetchSefariaText: apiMocks.fetchSefariaText,
  fetchSefariaLinks: apiMocks.fetchSefariaLinks,
  searchSefariaLibrary: apiMocks.searchSefariaLibrary,
  translateSefariaSegmentKa: apiMocks.translateSefariaSegmentKa,
}));

import { SefariaGeorgiaView } from '../talmud/components/SefariaGeorgiaView';

const MOCK_GENESIS_TOC = {
  title: 'Genesis',
  titleKa: 'ბერეშითი (დაბადება)',
  heTitle: 'בראשית',
  categories: ['Tanakh', 'Torah'],
  descriptionHe: 'ספר בראשית',
  descriptionEn: 'The Book of Genesis narrates the creation of the world.',
  sectionLabelKa: 'თავები (פרקים)',
  isTalmud: false,
  sections: [
    { label: '1', heLabel: 'א', ref: 'Genesis 1' },
    { label: '2', heLabel: 'ב', ref: 'Genesis 2' },
  ],
  parashiyot: [
    { label: 'ბერეშითი', heLabel: 'בראשית', ref: 'Genesis 1:1-6:8', rangeLabel: '1:1–6:8' },
    { label: 'ნოახი', heLabel: 'נח', ref: 'Genesis 6:9-11:32', rangeLabel: '6:9–11:32' },
  ],
};

const MOCK_GENESIS_PAGE = {
  ref: 'Genesis 1',
  sectionRef: 'Genesis 1',
  heRef: 'בראשית א׳',
  book: 'Genesis',
  bookTitleKa: 'ბერეშითი (დაბადება)',
  heTitle: 'בראשית',
  categories: ['Tanakh', 'Torah'],
  next: 'Genesis 2',
  prev: null,
  segments: [
    {
      index: 0,
      segmentNumber: 1,
      ref: 'Genesis 1:1',
      heRef: 'בראשית א׳:א׳',
      hebrewText: 'בְּרֵאשִׁית בָּרָא אֱלֹהִים אֵת הַשָּׁמַיִם וְאֵת הָאָרֶץ',
      englishText: 'When God began to create heaven and earth',
    },
    {
      index: 1,
      segmentNumber: 2,
      ref: 'Genesis 1:2',
      heRef: 'בראשית א׳:ב׳',
      hebrewText: 'וְהָאָרֶץ הָיְתָה תֹהוּ וָבֹהוּ',
      englishText: 'the earth being unformed and void',
    },
  ],
};

const MOCK_GENESIS_LINKS = [
  {
    id: 'Rashi on Genesis 1:1:1::0',
    ref: 'Rashi on Genesis 1:1:1',
    sourceRef: 'Rashi on Genesis 1:1:1',
    heRef: 'רש"י על בראשית א׳:א׳',
    category: 'Commentary',
    categoryKa: 'კომენტარები',
    commentatorEn: 'Rashi',
    commentatorHe: 'רש"י',
    commentatorKa: 'რაში',
    hebrewText: 'אמר רבי יצחק לא היה צריך להתחיל את התורה אלא מהחודש הזה לכם',
    englishText: 'Rabbi Isaac said: The Torah should have begun with this month',
  },
  {
    id: 'Ramban on Genesis 1:1:1::1',
    ref: 'Ramban on Genesis 1:1:1',
    sourceRef: 'Ramban on Genesis 1:1:1',
    heRef: 'רמב"ן על בראשית א׳:א׳',
    category: 'Commentary',
    categoryKa: 'კომენტარები',
    commentatorEn: 'Ramban',
    commentatorHe: 'רמב"ן',
    commentatorKa: 'რამბანი',
    hebrewText: 'בראשית ברא אלהים - יש לפרש על דרך הפשט',
    englishText: 'In the beginning God created — explained according to plain sense',
  },
  {
    id: 'Berakhot 32a:4::2',
    ref: 'Berakhot 32a:4',
    sourceRef: 'Berakhot 32a:4',
    heRef: 'ברכות ל״ב א',
    category: 'Talmud',
    categoryKa: 'თალმუდი',
    commentatorEn: 'Berakhot',
    commentatorHe: 'ברכות',
    commentatorKa: 'ბერახოთი',
    hebrewText: 'אמר רבי אלעזר מיום שחרב בית המקדש',
    englishText: 'Rabbi Elazar said...',
  },
];

describe('Sefaria Georgia analog', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    apiMocks.fetchSefariaCatalog.mockResolvedValue(FALLBACK_SEFARIA_CATALOG);
    apiMocks.fetchSefariaBookToc.mockResolvedValue(MOCK_GENESIS_TOC);
    apiMocks.fetchSefariaText.mockResolvedValue(MOCK_GENESIS_PAGE);
    apiMocks.fetchSefariaLinks.mockResolvedValue(MOCK_GENESIS_LINKS);
    apiMocks.searchSefariaLibrary.mockResolvedValue({
      total: 1,
      hits: [
        {
          ref: 'Genesis 1:1',
          heRef: 'בראשית א׳:א׳',
          categories: ['Tanakh', 'Torah'],
          snippet: '<b>בראשית</b> ברא אלהים את השמים ואת הארץ',
          versionTitle: 'Tanach with Text Only',
        },
      ],
    });
    apiMocks.translateSefariaSegmentKa.mockImplementation(async (ref: string) => {
      if (ref === 'Genesis 1:1') return 'თავდაპირველად შექმნა ღმერთმა ცა და მიწა.';
      if (ref === 'Genesis 1:2') return 'და მიწა იყო უსახო და უდაბური.';
      if (ref.startsWith('Rashi')) return 'რაბი იცხაკმა თქვა: თორა ამ თვით უნდა დაწყებულიყო.';
      return `ქართული თარგმანი: ${ref}`;
    });
  });

  it('registers the Sefaria Georgia orb on the crystal globe and sacred realms', () => {
    const orb = ALL_CRYSTAL_SHORTCUT_ORBS.find((o) => o.id === 'sefaria-ka');
    expect(orb).toBeDefined();
    expect(orb?.mainKa).toBe('სეფარია');
    expect(orb?.badgeHe).toBe('ספריא');
    expect(DEFAULT_ACTIVE_ORB_IDS).toContain('sefaria-ka');

    const realm = SACRED_REALMS.find((r) => r.id === 'sefaria-ka');
    expect(realm).toBeDefined();
    expect(REALM_COLUMN_CONFIGS['sefaria-ka']).toBeDefined();
  });

  it('sanitizes Sefaria HTML, strips nikud, localizes names, and formats source sheets', () => {
    expect(cleanSefariaText('<b>בראשית</b>&nbsp;ברא <i>אלהים</i><br/>הארץ')).toBe(
      'בראשית ברא אלהים\nהארץ'
    );
    expect(stripHebrewNikud('בְּרֵאשִׁית')).toBe('בראשית');
    expect(localizeCategoryKa('Tanakh')).toBe('თანახი');
    expect(localizeBookTitleKa('Genesis')).toBe('ბერეშითი (დაბადება)');

    const parts = parseSearchSnippetParts('<b>בראשית</b> ברא אלהים');
    expect(parts).toEqual([
      { text: 'בראשית', highlighted: true },
      { text: ' ברא אלהים', highlighted: false },
    ]);

    const exported = formatSourceSheetAsText({
      id: 's1',
      title: 'შესაქმის გაკვეთილი',
      description: 'პირველი თავი',
      createdAt: '01.01 10:00',
      updatedAt: '01.01 10:05',
      blocks: [
        {
          id: 'b1',
          kind: 'source',
          ref: 'Genesis 1:1',
          heRef: 'בראשית א׳:א׳',
          sourceTitleKa: 'დაბადება 1:1',
          hebrewText: 'בראשית ברא אלהים',
          georgianText: 'თავდაპირველად შექმნა ღმერთმა',
        },
        {
          id: 'b2',
          kind: 'note',
          noteText: 'ჩემი კომენტარი',
        },
      ],
    });
    expect(exported).toContain('შესაქმის გაკვეთილი');
    expect(exported).toContain('בראשית ברא אלהים');
    expect(exported).toContain('ჩემი კომენტარი');
  });

  it('browses all 14 Sefaria categories, opens book TOC, reads verses, and switches all 3 reading modes', async () => {
    render(
      <SefariaGeorgiaView
        isDark={false}
        onBackToGlobe={vi.fn()}
        onOpenMainMenu={vi.fn()}
      />
    );

    // All 14 top-level Sefaria categories render in Georgian
    expect(SEFARIA_TOP_CATEGORIES).toHaveLength(14);
    expect(screen.getByText('თანახი')).toBeInTheDocument();
    expect(screen.getByText('მიშნა')).toBeInTheDocument();
    expect(screen.getByText('კაბალა')).toBeInTheDocument();

    // Drill down: Tanakh -> Torah -> Genesis -> Chapter 1
    fireEvent.click(screen.getByRole('button', { name: /თანახი/i }));
    fireEvent.click(screen.getByRole('button', { name: /თორა/i }));
    fireEvent.click(screen.getByRole('button', { name: /ბერეშითი/i }));

    await waitFor(() => {
      expect(apiMocks.fetchSefariaBookToc).toHaveBeenCalledWith('Genesis');
    });

    // Click chapter 1 in Book TOC
    const ch1Btn = await screen.findByRole('button', { name: /^1\b/i });
    fireEvent.click(ch1Btn);

    await waitFor(() => {
      expect(apiMocks.fetchSefariaText).toHaveBeenCalledWith('Genesis 1');
    });

    // Verify Hebrew verse renders and history recorded
    expect(
      await screen.findByText(/בְּרֵאשִׁית בָּרָא אֱלֹהִים/)
    ).toBeInTheDocument();
    expect(loadSefariaHistory().some((h) => h.ref === 'Genesis 1')).toBe(true);

    // Default Mode 1 ('parallel'): click on-demand translate button for verse 1
    const readerEl = document.querySelector('[data-sefaria-reading-mode]');
    expect(readerEl?.getAttribute('data-sefaria-reading-mode')).toBe('parallel');

    const translateButtons = screen.getAllByRole('button', { name: /^თარგმნე$/i });
    fireEvent.click(translateButtons[0]);

    expect(
      await screen.findByText('თავდაპირველად შექმნა ღმერთმა ცა და მიწა.')
    ).toBeInTheDocument();

    // Open "აა" Settings Popover and switch to Mode 2 ('stacked-auto')
    fireEvent.click(screen.getByRole('button', { name: /კითხვის და თარგმანის პარამეტრები/i }));
    const popover = screen.getByRole('dialog', { name: /წამკითხველის პარამეტრები/i });
    fireEvent.click(within(popover).getByRole('button', { name: /2\. ავტომატური ქართული/i }));

    expect(
      document.querySelector('[data-sefaria-reading-mode]')?.getAttribute('data-sefaria-reading-mode')
    ).toBe('stacked-auto');
    expect(loadSefariaSettings(false).readingMode).toBe('stacked-auto');

    // Mode 2 automatically translates remaining verse 2 in the background
    expect(
      await screen.findByText('და მიწა იყო უსახო და უდაბური.')
    ).toBeInTheDocument();

    // Switch to Mode 3 ('hebrew-tap')
    fireEvent.click(within(popover).getByRole('button', { name: /3\. სუფთა ებრაული/i }));
    expect(
      document.querySelector('[data-sefaria-reading-mode]')?.getAttribute('data-sefaria-reading-mode')
    ).toBe('hebrew-tap');
    expect(loadSefariaSettings(false).readingMode).toBe('hebrew-tap');
  });

  it('opens Connections sidebar on line tap, drills into Rashi, translates commentary, bookmarks, and creates a Source Sheet', async () => {
    render(
      <SefariaGeorgiaView
        isDark={false}
        onBackToGlobe={vi.fn()}
        onOpenMainMenu={vi.fn()}
      />
    );

    // Open Genesis 1 quickly via catalog
    fireEvent.click(screen.getByRole('button', { name: /თანახი/i }));
    fireEvent.click(screen.getByRole('button', { name: /თორა/i }));
    fireEvent.click(screen.getByRole('button', { name: /ბერეშითი/i }));
    fireEvent.click(await screen.findByRole('button', { name: /^1\b/i }));

    // Tap verse 1 to open Connections panel
    const verse1 = await screen.findByText(/בְּרֵאשִׁית בָּרָא אֱלֹהִים/);
    fireEvent.click(verse1);

    await waitFor(() => {
      expect(apiMocks.fetchSefariaLinks).toHaveBeenCalledWith('Genesis 1:1');
    });

    const connections = await screen.findByLabelText('კავშირები და კომენტარები');
    expect(connections).toBeInTheDocument();

    // Drill into Commentaries category
    const commentaryLabel = await within(connections).findByText('კომენტარები');
    fireEvent.click(commentaryLabel.closest('button')!);

    // Filter by Rashi and translate Rashi's commentary
    const rashiBtn = within(connections).getByRole('button', { name: /რაში/i });
    fireEvent.click(rashiBtn);
    expect(
      within(connections).getByText(/אמר רבי יצחק לא היה צריך להתחיל/)
    ).toBeInTheDocument();

    const translateRashiBtn = within(connections).getByRole('button', {
      name: /^თარგმნე$/i,
    });
    fireEvent.click(translateRashiBtn);

    expect(
      await within(connections).findByText(
        'რაბი იცხაკმა თქვა: თორა ამ თვით უნდა დაწყებულიყო.'
      )
    ).toBeInTheDocument();

    // Toggle bookmark on verse 1
    fireEvent.click(within(connections).getByRole('button', { name: /^სანიშნე$/i }));
    expect(loadSefariaBookmarks().some((b) => b.ref === 'Genesis 1:1')).toBe(true);

    // Add verse 1 to a new Source Sheet
    const addToSheetButtons = within(connections).getAllByRole('button', { name: /^ფურცელში$/i });
    fireEvent.click(addToSheetButtons[0]);
    const sheetInput = within(connections).getByPlaceholderText('ახალი ფურცლის სათაური...');
    fireEvent.change(sheetInput, { target: { value: 'ბერეშითის გაკვეთილი' } });
    fireEvent.click(within(connections).getByRole('button', { name: /^შექმნა$/i }));

    expect(loadSefariaSheets()).toHaveLength(1);
    expect(loadSefariaSheets()[0].title).toBe('ბერეშითის გაკვეთილი');
    expect(loadSefariaSheets()[0].blocks).toHaveLength(1);

    // Navigate to Source Sheets tab ("ფურცლები") and add a freeform note block
    fireEvent.click(screen.getByRole('button', { name: 'ფურცლები' }));
    fireEvent.click(screen.getByRole('button', { name: /ბერეშითის გაკვეთილი/i }));

    const noteTextarea = screen.getByPlaceholderText(/დაწერეთ კომენტარი/i);
    fireEvent.change(noteTextarea, { target: { value: 'შესავალი კომენტარი ბერეშითზე' } });
    fireEvent.click(screen.getByRole('button', { name: /შენიშვნის დამატება/i }));

    expect(screen.getByText('შესავალი კომენტარი ბერეშითზე')).toBeInTheDocument();
    expect(loadSefariaSheets()[0].blocks).toHaveLength(2);

    // Navigate to Saved tab ("სანიშნეები") and verify bookmark + history render in Georgian/Hebrew without English
    fireEvent.click(screen.getByRole('button', { name: 'სანიშნეები' }));
    const bmCard = document.querySelector('[data-sefaria-bookmark-card="true"]') as HTMLElement;
    expect(bmCard).not.toBeNull();
    expect(bmCard.textContent).toContain('ბერეშითი (დაბადება) · 1:1');
    expect(bmCard.textContent).not.toMatch(/[A-Za-z]/);
    expect(screen.getByText(/בְּרֵאשִׁית בָּרָא אֱלֹהִים/)).toBeInTheDocument();

    // Switch to History sub-tab
    fireEvent.click(screen.getByRole('button', { name: /კითხვის ისტორია/i }));
    expect(screen.getByText('ბერეშითი (დაბადება)')).toBeInTheDocument();
    expect(screen.getByText('בראשית א׳')).toBeInTheDocument();
    expect(screen.queryByText(/Genesis 1/)).not.toBeInTheDocument();
  });

  it('supports global library search with instant catalog match and highlighted full-text results', async () => {
    render(
      <SefariaGeorgiaView
        isDark={false}
        onBackToGlobe={vi.fn()}
        onOpenMainMenu={vi.fn()}
      />
    );

    const nav = screen.getByRole('navigation', { name: 'სეფარიას ნავიგაცია' });
    fireEvent.click(within(nav).getByRole('button', { name: 'ძიება' }));

    const searchInput = screen.getByPlaceholderText(
      /ებრაული ფრაზა, ტერმინი ან წიგნის სათაური/i
    );
    fireEvent.change(searchInput, { target: { value: 'בראשית' } });

    // Instant matching catalog book appears before submit
    expect(screen.getByText(/წიგნები კატალოგში/i)).toBeInTheDocument();

    // Submit full-text search
    fireEvent.submit(searchInput.closest('form')!);

    await waitFor(() => {
      expect(apiMocks.searchSefariaLibrary).toHaveBeenCalledWith('בראשית', [], 20, 0);
    });

    const hitCard = await waitFor(() => {
      const el = document.querySelector('[data-sefaria-search-hit="true"]');
      expect(el).not.toBeNull();
      return el as HTMLElement;
    });

    // Zero English ref leaked on hit card
    expect(hitCard.textContent).toContain('ბერეშითი (დაბადება) · 1:1');
    expect(hitCard.textContent).not.toMatch(/[A-Za-z]/);

    // Highlighted snippet rendered safely via <mark>
    const markEl = hitCard.querySelector('mark');
    expect(markEl?.textContent).toBe('בראשית');

    // Clicking a hit opens it in the Reader
    fireEvent.click(hitCard);
    await waitFor(() => {
      expect(apiMocks.fetchSefariaText).toHaveBeenCalledWith('Genesis 1:1');
    });
  });

  it('eliminates English from all unmapped Sefaria titles, search hits, descriptions, and English-only texts while preserving scroll layout', async () => {
    // 1. Localization & transliteration engine leaves zero Latin letters
    const samples = [
      'Yalkut Shimoni on Torah 846:2',
      'Siddur Sefard, Torah Readings, Torah Reading for Shabbat Mincha & Monday, Thursday 93',
      'Derekh HaMelekh, Torah, Eikev 1',
      'Berakhot 2b',
      'Kli Yakar on Leviticus 19:18',
      'Sefer HaPardes HaGadol 12:3',
    ];
    for (const sample of samples) {
      const res = localizeRefKa(sample);
      expect(res.fullKa).not.toMatch(/[A-Za-z]/);
      expect(res.fullKa.length).toBeGreaterThan(2);
    }
    expect(localizeCategoryKa('Minor Tractates')).not.toMatch(/[A-Za-z]/);
    expect(localizeSectionLabelKa('Torah Reading for Shabbat Mincha & Monday, Thursday')).not.toMatch(
      /[A-Za-z]/
    );
    expect(localizeSectionLabelKa('2a', true)).toBe('2ა');

    // 2. Search results with English refs & English snippets translate automatically without showing English
    apiMocks.searchSefariaLibrary.mockResolvedValueOnce({
      total: 2,
      hits: [
        {
          ref: 'Yalkut Shimoni on Torah 846:2',
          heRef: 'ילקוט שמעוני על התורה תתמ"ו:ב\'',
          categories: ['Midrash'],
          path: 'Midrash/Yalkut Shimoni',
          lang: 'he',
          versionTitle: '',
          snippet: '<b>פרשת עקב</b> והיה עקב תשמעון',
        },
        {
          ref: 'Derekh HaMelekh, Torah, Eikev 1',
          heRef: 'דרך המלך, תורה, עקב א׳',
          categories: ['Chasidut'],
          path: 'Chasidut/Derekh HaMelekh',
          lang: 'en',
          versionTitle: '',
          snippet: 'Because you listen to these ordinances and keep them.',
        },
      ],
    });
    apiMocks.translateSefariaSegmentKa.mockImplementation(
      async (ref: string, _he: string, en?: string) => {
        if (ref === 'desc:Genesis') return 'დაბადების წიგნი მოგვითხრობს სამყაროს შექმნაზე.';
        if (ref.startsWith('snip:')) return 'რადგან მოუსმენთ ამ სამართალს და დაიცავთ მათ.';
        if (en) return `ნათარგმნი: ${en.slice(0, 10)}`;
        return 'ქართული თარგმანი';
      }
    );

    render(
      <SefariaGeorgiaView
        isDark={false}
        onBackToGlobe={vi.fn()}
        onOpenMainMenu={vi.fn()}
      />
    );

    // Root container preserves vertical touch-pan and bottom clearance for the two floating orbs
    const rootEl = document.querySelector('[data-sefaria-georgia-root="true"]') as HTMLElement;
    expect(rootEl.className).toContain('touch-pan-y');
    expect(rootEl.className).toContain('pb-32');

    // Open Book TOC -> English description auto-translates to Georgian and raw English never shows
    fireEvent.click(screen.getByRole('button', { name: /თანახი/i }));
    fireEvent.click(screen.getByRole('button', { name: /თორა/i }));
    fireEvent.click(screen.getByRole('button', { name: /ბერეშითი/i }));
    expect(
      await screen.findByText('დაბადების წიგნი მოგვითხრობს სამყაროს შექმნაზე.')
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/The Book of Genesis narrates/i)
    ).not.toBeInTheDocument();

    // Run search -> zero Latin text appears on hits & English snippet auto-translates
    const nav = screen.getByRole('navigation', { name: 'სეფარიას ნავიგაცია' });
    fireEvent.click(within(nav).getByRole('button', { name: 'ძიება' }));
    const searchInput = screen.getByPlaceholderText(
      /ებრაული ფრაზა, ტერმინი ან წიგნის სათაური/i
    );
    fireEvent.change(searchInput, { target: { value: 'פרשת עקב' } });
    fireEvent.submit(searchInput.closest('form')!);

    expect(
      await screen.findByText('იალკუტ შიმყონი თორაზე · 846:2')
    ).toBeInTheDocument();
    expect(
      await screen.findByText('რადგან მოუსმენთ ამ სამართალს და დაიცავთ მათ.')
    ).toBeInTheDocument();

    const allHitCards = Array.from(
      document.querySelectorAll('[data-sefaria-search-hit="true"]')
    );
    expect(allHitCards.length).toBe(2);
    for (const card of allHitCards) {
      expect(card.textContent || '').not.toMatch(/[A-Za-z]/);
    }

    expect(nav.getAttribute('data-sefaria-bottom-nav')).toBe('true');
    expect(nav.className).toContain('fixed');
  });

  it('strictly enforces Hebrew-to-Georgian transliteration rules (פ/פּ=ფ, ט=ტ, ק=კ, ח=ხ, ע=ყ, כ=ხ, כּ=ქ, ת=თ, ה=ჰ, ב=ვ, בּ=ბ)', () => {
    // 1. Direct letter & vocalized dagesh rules
    expect(transliterateHebrewToGeorgian('פ')).toBe('ფ');
    expect(transliterateHebrewToGeorgian('פּ')).toBe('ფ');
    expect(transliterateHebrewToGeorgian('ט')).toBe('ტ');
    expect(transliterateHebrewToGeorgian('ק')).toBe('კ');
    expect(transliterateHebrewToGeorgian('ח')).toBe('ხ');
    expect(transliterateHebrewToGeorgian('ע')).toBe('ყ');
    expect(transliterateHebrewToGeorgian('כ')).toBe('ხ');
    expect(transliterateHebrewToGeorgian('כּ')).toBe('ქ');
    expect(transliterateHebrewToGeorgian('ת')).toBe('თ');
    expect(transliterateHebrewToGeorgian('ה')).toBe('ჰ');
    expect(transliterateHebrewToGeorgian('ב')).toBe('ვ');
    expect(transliterateHebrewToGeorgian('בּ')).toBe('ბ');

    // Vocalized syllables preserve dagesh distinction even word-initially
    expect(transliterateHebrewToGeorgian('בּוֹ')).toBe('ბო');
    expect(transliterateHebrewToGeorgian('בוֹ')).toBe('ვო');
    expect(transliterateHebrewToGeorgian('כּוֹ')).toBe('ქო');
    expect(transliterateHebrewToGeorgian('כוֹ')).toBe('ხო');

    // 2. Sefaria book, category, commentator & parasha titles follow all 11 rules
    expect(localizeBookTitleKa('Shulchan Arukh, Choshen Mishpat')).toBe(
      'შულხან ყარუხი — ხოშენ მიშფატი'
    );
    expect(localizeBookTitleKa('Shulchan Arukh, Yoreh Deah')).toBe(
      'შულხან ყარუხი — იორე დეყა'
    );
    expect(localizeBookTitleKa('Shulchan Arukh, Even HaEzer')).toBe(
      'შულხან ყარუხი — ევენ ჰაყეზერი'
    );
    expect(localizeBookTitleKa('Kuzari')).toBe('ქუზარი');
    expect(localizeBookTitleKa('Kli Yakar on Genesis')).toBe(
      'ქლი იაკარი — ბერეშითი (დაბადება)'
    );
    expect(localizeBookTitleKa('Makkot')).toBe('მაქოთი');
    expect(localizeBookTitleKa('Keritot')).toBe('ქერითოთი');
    expect(localizeBookTitleKa('Sukkah')).toBe('სუქა');
    expect(localizeBookTitleKa('Avodah Zarah')).toBe('ყავოდა ზარა');
    expect(localizeBookTitleKa('Eruvin')).toBe('ყერუვინი');
    expect(localizeCategoryKa('Piyyutim')).toBe('ფიუტები (ლიტურგიული პოეზია)');
    expect(localizeCategoryKa('Machzor')).toBe('მახზორი (სადღესასწაულო ლოცვანი)');
    expect(localizeBookTitleKa('Parashat Matot')).toBe('ფარაშათ მატოთი');
    expect(localizeBookTitleKa('Parashat Mishpatim')).toBe('ფარაშათ მიშფატიმი');
    expect(localizeBookTitleKa('Ben Ish Hai')).toBe('ბენ იშ ხაი');
    expect(localizeBookTitleKa('Ben Ish Hai, Halakhot, Bereshit')).toBe(
      'ბენ იშ ხაი — ჰალახოთი, ბერეშითი'
    );
    expect(localizeRefKa('Ben Ish Hai, Halakhot, Bereshit 1').titleKa).toBe(
      'ბენ იშ ხაი — ჰალახოთი, ბერეშითი'
    );

    // 3. Normalization corrects mistransliterations in translated Georgian prose
    expect(
      normalizeGeorgianJewishTerms(
        'შულხან არუხი, ხოშენ მიშპატი, იბნ ეზრა, ბაალ ჰატურიმი, მაჰზორი, პიუტი, პარაშათ, ბენ იშ ჰაი'
      )
    ).toBe(
      'შულხან ყარუხი, ხოშენ მიშფატი, იბნ ყეზრა, ბაყალ ჰატურიმი, მახზორი, ფიუტი, ფარაშათ, ბენ იშ ხაი'
    );
  });

  it('supports switching between chapters and weekly Parashiyot in Torah TOC and parses spanning Parasha texts', async () => {
    render(<SefariaGeorgiaView onBackToGlobe={() => {}} />);

    fireEvent.click(screen.getByText('თანახი'));
    fireEvent.click(screen.getByText('თორა (ხუმაში)'));
    fireEvent.click(screen.getByText('ბერეშითი (დაბადება)'));

    await waitFor(() => {
      expect(screen.getByRole('tab', { name: 'თავები (2)' })).toBeInTheDocument();
      expect(screen.getByRole('tab', { name: 'კვირის თავები (2)' })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('tab', { name: 'კვირის თავები (2)' }));

    await waitFor(() => {
      expect(screen.getByText('ნოახი')).toBeInTheDocument();
      expect(screen.getByText('მუხლები 6:9–11:32')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('ნოახი'));
    await waitFor(() => {
      expect(apiMocks.fetchSefariaText).toHaveBeenCalledWith('Genesis 6:9-11:32');
    });

    // Verify actual fetchSefariaBookToc & fetchSefariaText with Sefaria v2 raw index & 2D spanning response
    const actualApi = await vi.importActual<typeof import('../talmud/utils/sefariaGeorgianApi')>(
      '../talmud/utils/sefariaGeorgianApi'
    );
    const origFetch = globalThis.fetch;
    try {
      globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('action=toc')) {
          return new Response(
            JSON.stringify({
              index: {
                title: 'Genesis',
                categories: ['Tanakh', 'Torah'],
                schema: {
                  titles: [
                    { lang: 'en', primary: true, text: 'Genesis' },
                    { lang: 'he', primary: true, text: 'בראשית' },
                  ],
                  lengths: [50],
                },
              },
              shape: [{ length: 50 }],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return new Response(
          JSON.stringify({
            ref: 'Genesis 6:9-7:1',
            sectionRef: 'Genesis 6:9-7:1',
            heRef: 'בראשית ו׳:ט׳-ז׳:א׳',
            book: 'Genesis',
            heTitle: 'בראשית',
            categories: ['Tanakh', 'Torah'],
            sections: [6, 9],
            he: [['אֵלֶּה תּוֹלְדֹת נֹחַ'], ['וַיֹּאמֶר ה׳ לְנֹחַ']],
            text: [['These are the generations of Noah'], ['And God said to Noah']],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }) as unknown as typeof fetch;

      const toc = await actualApi.fetchSefariaBookToc('Genesis');
      expect(toc.heTitle).toBe('בראשית');
      expect(toc.sections).toHaveLength(50);
      expect(toc.parashiyot).toHaveLength(12);
      expect(toc.parashiyot?.[1]).toMatchObject({
        label: 'ნოახი',
        heLabel: 'נח',
        ref: 'Genesis 6:9-11:32',
      });

      const page = await actualApi.fetchSefariaText('Genesis 6:9-7:1');
      expect(page.segments).toHaveLength(2);
      expect(page.segments[0]).toMatchObject({
        ref: 'Genesis 6:9',
        displayLabel: '6:9',
      });
      expect(page.segments[1]).toMatchObject({
        ref: 'Genesis 7:1',
        displayLabel: '7:1',
      });
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it('renders the floating bottom navigation bar with AI pocket, 4 symmetric tabs, central search pocket, and back-to-top pocket', () => {
    render(<SefariaGeorgiaView onBackToGlobe={() => {}} />);

    const nav = screen.getByRole('navigation', { name: 'სეფარიას ნავიგაცია' });
    expect(nav).toHaveAttribute('data-sefaria-bottom-nav', 'true');
    expect(nav.querySelector('svg path[fill="url(#sefaria-bnav-fill)"]')).toBeTruthy();

    const buttons = within(nav).getAllByRole('button');
    expect(buttons.map((b) => b.getAttribute('aria-label') || b.textContent?.trim())).toEqual([
      'AI ასისტენტი',
      'თავში',
      'ბიბლიოთეკა',
      'წამკითხველი',
      'ძიება',
      'ფურცლები',
      'სანიშნეები',
    ]);

    // Verify Georgian labels never use CSS truncation ellipsis classes
    for (const label of ['ბიბლიოთეკა', 'წამკითხველი', 'ძიება', 'ფურცლები', 'სანიშნეები', 'თავში']) {
      const span = within(nav).getByText(label);
      expect(span.className).not.toContain('truncate');
    }

    // Left AI orb button dispatches talmud-toggle-kacuna
    const kacunaListener = vi.fn();
    window.addEventListener('talmud-toggle-kacuna', kacunaListener);
    const aiBtn = within(nav).getByRole('button', { name: 'AI ასისტენტი' });
    expect(aiBtn).toHaveAttribute('data-kacuna-toggle', 'true');
    fireEvent.click(aiBtn);
    expect(kacunaListener).toHaveBeenCalledTimes(1);
    window.removeEventListener('talmud-toggle-kacuna', kacunaListener);

    // Right Back-to-Top button triggers scroll-to-top
    const topListener = vi.fn();
    window.addEventListener('torah-scroll-to-top', topListener);
    fireEvent.click(within(nav).getByRole('button', { name: 'თავში' }));
    expect(topListener).toHaveBeenCalledTimes(1);
    window.removeEventListener('torah-scroll-to-top', topListener);

    // Symmetric navigation buttons switch tabs
    fireEvent.click(within(nav).getByRole('button', { name: 'წამკითხველი' }));
    expect(screen.getByText('აირჩიეთ წიგნი ბიბლიოთეკიდან')).toBeInTheDocument();

    fireEvent.click(within(nav).getByRole('button', { name: 'ძიება' }));
    expect(
      screen.getByPlaceholderText(/ებრაული ფრაზა, ტერმინი ან წიგნის სათაური/i)
    ).toBeInTheDocument();

    fireEvent.click(within(nav).getByRole('button', { name: 'ფურცლები' }));
    expect(screen.getByRole('button', { name: /ახალი ფურცელი/i })).toBeInTheDocument();

    fireEvent.click(within(nav).getByRole('button', { name: 'სანიშნეები' }));
    expect(screen.getByText(/შენახული სანიშნეები ჯერ არ არის/i)).toBeInTheDocument();

    // Verify both AI and "თავში" spheres share the 3D rotating globe double-canvas animation
    const topOrbBtn = within(nav).getByRole('button', { name: 'თავში' });
    expect(aiBtn.querySelectorAll('canvas').length).toBe(2);
    expect(topOrbBtn.querySelectorAll('canvas').length).toBe(2);

    // Swipe down on the bottom panel -> collapses downward leaving only the 2 spheres + Search
    expect(nav.getAttribute('data-collapsed')).toBe('false');
    const swipeTarget = nav.firstElementChild as HTMLElement;
    fireEvent.touchStart(swipeTarget, { touches: [{ clientY: 600, clientX: 180 }] });
    fireEvent.touchMove(swipeTarget, { touches: [{ clientY: 642, clientX: 180 }] });
    fireEvent.touchEnd(swipeTarget, { changedTouches: [{ clientY: 642, clientX: 180 }] });

    expect(nav.getAttribute('data-collapsed')).toBe('true');
    // Only the 3 buttons remain accessible while the 4 side tabs & backdrop are hidden
    const visibleButtons = within(nav).getAllByRole('button');
    expect(visibleButtons.map((b) => b.getAttribute('aria-label') || b.textContent?.trim())).toEqual([
      'AI ასისტენტი',
      'თავში',
      'ძიება',
    ]);
    // Remaining 3 buttons still function when docked
    fireEvent.click(within(nav).getByRole('button', { name: 'ძიება' }));
    expect(
      screen.getByPlaceholderText(/ებრაული ფრაზა, ტერმინი ან წიგნის სათაური/i)
    ).toBeInTheDocument();

    // Swipe up on the collapsed bottom strip -> restores full bottom panel
    const strip = nav.querySelector('[data-sefaria-collapsed-swipe-strip="true"]') as HTMLElement;
    expect(strip).toBeTruthy();
    fireEvent.touchStart(strip, { touches: [{ clientY: 680, clientX: 180 }] });
    fireEvent.touchMove(strip, { touches: [{ clientY: 635, clientX: 180 }] });
    fireEvent.touchEnd(strip, { changedTouches: [{ clientY: 635, clientX: 180 }] });
    expect(nav.getAttribute('data-collapsed')).toBe('false');
    expect(within(nav).getAllByRole('button')).toHaveLength(7);
  });

  it('supports two-finger pinch-to-zoom strictly on reading text, bottom scroll mist veil, and compact verse spacing', async () => {
    const { container } = render(<SefariaGeorgiaView onBackToGlobe={() => {}} />);

    // Open Genesis chapter 1 in the Reader
    fireEvent.click(screen.getByText('თანახი'));
    fireEvent.click(screen.getByText('თორა (ხუმაში)'));
    fireEvent.click(screen.getByText('ბერეშითი (დაბადება)'));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /^1\b/i })).toBeInTheDocument();
    });

    // Global Sefaria mist-emergence applies to Library cards & TOC items (not only Reader)
    const tocChapterBtn = screen.getByRole('button', { name: /^1\b/i });
    expect(tocChapterBtn).toHaveAttribute('data-sefaria-mist-item', 'true');
    const innerHeightOrig = window.innerHeight;
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 700 });
    const origGetRect = tocChapterBtn.getBoundingClientRect.bind(tocChapterBtn);
    tocChapterBtn.getBoundingClientRect = () =>
      ({ top: 680, bottom: 720, left: 0, right: 100, width: 100, height: 40, x: 0, y: 680, toJSON: () => {} }) as DOMRect;
    fireEvent.scroll(window);
    await waitFor(() => {
      expect(tocChapterBtn.getAttribute('data-sefaria-mist-state')).toBe('mist');
      expect(tocChapterBtn.style.opacity).toBe('0.22');
      expect(tocChapterBtn.style.filter).toContain('blur(5px)');
    });
    tocChapterBtn.getBoundingClientRect = () =>
      ({ top: 320, bottom: 360, left: 0, right: 100, width: 100, height: 40, x: 0, y: 320, toJSON: () => {} }) as DOMRect;
    fireEvent.scroll(window);
    await waitFor(() => {
      expect(tocChapterBtn.getAttribute('data-sefaria-mist-state')).toBe('clear');
      expect(tocChapterBtn.style.opacity).toBe('1');
      expect(tocChapterBtn.style.filter).toContain('blur(0px)');
    });
    tocChapterBtn.getBoundingClientRect = origGetRect;
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: innerHeightOrig });

    // Global two-finger text pinch-zoom works on Library / TOC BEFORE opening Reader
    const mkTouchEvent = (
      type: string,
      touches: Array<{ clientX: number; clientY: number }>
    ) => {
      const evt = new Event(type, { bubbles: true, cancelable: true }) as unknown as TouchEvent;
      Object.defineProperty(evt, 'touches', { value: touches });
      Object.defineProperty(evt, 'changedTouches', { value: touches });
      return evt;
    };

    const contentZone = container.querySelector('[data-sefaria-content-zone="true"]') as HTMLElement;
    expect(contentZone).toBeTruthy();
    expect(contentZone.getAttribute('data-sefaria-scaled')).toBe('false');

    const libStartEvt = mkTouchEvent('touchstart', [
      { clientX: 100, clientY: 200 },
      { clientX: 200, clientY: 200 },
    ]);
    tocChapterBtn.dispatchEvent(libStartEvt);
    expect(libStartEvt.defaultPrevented).toBe(true);

    const libMoveEvt = mkTouchEvent('touchmove', [
      { clientX: 90, clientY: 200 },
      { clientX: 210, clientY: 200 },
    ]);
    tocChapterBtn.dispatchEvent(libMoveEvt);
    expect(libMoveEvt.defaultPrevented).toBe(true);
    tocChapterBtn.dispatchEvent(mkTouchEvent('touchend', []));

    await waitFor(() => {
      expect(contentZone.getAttribute('data-sefaria-scaled')).toBe('true');
      expect(contentZone.style.getPropertyValue('--sefaria-font-scale')).toBe('1.2');
      const badge = container.querySelector('[data-sefaria-pinch-indicator="true"]') as HTMLElement;
      expect(badge).toBeTruthy();
      expect(badge.textContent).toContain('120%');
    });

    // Reset back to 1.0x before checking Reader base font size 20px -> 30px
    tocChapterBtn.dispatchEvent(
      mkTouchEvent('touchstart', [
        { clientX: 80, clientY: 200 },
        { clientX: 200, clientY: 200 },
      ])
    );
    tocChapterBtn.dispatchEvent(
      mkTouchEvent('touchmove', [
        { clientX: 100, clientY: 200 },
        { clientX: 200, clientY: 200 },
      ])
    );
    tocChapterBtn.dispatchEvent(mkTouchEvent('touchend', []));
    await waitFor(() => {
      expect(contentZone.getAttribute('data-sefaria-scaled')).toBe('false');
    });
    await new Promise((r) => window.setTimeout(r, 210));

    fireEvent.click(tocChapterBtn);

    await waitFor(() => {
      expect(container.querySelector('[data-sefaria-text-pinch-zone="true"]')).toBeTruthy();
    });

    const pinchZone = container.querySelector('[data-sefaria-text-pinch-zone="true"]') as HTMLElement;
    const rootEl = container.querySelector('[data-sefaria-georgia-root="true"]') as HTMLElement;
    const nav = container.querySelector('[data-sefaria-bottom-nav="true"]') as HTMLElement;
    const mistVeil = container.querySelector('[data-sefaria-bottom-mist="true"]') as HTMLElement;

    // Bottom scroll mist veil & compact verse spacing
    expect(mistVeil).toBeTruthy();
    expect(mistVeil.className).toContain('pointer-events-none');
    expect(pinchZone.className).toContain('space-y-0.5');

    const firstSegment = pinchZone.querySelector('[data-sefaria-segment="Genesis 1:1"]') as HTMLElement;
    expect(firstSegment).toBeTruthy();
    expect(firstSegment).toHaveAttribute('data-sefaria-mist-item', 'true');
    expect(firstSegment.className).toContain('py-1.5');

    const hebrewParagraph = firstSegment.querySelector('p[lang="he"]') as HTMLElement;
    expect(hebrewParagraph).toBeTruthy();
    expect(hebrewParagraph.className).toContain('leading-[1.42]');
    expect(hebrewParagraph.style.fontSize).toBe('20px');

    // Two-finger pinch-to-zoom (100px -> 150px = 1.5x scale) strictly on reading text
    const startEvt = mkTouchEvent('touchstart', [
      { clientX: 100, clientY: 200 },
      { clientX: 200, clientY: 200 },
    ]);
    pinchZone.dispatchEvent(startEvt);
    expect(startEvt.defaultPrevented).toBe(true);

    const moveEvt = mkTouchEvent('touchmove', [
      { clientX: 75, clientY: 200 },
      { clientX: 225, clientY: 200 },
    ]);
    pinchZone.dispatchEvent(moveEvt);
    expect(moveEvt.defaultPrevented).toBe(true);

    await waitFor(() => {
      expect(hebrewParagraph.style.fontSize).toBe('30px');
      const badge = container.querySelector('[data-sefaria-pinch-indicator="true"]') as HTMLElement;
      expect(badge).toBeTruthy();
      expect(badge.textContent).toContain('150%');
    });

    pinchZone.dispatchEvent(mkTouchEvent('touchend', []));

    // Confirm root screen and bottom navigation bar stay unscaled (text-only zoom)
    expect(rootEl.style.transform || '').toBe('');
    expect(nav.style.transform || '').toBe('');

    // Gentle scroll-to-top ("თავში"): glides smoothly via ease-out rAF without instant jump to 0
    const origScrollY = window.scrollY;
    const origScrollTo = window.scrollTo;
    const origRaf = window.requestAnimationFrame;
    const scrollPositions: number[] = [];
    const rafQueue: FrameRequestCallback[] = [];
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 900 });
    window.scrollTo = ((arg1: unknown) => {
      if (arg1 && typeof arg1 === 'object' && 'top' in arg1) {
        const top = (arg1 as ScrollToOptions).top;
        if (typeof top === 'number') scrollPositions.push(top);
      }
    }) as typeof window.scrollTo;
    window.requestAnimationFrame = ((cb: FrameRequestCallback) => {
      rafQueue.push(cb);
      return rafQueue.length;
    }) as typeof window.requestAnimationFrame;

    try {
      fireEvent.click(within(nav).getByRole('button', { name: 'თავში' }));
      expect(rafQueue.length).toBeGreaterThan(0);
      // Step mid-way (~260ms) -> must still be > 0 (not jumped straight to 0)
      const cb1 = rafQueue.shift()!;
      cb1(0);
      const cb2 = rafQueue.shift()!;
      cb2(260);
      expect(scrollPositions.some((y) => y > 0 && y < 900)).toBe(true);
      // Finish duration
      const cb3 = rafQueue.shift()!;
      cb3(1000);
      expect(scrollPositions[scrollPositions.length - 1]).toBe(0);
    } finally {
      Object.defineProperty(window, 'scrollY', { configurable: true, value: origScrollY });
      window.scrollTo = origScrollTo;
      window.requestAnimationFrame = origRaf;
    }
  });

  it('matches Georgian book aliases, resolves Georgian references, and searches Sefaria in Georgian', async () => {
    const flatBooks = flattenSefariaCatalog(FALLBACK_SEFARIA_CATALOG);

    expect(hasGeorgianScript('სიყვარული')).toBe(true);
    expect(hasGeorgianScript('ואהבת')).toBe(false);

    // Georgian synonym matching across Tanakh, Talmud, and Halakhah
    const psalmsBook = flatBooks.find((b) => b.title === 'Psalms')!;
    const exodusBook = flatBooks.find((b) => b.title === 'Exodus')!;
    const shulchanBook = flatBooks.find((b) => b.title === 'Shulchan Arukh, Orach Chayim')!;
    expect(matchesCatalogBookGeorgian(psalmsBook, 'ფსალმუნი')).toBe(true);
    expect(matchesCatalogBookGeorgian(exodusBook, 'გამოსვლა')).toBe(true);
    expect(matchesCatalogBookGeorgian(shulchanBook, 'შულხან ყარუხი')).toBe(true);

    // Georgian book + verse/daf reference resolution
    expect(resolveGeorgianBookRefQuery('დაბადება 1:1', flatBooks)).toMatchObject({
      ref: 'Genesis 1:1',
    });
    expect(resolveGeorgianBookRefQuery('ბერახოთი 32ა', flatBooks)).toMatchObject({
      ref: 'Berakhot 32a',
    });
    expect(resolveGeorgianBookRefQuery('ფსალმუნი 23', flatBooks)).toMatchObject({
      ref: 'Psalms 23',
    });

    apiMocks.searchSefariaLibrary.mockResolvedValueOnce({
      hits: [
        {
          ref: 'Leviticus 19:18',
          heRef: 'ויקרא י״ט:י״ח',
          categories: ['Tanakh', 'Torah'],
          snippet: 'וְאָהַבְתָּ לְרֵעֲךָ כָּמוֹךָ אֲנִי ה׳',
          versionTitle: 'Tanach with Text Only',
        },
      ],
      total: 1,
      resolvedQueries: ['אהבה', 'love'],
    });
    apiMocks.translateSefariaSegmentKa.mockResolvedValue(
      'და გიყვარდეს მოყვასი შენი, ვითარცა თავი შენი'
    );

    const { container } = render(
      <SefariaGeorgiaView
        isDark={false}
        onBackToGlobe={vi.fn()}
        onOpenMainMenu={vi.fn()}
      />
    );

    // Top panel buttons have rotating crystal spheres effect
    const topPanel = container.querySelector('[data-sefaria-top-panel="true"]') as HTMLElement;
    expect(topPanel).toBeTruthy();
    expect(topPanel.querySelectorAll('.crystal-orb')).toHaveLength(3);
    expect(topPanel.querySelectorAll('canvas')).toHaveLength(3);

    // Open Search tab via bottom navigation bar and confirm it uses the Talmud 3D Search sphere + golden crescent cradle design
    const nav = container.querySelector('[data-sefaria-bottom-nav="true"]') as HTMLElement;
    const sefariaSearchBtn = within(nav).getByRole('button', { name: 'ძიება' });
    expect(sefariaSearchBtn).toHaveAttribute('data-sefaria-search-sphere', 'true');
    expect(nav.querySelector('#sefaria-search-3d-cradle-clip')).toBeTruthy();
    expect(sefariaSearchBtn.querySelector('canvas')).toBeTruthy();
    const cradleImg = sefariaSearchBtn.querySelector('img');
    expect(cradleImg).toBeTruthy();
    expect(cradleImg?.getAttribute('src')).toContain('Screenshot_2026-11-16-15-32-33-867');
    fireEvent.click(sefariaSearchBtn);

    const searchInput = screen.getByPlaceholderText(/ებრაული ფრაზა, ტერმინი ან წიგნის სათაური/i);

    // 1) Typing a Georgian reference shows direct jump & opens Reader cleanly when clicked
    fireEvent.change(searchInput, { target: { value: 'დაბადება 1:1' } });
    const directJumpBtn = await waitFor(() =>
      container.querySelector('[data-sefaria-direct-ref="true"]') as HTMLElement
    );
    expect(directJumpBtn).toBeTruthy();
    expect(directJumpBtn.textContent).toContain('ბერეშითი (დაბადება) 1:1');

    // 2) Submitting a Georgian word queries Sefaria and renders resolved queries + translated Georgian snippet
    fireEvent.change(searchInput, { target: { value: 'სიყვარული' } });
    const form = searchInput.closest('form') as HTMLFormElement;
    fireEvent.submit(form);

    await waitFor(() => {
      expect(apiMocks.searchSefariaLibrary).toHaveBeenCalledWith('სიყვარული', [], 20, 0);
      const resolvedBadge = container.querySelector(
        '[data-sefaria-resolved-queries="true"]'
      ) as HTMLElement;
      expect(resolvedBadge).toBeTruthy();
      expect(resolvedBadge.textContent).toContain('אהבה');
      expect(resolvedBadge.textContent).toContain('love');
    });

    await waitFor(() => {
      expect(
        screen.getByText('და გიყვარდეს მოყვასი შენი, ვითარცა თავი შენი')
      ).toBeInTheDocument();
    });

    // 3) Clicking direct Georgian reference button opens that ref in the Reader
    fireEvent.change(searchInput, { target: { value: 'დაბადება 1:1' } });
    const jumpAgain = await waitFor(() =>
      container.querySelector('[data-sefaria-direct-ref="true"]') as HTMLElement
    );
    fireEvent.click(jumpAgain);
    await waitFor(() => {
      expect(apiMocks.fetchSefariaText).toHaveBeenCalledWith('Genesis 1:1');
    });
  });
});



