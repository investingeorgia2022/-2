export type ShasSectionFilter = 'mishnah' | 'gemara' | 'rashi' | 'tosafot';

export type ShasMatchMode = 'exact' | 'all-words' | 'prefix-abbrev';

export type ShasSourceOrigin = 'sefaria' | 'offline' | 'curated' | 'ai-verified';

export interface ShasSnippetSegment {
  text: string;
  match: boolean;
}

export interface ShasSearchRequest {
  query: string;
  sections: ShasSectionFilter[];
  sederId: string; // 'all' | SederInfo['id']
  tractateId: string; // 'all' | TractateInfo['id']
  matchMode: ShasMatchMode;
  includeAiSemantic: boolean;
  page: number;
  pageSize: number;
}

export interface ShasSearchResultItem {
  id: string;
  tractateId: string;
  tractateNameHe: string;
  tractateNameKa: string;
  sederId: string;
  dafId: string;
  section: ShasSectionFilter;
  refHe: string;
  sefariaRef: string;
  snippetSegments: ShasSnippetSegment[];
  plainSnippetHe: string;
  matchedPhraseHe: string;
  translationKa?: string;
  aiReasonKa?: string;
  sourceOrigin: ShasSourceOrigin;
  score: number;
}

export interface ShasAiSuggestion {
  titleKa: string;
  queryHe: string;
  tractateId?: string;
  dafId?: string;
}

export type ShasSectionCounts = Record<ShasSectionFilter, number>;

export interface ShasSearchResponse {
  items: ShasSearchResultItem[];
  totalHits: number;
  countsBySection: ShasSectionCounts;
  hasMore: boolean;
  aiSuggestions?: ShasAiSuggestion[];
  degradedOffline?: boolean;
}

export interface ShasContextPreviewPayload {
  itemId: string;
  sefariaRef: string;
  referenceHe: string;
  referenceKa: string;
  hebrewParagraphs: string[];
  englishParagraphs: string[];
  georgianParagraphs: string[];
  loading: boolean;
  error?: string;
}

export interface ShasJumpOptions {
  focusCommentary?: boolean;
}

export interface ShasSearchHistoryEntry {
  query: string;
  sections?: ShasSectionFilter[];
  matchMode?: ShasMatchMode;
  timestamp: number;
}
