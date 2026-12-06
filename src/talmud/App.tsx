// @ts-nocheck
import { installGeminiFetchHeaders } from './utils/geminiSettings';
installGeminiFetchHeaders();
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { AnimatePresence, motion, type Variants } from 'motion/react';
import { loadAppSettings, readPreference, writePreference } from './utils/appPreferences';
import {
  BookOpen,
  Sun,
  Moon,
  ScrollText,
  Sparkles,
  Compass,
  Calendar,
  Award,
  Layers,
  Loader2,
  Library,
  Search,
  CheckCircle2,
  Smartphone,
  Settings,
  Eye,
  EyeOff,
  ArrowUpDown,
  Globe,
  ChevronUp,
  ChevronDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Mic,
  History,
  ArrowLeft,
  ArrowRight,
  HardDrive,
  WifiOff,
  X,
  Users,
  HeartHandshake,
  Flame,
  Undo2,
  Scale,
  Plus,
  Coins,
  Bookmark,
  Maximize2,
  Minimize2,
  Languages,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Minus,
  Square,
  Gamepad2,
  Scroll,
  Crown,
  BookMarked,
  BookKey,
  SunMedium,
  CalendarCheck,
  Archive,
  Copy,
  Check,
  Headphones,
} from 'lucide-react';
import {
  AnalysisMode,
  AppSettings,
  AppTheme,
  CitationReturnPoint,
  DafPageData,
  MasoretRef,
  RecentlyViewedDaf,
  ScholarNote,
  SefariaCommentaryItem,
  SelectedDafTarget,
  SourceLookupResult,
  TalmudSentence,
  UILang,
  WordSentenceAnalysisResult,
} from './types/talmud';
import {
  SEDARIM,
  TRACTATES,
  generateDafListForTractate,
  toHebrewDafNumber,
} from './data/tractates';
import {
  getCuratedOrDynamicDaf,
  getInitialActiveMishnahForTractate,
} from './data/curatedDapim';
import { findLexiconEntry, normalizeHebrewWord } from './data/lexicon';
import { findBuiltinSourceForText } from './data/sourceDatabase';
import {
  getBuiltinSefariaCommentaries,
  mapSefariaCommentatorMeta,
} from './data/sefariaCommentators';
import { SearchableSelect, SelectOption } from './components/SearchableSelect';
import { VoiceSearchMicButton } from './components/VoiceSearchMicButton';
import { WindowsWindowControls } from './components/WindowsWindowControls';
import { ClassicTalmudDaf } from './components/ClassicTalmudDaf';
import { WordSentencePopover } from './components/WordSentencePopover';
import { SmartStudyPanels } from './components/SmartStudyPanels';
import { VoiceAndAiNavModal } from './components/VoiceAndAiNavModal';
import { ShasSearchModal } from './components/ShasSearchModal';
import type { ShasJumpOptions, ShasSearchResultItem } from './types/shasSearch';
import { SHAS_SECTION_LABELS } from './utils/shasSearchEngine';
import { SettingsModal, LANGUAGE_OPTIONS } from './components/SettingsModal';
import { ExportProjectModal } from './components/ExportProjectModal';
import { CascadingTalmudMishnahSelectorModal } from './components/CascadingTalmudMishnahSelectorModal';
import { MishnahMapModal, MishnahGuideModal, useMishnahChapter } from './components/MishnahGuide';
import { OfflineLibraryPanel } from './components/OfflineLibraryPanel';
import { SACRED_REALMS, SacredRealmId, TUR_BOOKS, numberToHebrewGematria } from './data/tanakhAndHalakhaData';
import { ClassicSacredDafView } from './components/ClassicSacredDafView';
import { TurDafInterface } from './components/TurDafInterface';
import { DailyBlessingsView } from './components/DailyBlessingsView';
import { SiddurInteractiveView } from './components/SiddurInteractiveView';
import { DailyTwoHalakhotView } from './components/DailyTwoHalakhotView';
import { SefariaGeorgiaView } from './components/SefariaGeorgiaView';
import {
  FloatingSourceDafNoteWindow,
  FloatingSourceDafRequest,
} from './components/FloatingSourceDafNoteWindow';
import {
  GalacticGlobeAndAiGreeter,
  LifelikeGlassOrbKacunaAvatar,
} from './components/GalacticGlobeAndAiGreeter';
import { SpinningCrystalCrownMagenDavidEmblem, AnimatedMiniGlobeIcon, AnimatedGlobeIconWrapper, AxialRotatingSphereCanvas } from './components/CrystalGlobeHelpers';
import { PopularTractatesD3Chart } from './components/PopularTractatesD3Chart';
import {
  getTopSearchedTractates30Days,
  recordTractateSearch,
  type TopTractateStat,
} from './utils/tractateSearchStats';
import { CrystalMouseJoystick } from './components/CrystalMouseJoystick';
import { DafCompletionConfetti, emitDafCompletedCelebration } from './components/DafCompletionConfetti';
import { HebrewHalakhicCalendarView } from './components/HebrewHalakhicCalendarView';
import { PageFlip3DWrapper, playBookPageTurnSound } from './components/PageFlip3DWrapper';
import {
  TopLeftLogoInterfacesMenu,
  DailyStudyDedicationRibbon,
  CommunityModalsManager,
  useLiveOnlinePresence,
  RegisteredScholarUser,
  StudyDedicationItem,
} from './components/CommunityHubModals';
import {
  getAllOfflineStorageStats,
  getDafFromOfflineStorage,
  saveDafToOfflineStorage,
  pruneStaleOfflineCache,
} from './utils/offlineTalmudStorage';
import {
  containsLatinButNoGeorgian,
  getBackendUrl,
  normalizeGeorgianJewishTerms,
  translateToGeorgianLive,
  translateToModernHebrewLive,
  translateWithTorahTalmudSpecServer,
  transliterateHebrewToGeorgian,
} from './utils/georgianTranslator';

export interface FloatingViewportClampInput {
  anchorRect: {
    top: number;
    left: number;
    bottom: number;
    right: number;
    width: number;
    height: number;
  };
  windowWidth: number;
  windowHeight: number;
  viewportW: number;
  viewportH: number;
  topSafePx?: number;
  bottomSafePx?: number;
  paddingX?: number;
  gap?: number;
}

export interface FloatingViewportClampResult {
  left: number;
  top: number;
  placement: 'above' | 'below';
  arrowLeft: number;
}

function clampFloatingWindowToViewport({
  anchorRect,
  windowWidth,
  windowHeight,
  viewportW,
  viewportH,
  topSafePx = 66,
  bottomSafePx = 92,
  paddingX = 12,
  gap = 12,
}: FloatingViewportClampInput): FloatingViewportClampResult {
  const safeW = Math.min(windowWidth, Math.max(180, viewportW - paddingX * 2));
  const anchorCenterX = anchorRect.left + anchorRect.width / 2;
  const left = Math.max(
    paddingX,
    Math.min(viewportW - safeW - paddingX, Math.round(anchorCenterX - safeW / 2))
  );
  const arrowLeft = Math.max(20, Math.min(safeW - 20, Math.round(anchorCenterX - left)));

  const spaceBelow = viewportH - bottomSafePx - anchorRect.bottom - gap;
  const spaceAbove = anchorRect.top - topSafePx - gap;
  const placement: 'above' | 'below' =
    spaceBelow >= windowHeight || spaceBelow >= spaceAbove ? 'below' : 'above';

  const rawTop =
    placement === 'below'
      ? Math.round(anchorRect.bottom + gap)
      : Math.round(anchorRect.top - windowHeight - gap);

  const maxTop = Math.max(topSafePx, viewportH - bottomSafePx - windowHeight);
  const top = Math.max(topSafePx, Math.min(maxTop, rawTop));

  return { left, top, placement, arrowLeft };
}

const UI_STRINGS: Record<
  UILang,
  {
    appTitle: string;
    appSubtitle: string;
    sederLabel: string;
    tractateLabel: string;
    dafLabel: string;
    searchPlaceholder: string;
    dafYomiBadge: string;
    completedCount: string;
    loadingSefaria: string;
    globeBtn: string;
    abovePanel: string;
    belowPanel: string;
    historyBtn: string;
    offlineShas: string;
    blessingsBtn: string;
    settingsBtn: string;
    voiceNav: string;
    aiSearch: string;
    studyCenter: string;
    commentaries: string;
    onlineLabel: string;
  }
> = {
  ka: {
    appTitle: 'თალმუდ ბავლი 3D • תלמוד בבלי',
    appSubtitle:
      'ვილნის შასის სრული კოდექსი • სიტყვებისა და წინადადებების ყივრითულ-ქართული ანალიზი',
    sederLabel: 'სედერი (סדר)',
    tractateLabel: 'მასეხეთი / ტრაქტატი (מסכת)',
    dafLabel: 'დაფი / გვერდი (דף)',
    searchPlaceholder: 'ძიება ტრაქტატში ან გვერდზე...',
    dafYomiBadge: 'დღის დაფი (דף היומי)',
    completedCount: 'შესწავლილი დაფი',
    loadingSefaria: 'იტვირთება ორიგინალი ტექსტი და ყველა კომენტატორი Sefaria-დან...',
    globeBtn: '3D გლობუსი',
    abovePanel: 'ზედა პანელი',
    belowPanel: 'ქვედა პანელი',
    historyBtn: 'ისტორია',
    offlineShas: 'ოფლაინ შასი',
    blessingsBtn: 'კურთხევები',
    settingsBtn: 'პარამეტრები',
    voiceNav: 'ხმოვანი',
    aiSearch: 'AI ძიება',
    studyCenter: 'ცენტრი 30+',
    commentaries: 'მეფორშიმი',
    onlineLabel: 'ონლაინ',
  },
  he: {
    appTitle: 'תלמוד בבלי • מהדורת וילנא 3D',
    appSubtitle: 'ש״ס וילנא אינטראקטיבי עם תרגום וביאור מילה במילה לעברית ולגאורגית',
    sederLabel: 'סדר בש״ס',
    tractateLabel: 'מסכת',
    dafLabel: 'דף ועמוד',
    searchPlaceholder: 'חיפוש מסכת או דף...',
    dafYomiBadge: 'דף היומי',
    completedCount: 'דפים שנלמדו',
    loadingSefaria: 'טוען טקסט ומפרשים ממאגר ספריא...',
    globeBtn: 'גלובוס 3D',
    abovePanel: 'לוח עליון',
    belowPanel: 'לוח תחתון',
    historyBtn: 'היסטוריה',
    offlineShas: 'ש״ס אופליין',
    blessingsBtn: 'ברכות',
    settingsBtn: 'הגדרות',
    voiceNav: 'קולי',
    aiSearch: 'חיפוש AI',
    studyCenter: 'מרכז 30+',
    commentaries: 'מפרשים',
    onlineLabel: 'מחוברים',
  },
  en: {
    appTitle: 'Talmud Bavli 3D • Vilna Edition',
    appSubtitle: 'Interactive Vilna Shas with Word & Sentence Hebrew/Georgian Analysis',
    sederLabel: 'Seder (Order)',
    tractateLabel: 'Masechet (Tractate)',
    dafLabel: 'Daf / Folio',
    searchPlaceholder: 'Search tractate or folio...',
    dafYomiBadge: 'Daf Yomi',
    completedCount: 'Completed Dapim',
    loadingSefaria: 'Loading live text & all commentators from Sefaria...',
    globeBtn: '3D Globe',
    abovePanel: 'Top Panel',
    belowPanel: 'Bottom Panel',
    historyBtn: 'History',
    offlineShas: 'Offline Shas',
    blessingsBtn: 'Blessings',
    settingsBtn: 'Settings',
    voiceNav: 'Voice',
    aiSearch: 'AI Search',
    studyCenter: 'Center 30+',
    commentaries: 'Commentaries',
    onlineLabel: 'Online',
  },
  ru: {
    appTitle: 'Вавилонский Талмуд 3D • Виленское издание',
    appSubtitle: 'Интерактивный Виленский Шас с пословным и построчным анализом',
    sederLabel: 'Седер (Раздел)',
    tractateLabel: 'Масехет (Трактат)',
    dafLabel: 'Даф / Лист',
    searchPlaceholder: 'Поиск трактата или листа...',
    dafYomiBadge: 'Даф Йоми',
    completedCount: 'Изучено листов',
    loadingSefaria: 'Загрузка оригинального текста и всех комментаторов из Sefaria...',
    globeBtn: '3D Глобус',
    abovePanel: 'Верх. панель',
    belowPanel: 'Нижн. панель',
    historyBtn: 'История',
    offlineShas: 'Офлайн Шас',
    blessingsBtn: 'Брахот',
    settingsBtn: 'Настройки',
    voiceNav: 'Голос',
    aiSearch: 'AI Поиск',
    studyCenter: 'Центр 30+',
    commentaries: 'Мефоршим',
    onlineLabel: 'Онлайн',
  },
  fr: {
    appTitle: 'Talmud de Babylone 3D • Édition de Vilna',
    appSubtitle: 'Shas de Vilna interactif avec analyse mot à mot et commentaires',
    sederLabel: 'Séder (Ordre)',
    tractateLabel: 'Massékhet (Traité)',
    dafLabel: 'Daf / Folio',
    searchPlaceholder: 'Rechercher un traité ou un folio...',
    dafYomiBadge: 'Daf Yomi',
    completedCount: 'Dapim étudiés',
    loadingSefaria: 'Chargement du texte et de tous les commentateurs depuis Sefaria...',
    globeBtn: 'Globe 3D',
    abovePanel: 'Panneau haut',
    belowPanel: 'Panneau bas',
    historyBtn: 'Historique',
    offlineShas: 'Shas hors-ligne',
    blessingsBtn: 'Bénédictions',
    settingsBtn: 'Paramètres',
    voiceNav: 'Voix',
    aiSearch: 'Recherche IA',
    studyCenter: 'Centre 30+',
    commentaries: 'Commentaires',
    onlineLabel: 'En ligne',
  },
  es: {
    appTitle: 'Talmud de Babilonia 3D • Edición de Vilna',
    appSubtitle: 'Shas de Vilna interactivo con análisis palabra por palabra y comentarios',
    sederLabel: 'Séder (Orden)',
    tractateLabel: 'Masejet (Tratado)',
    dafLabel: 'Daf / Folio',
    searchPlaceholder: 'Buscar tratado o folio...',
    dafYomiBadge: 'Daf Yomi',
    completedCount: 'Dapim completados',
    loadingSefaria: 'Cargando texto original y comentaristas desde Sefaria...',
    globeBtn: 'Globo 3D',
    abovePanel: 'Panel sup.',
    belowPanel: 'Panel inf.',
    historyBtn: 'Historial',
    offlineShas: 'Shas offline',
    blessingsBtn: 'Bendiciones',
    settingsBtn: 'Ajustes',
    voiceNav: 'Voz',
    aiSearch: 'Búsqueda IA',
    studyCenter: 'Centro 30+',
    commentaries: 'Comentarios',
    onlineLabel: 'En línea',
  },
  de: {
    appTitle: 'Babylonischer Talmud 3D • Wilnaer Ausgabe',
    appSubtitle: 'Interaktiver Wilnaer Schas mit Wort-für-Wort-Analyse und Kommentaren',
    sederLabel: 'Seder (Ordnung)',
    tractateLabel: 'Massechet (Traktat)',
    dafLabel: 'Daf / Blatt',
    searchPlaceholder: 'Traktat oder Blatt suchen...',
    dafYomiBadge: 'Daf Jomi',
    completedCount: 'Gelernte Dapim',
    loadingSefaria: 'Originaltext und alle Kommentatoren werden von Sefaria geladen...',
    globeBtn: '3D-Globus',
    abovePanel: 'Oberes Panel',
    belowPanel: 'Unteres Panel',
    historyBtn: 'Verlauf',
    offlineShas: 'Offline-Schas',
    blessingsBtn: 'Segenssprüche',
    settingsBtn: 'Einstellungen',
    voiceNav: 'Sprache',
    aiSearch: 'KI-Suche',
    studyCenter: 'Zentrum 30+',
    commentaries: 'Kommentare',
    onlineLabel: 'Online',
  },
};

function stripHtmlTags(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function flattenSefariaTextArray(input: unknown): string[] {
  if (!input) return [];
  if (typeof input === 'string') {
    const cleaned = stripHtmlTags(input);
    return cleaned ? [cleaned] : [];
  }
  if (Array.isArray(input)) {
    const out: string[] = [];
    for (const item of input) {
      out.push(...flattenSefariaTextArray(item));
    }
    return out;
  }
  return [];
}

function stripHebrewNikud(str: string): string {
  return str.replace(/[\u0591-\u05C7]/g, '').trim();
}

function isMishnahMarkerStart(he: string, en: string = ''): boolean {
  const plainHe = stripHebrewNikud(he);
  const headHe = plainHe.slice(0, 28);
  if (
    /^מתני(׳|'|״|תין)?(\s|:|$)/.test(headHe) ||
    /^משנה(\s|:|$)/.test(headHe) ||
    headHe.startsWith('מתני׳') ||
    headHe.startsWith("מתני'") ||
    headHe.startsWith('מתניתין')
  ) {
    return true;
  }
  const headEn = en.trim().slice(0, 24);
  if (/^MISHNAH\b/i.test(headEn)) {
    return true;
  }
  return false;
}

function isGemaraMarkerStart(he: string, en: string = ''): boolean {
  const plainHe = stripHebrewNikud(he);
  const headHe = plainHe.slice(0, 24);
  if (
    /^גמ(׳|'|״|רא)?(\s|:|$)/.test(headHe) ||
    headHe.startsWith('גמ׳') ||
    headHe.startsWith("גמ'") ||
    headHe.startsWith('גמרא')
  ) {
    return true;
  }
  const headEn = en.trim().slice(0, 24);
  if (/^GEMARA\b/i.test(headEn)) {
    return true;
  }
  return false;
}

interface ClassifiedSegment {
  kind: 'mishnah' | 'gemara';
  he: string;
  en: string;
}

function classifyDafSegments(
  heSegments: string[],
  enSegments: string[],
  isFirstDaf2a: boolean
): {
  newMishnahSegments: ClassifiedSegment[];
  gemaraSegments: ClassifiedSegment[];
  hasGemaraBeforeFirstNewMishnah: boolean;
} {
  // First, split any single segment that embeds both Gemara and a mid-segment "מתני׳" or "גמ׳"
  const expanded: { he: string; en: string }[] = [];
  for (let i = 0; i < heSegments.length; i++) {
    const he = heSegments[i];
    const en = enSegments[i] || '';
    const plain = stripHebrewNikud(he);

    const midMatniMatch = plain.slice(12).search(/\b(מתני׳|מתני'|מתניתין)\s/);
    const midGemaraMatch = plain.slice(12).search(/\b(גמ׳|גמ')\s/);

    if (midMatniMatch !== -1) {
      const rawSplitIdx = he.search(/(מתני׳|מתני'|מתניתין)/);
      if (rawSplitIdx > 10) {
        expanded.push({ he: he.slice(0, rawSplitIdx).trim(), en });
        expanded.push({ he: he.slice(rawSplitIdx).trim(), en: 'MISHNAH. ' + en });
        continue;
      }
    } else if (midGemaraMatch !== -1) {
      const rawSplitIdx = he.search(/(גמ׳|גמ')/);
      if (rawSplitIdx > 10) {
        expanded.push({ he: he.slice(0, rawSplitIdx).trim(), en });
        expanded.push({ he: he.slice(rawSplitIdx).trim(), en: 'GEMARA. ' + en });
        continue;
      }
    }
    expanded.push({ he, en });
  }

  const newMishnahSegments: ClassifiedSegment[] = [];
  const gemaraSegments: ClassifiedSegment[] = [];
  let inMishnah = isFirstDaf2a;
  let seenFirstNewMishnah = false;
  let hasGemaraBeforeFirstNewMishnah = false;

  for (let i = 0; i < expanded.length; i++) {
    const { he, en } = expanded[i];
    if (!he.trim()) continue;

    if (isMishnahMarkerStart(he, en)) {
      inMishnah = true;
      seenFirstNewMishnah = true;
    } else if (isGemaraMarkerStart(he, en)) {
      inMishnah = false;
    } else if (isFirstDaf2a && i === 0) {
      inMishnah = true;
      seenFirstNewMishnah = true;
    } else if (isFirstDaf2a && i > 0 && inMishnah) {
      // On 2a, unless English still says Mishnah and we haven't hit Gemara, segment 1+ is Gemara
      const enLooksLikeMishnah = /^MISHNAH\b/i.test(en.trim());
      if (!enLooksLikeMishnah) {
        inMishnah = false;
      }
    } else if (!isFirstDaf2a && inMishnah) {
      // On 2b+, a multi-segment Mishnah continues only until Gemara starts
      const enLooksLikeGemara = /^GEMARA\b/i.test(en.trim());
      if (enLooksLikeGemara) {
        inMishnah = false;
      } else {
        // Usually each Mishnah in Sefaria Bavli is 1 segment unless the next segment is still before "גמ׳"
        // Check if any subsequent segment within 2 steps has "גמ׳"
        const nextHasGemaraMarker = expanded
          .slice(i + 1, i + 4)
          .some((item) => isGemaraMarkerStart(item.he, item.en));
        if (!nextHasGemaraMarker) {
          inMishnah = false;
        }
      }
    }

    if (inMishnah) {
      seenFirstNewMishnah = true;
      newMishnahSegments.push({ kind: 'mishnah', he, en });
    } else {
      if (!seenFirstNewMishnah && !isFirstDaf2a) {
        hasGemaraBeforeFirstNewMishnah = true;
      }
      gemaraSegments.push({ kind: 'gemara', he, en });
    }
  }

  return {
    newMishnahSegments,
    gemaraSegments,
    hasGemaraBeforeFirstNewMishnah,
  };
}

const cascadingMenuContainerVariants: Variants = {
  hidden: {
    height: 0,
    opacity: 0,
    transition: {
      duration: 0.38,
      ease: [0.32, 0.72, 0, 1] as const,
      when: 'afterChildren',
      staggerChildren: 0.045,
      staggerDirection: -1, // Folds back in exact reverse order before container closes
    },
  },
  visible: {
    height: 'auto',
    opacity: 1,
    transition: {
      duration: 0.42,
      ease: [0.16, 1, 0.3, 1] as const,
      when: 'beforeChildren',
      staggerChildren: 0.055, // Sequentially appears one by one
      delayChildren: 0.04,
    },
  },
};

const cascadingMenuItemVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 16,
    scale: 0.98,
    transition: {
      duration: 0.22,
      ease: [0.32, 0.72, 0, 1] as const,
    },
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.32,
      ease: [0.16, 1, 0.3, 1] as const,
    },
  },
};

const searchResultsCascadeVariants: Variants = {
  hidden: {
    opacity: 0,
    transition: {
      duration: 0.14,
      ease: 'easeOut',
    },
  },
  visible: {
    opacity: 1,
    transition: {
      duration: 0.18,
      when: 'beforeChildren',
      staggerChildren: 0.032,
    },
  },
};

const searchResultItemVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 8,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.22,
      ease: [0.16, 1, 0.3, 1] as const,
    },
  },
};

export function App() {
  const [theme, setTheme] = useState<AppTheme>(() => {
    const saved = readPreference('talmud_theme_3d');
    return (saved as AppTheme) || 'sanctuary-3d';
  });

  const [settings, setSettings] = useState<AppSettings>(loadAppSettings);

  const [uiLang, setUiLang] = useState<UILang>(() => settings.uiLang || 'ka');
  const [dafFontSizeScale, setDafFontSizeScale] = useState<number>(
    () => settings.dafFontSizeScale ?? 100
  );
  const [showAboveDaf, setShowAboveDaf] = useState<boolean>(false);
  const [showBelowDaf, setShowBelowDaf] = useState<boolean>(false);
  const [isDafMobileFullscreen, setIsDafMobileFullscreen] = useState<boolean>(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState<boolean>(false);
  const [isLangDropdownOpen, setIsLangDropdownOpen] = useState<boolean>(false);
  const [isRecentDropdownOpen, setIsRecentDropdownOpen] = useState<boolean>(false);
  const [showReturnToDafPearl, setShowReturnToDafPearl] = useState<boolean>(false);
  const [pearlDirection, setPearlDirection] = useState<'up' | 'down'>('up');

  const LAST_DAF_SESSION_KEY = 'talmud_last_daf_state_v1';
  const initialSessionInfo = useMemo(() => {
    let hasUrlTractate = false;
    let hasUrlDaf = false;
    let tractateId = 'Taanit';
    let dafId = '2a';
    let savedScroll: { scrollY: number; folioScrollTop: number; folioRatio: number } | null = null;

    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const p = params.get('tractate');
      const d = params.get('daf');
      if (p && TRACTATES.some((tr) => tr.id === p)) {
        tractateId = p;
        hasUrlTractate = true;
      }
      if (d && /^\d+[ab]$/.test(d)) {
        dafId = d;
        hasUrlDaf = true;
      }

      if (!hasUrlTractate && !hasUrlDaf) {
        try {
          const rawLast = localStorage.getItem(LAST_DAF_SESSION_KEY);
          if (rawLast) {
            const parsed = JSON.parse(rawLast);
            if (
              parsed &&
              typeof parsed.tractateId === 'string' &&
              TRACTATES.some((tr) => tr.id === parsed.tractateId) &&
              typeof parsed.dafId === 'string' &&
              /^\d+[ab]$/.test(parsed.dafId)
            ) {
              tractateId = parsed.tractateId;
              dafId = parsed.dafId;
              const sY = Math.max(0, Number(parsed.scrollY) || 0);
              const fTop = Math.max(0, Number(parsed.folioScrollTop) || 0);
              const fRatio = Math.max(0, Math.min(1, Number(parsed.folioRatio) || 0));
              if (sY > 10 || fTop > 10 || fRatio > 0.01) {
                savedScroll = { scrollY: sY, folioScrollTop: fTop, folioRatio: fRatio };
              }
            }
          } else {
            const rawRecent = localStorage.getItem('talmud_recently_viewed_v1');
            const recentList = rawRecent ? JSON.parse(rawRecent) : [];
            const firstRecent = Array.isArray(recentList) ? recentList[0] : null;
            if (
              firstRecent &&
              TRACTATES.some((tr) => tr.id === firstRecent.tractateId) &&
              /^\d+[ab]$/.test(String(firstRecent.dafId || ''))
            ) {
              tractateId = firstRecent.tractateId;
              dafId = firstRecent.dafId;
            }
          }
        } catch {
          // ignore storage errors
        }
      }
    }
    const trObj = TRACTATES.find((tr) => tr.id === tractateId) || TRACTATES[0];
    return { tractateId: trObj.id, trObj, dafId, savedScroll };
  }, []);

  const [selectedSederId, setSelectedSederId] = useState<string>('all');
  const [selectedTractateId, setSelectedTractateId] = useState<string>(initialSessionInfo.tractateId);
  const [selectedDafId, setSelectedDafId] = useState<string>(initialSessionInfo.dafId);
  const [pageTurnDirection, setPageTurnDirection] = useState<1 | -1>(1);
  const [restoreScrollTrigger, setRestoreScrollTrigger] = useState<number>(0);
  const pendingSessionScrollRef = useRef<{
    tractateId: string;
    dafId: string;
    scrollY: number;
    folioScrollTop: number;
    folioRatio: number;
  } | null>(
    initialSessionInfo.savedScroll
      ? {
          tractateId: initialSessionInfo.tractateId,
          dafId: initialSessionInfo.dafId,
          ...initialSessionInfo.savedScroll,
        }
      : null
  );
  const latestDafScrollRef = useRef<{
    tractateId: string;
    dafId: string;
    scrollY: number;
    folioScrollTop: number;
    folioRatio: number;
  }>({
    tractateId: initialSessionInfo.tractateId,
    dafId: initialSessionInfo.dafId,
    scrollY: initialSessionInfo.savedScroll?.scrollY || 0,
    folioScrollTop: initialSessionInfo.savedScroll?.folioScrollTop || 0,
    folioRatio: initialSessionInfo.savedScroll?.folioRatio || 0,
  });
  const prevDafSessionKeyRef = useRef<string>(`${initialSessionInfo.tractateId}:${initialSessionInfo.dafId}`);
  const sessionDafScrollMapRef = useRef<
    Map<string, { tractateId: string; dafId: string; scrollY: number; folioScrollTop: number; folioRatio: number }>
  >(new Map());

  // Recently Viewed Talmud Pages persisted in localStorage
  const [recentlyViewedDapim, setRecentlyViewedDapim] = useState<RecentlyViewedDaf[]>(() => {
    try {
      const saved = localStorage.getItem('talmud_recently_viewed_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [recentSortOrder, setRecentSortOrder] = useState<'recent' | 'tractate'>('recent');

  const sortedRecentlyViewedDapim = useMemo(() => {
    if (recentSortOrder === 'recent') {
      return recentlyViewedDapim;
    }
    return [...recentlyViewedDapim].sort((a, b) => {
      const idxA = TRACTATES.findIndex((tr) => tr.id === a.tractateId);
      const idxB = TRACTATES.findIndex((tr) => tr.id === b.tractateId);
      const orderA = idxA === -1 ? 999 : idxA;
      const orderB = idxB === -1 ? 999 : idxB;
      if (orderA !== orderB) return orderA - orderB;
      const numA = parseInt(a.dafId, 10) || 2;
      const numB = parseInt(b.dafId, 10) || 2;
      if (numA !== numB) return numA - numB;
      return a.dafId.localeCompare(b.dafId);
    });
  }, [recentlyViewedDapim, recentSortOrder]);

  const [dafData, setDafData] = useState<DafPageData>(() =>
    getCuratedOrDynamicDaf(
      initialSessionInfo.trObj.id,
      initialSessionInfo.dafId,
      initialSessionInfo.trObj.nameHe,
      initialSessionInfo.trObj.nameKa
    )
  );
  const [loadingDaf, setLoadingDaf] = useState<boolean>(false);

  // Interactive word/sentence selection + dropdown mode
  const [selectedTarget, setSelectedTarget] = useState<SelectedDafTarget | null>(null);
  const [activeMode, setActiveMode] = useState<AnalysisMode>('word-ka');
  const [analysisResult, setAnalysisResult] = useState<WordSentenceAnalysisResult | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState<boolean>(false);
  const [analysisCache, setAnalysisCache] = useState<
    Record<string, WordSentenceAnalysisResult>
  >({});

  // Personal scholar notes & completed dapim persisted in localStorage
  const [notes, setNotes] = useState<ScholarNote[]>(() => {
    try {
      const saved = localStorage.getItem('talmud_scholar_notes');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [completedDapim, setCompletedDapim] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('talmud_completed_dapim');
      return saved ? JSON.parse(saved) : ['Taanit:2a'];
    } catch {
      return ['Taanit:2a'];
    }
  });

  const [highlightedSentenceId, setHighlightedSentenceId] = useState<string | null>(null);
  const [wordExplainStage, setWordExplainStage] = useState<'none' | 'marked' | 'note' | 'deep'>('none');
  const [copiedFloatingSelection, setCopiedFloatingSelection] = useState<boolean>(false);
  const [hasPdfSelectionCapsule, setHasPdfSelectionCapsule] = useState<boolean>(false);
  const [floatingViewportSize, setFloatingViewportSize] = useState<{ w: number; h: number }>(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  useEffect(() => {
    setCopiedFloatingSelection(false);
    if (typeof document === 'undefined' || wordExplainStage !== 'marked' || !selectedTarget) {
      setHasPdfSelectionCapsule(false);
      return;
    }
    const syncCapsuleState = () => {
      setHasPdfSelectionCapsule(Boolean(document.querySelector('[data-selection-capsule="true"]')));
    };
    syncCapsuleState();
    const rafId = window.requestAnimationFrame(syncCapsuleState);
    const onResize = () =>
      setFloatingViewportSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [selectedTarget, wordExplainStage]);

  const [searchHighlightQuery, setSearchHighlightQuery] = useState<string>('');
  const [workspaceTab, setWorkspaceTab] = useState<'daf' | 'controls' | 'study-hub'>('daf');
  const [isGlobalBottomSheetOpen, setIsGlobalBottomSheetOpen] = useState<boolean>(false);
  const [isCascadingSelectorOpen, setIsCascadingSelectorOpen] = useState<boolean>(false);
  const [navDragOffsetY, setNavDragOffsetY] = useState<number>(0);
  const navSwipeRef = useRef<{
    startY: number;
    startX: number;
    lastY: number;
    source: 'pointer' | 'touch';
    axisLocked: 'x' | 'y' | null;
    startedInGroove: boolean;
    didSwipe: boolean;
    collapsedAtStart: boolean;
  } | null>(null);
  const suppressNavClickRef = useRef<boolean>(false);
  // Bottom dock stays visible; a downward pull folds the panel so Kacuna, Prev, Search, Next, and Back-to-Top spheres remain at the bottom edge.
  const [isDockCollapsed, setIsDockCollapsed] = useState<boolean>(false);
  const [talmudNavWidth, setTalmudNavWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? Math.min(760, Math.max(316, window.innerWidth - 16)) : 720
  );
  const dockObserverRef = useRef<ResizeObserver | null>(null);
  const dockPanelRef = useCallback((el: HTMLDivElement | null) => {
    dockObserverRef.current?.disconnect();
    dockObserverRef.current = null;
    if (!el) return;
    if (el.clientWidth > 0) setTalmudNavWidth(el.clientWidth);
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth > 0) setTalmudNavWidth(el.clientWidth);
    });
    ro.observe(el);
    dockObserverRef.current = ro;
  }, []);

  const talmudNavGeo = useMemo(() => {
    const W = Math.max(316, talmudNavWidth);
    const isNarrow = W < 420;
    const isWide = W >= 560;
    const H = isWide ? 102 : 90;
    const topY = isWide ? 28 : 24;

    // Symmetrical upper-left (AI Assistant) & upper-right ("თავში") circular pockets
    const orbD = isNarrow ? 38 : isWide ? 46 : 42;
    const orbR = orbD / 2;
    const orbCy = topY - 4;
    const pGap = isWide ? 4.5 : 3.5;
    const pR = orbR + pGap;
    const outerX = 1.5;
    const lipW = isWide ? 6 : 4.5;
    const lipR = lipW / 2;
    const cxL = outerX + lipW + pR;
    const cxR = W - cxL;

    const rF = isWide ? 9 : 7;
    const dyF = topY + rF - orbCy;
    const dxF = Math.sqrt(Math.max(1, (pR + rF) ** 2 - dyF ** 2));
    const xFL = cxL + dxF;
    const tLx = cxL + dxF * (pR / (pR + rF));
    const tLy = orbCy + dyF * (pR / (pR + rF));
    const xFR = W - xFL;
    const tRx = W - tLx;
    const tRy = tLy;

    const rBot = Math.min(isWide ? 24 : 20, (H - orbCy) * 0.44);

    // Enlarged, slightly raised central Search sphere with curved upper pocket beneath golden crescent
    const searchD = isNarrow ? 66 : isWide ? 76 : 70;
    const searchTop = topY + (isWide ? 15 : 13) - searchD * 0.85;
    const cxM = W / 2;
    const sW = isNarrow ? 36 : isWide ? 48 : 40;
    const pD = isWide ? 18 : 15;
    const sShoulderL = cxM - sW;
    const sShoulderR = cxM + sW;
    const sJ1x = cxM - sW * 0.62;
    const sJ2x = cxM + sW * 0.62;
    const sJy = topY + pD * 0.54;

    const path = [
      `M ${xFL.toFixed(2)} ${topY.toFixed(2)}`,
      `L ${sShoulderL.toFixed(2)} ${topY.toFixed(2)}`,
      `C ${(cxM - sW * 0.8).toFixed(2)} ${topY.toFixed(2)}, ${(cxM - sW * 0.72).toFixed(2)} ${(topY + pD * 0.26).toFixed(2)}, ${sJ1x.toFixed(2)} ${sJy.toFixed(2)}`,
      `C ${(cxM - sW * 0.5).toFixed(2)} ${(topY + pD * 0.92).toFixed(2)}, ${(cxM + sW * 0.5).toFixed(2)} ${(topY + pD * 0.92).toFixed(2)}, ${sJ2x.toFixed(2)} ${sJy.toFixed(2)}`,
      `C ${(cxM + sW * 0.72).toFixed(2)} ${(topY + pD * 0.26).toFixed(2)}, ${(cxM + sW * 0.8).toFixed(2)} ${topY.toFixed(2)}, ${sShoulderR.toFixed(2)} ${topY.toFixed(2)}`,
      `L ${xFR.toFixed(2)} ${topY.toFixed(2)}`,
      `A ${rF} ${rF} 0 0 1 ${tRx.toFixed(2)} ${tRy.toFixed(2)}`,
      `A ${pR} ${pR} 0 0 0 ${(cxR + pR).toFixed(2)} ${orbCy.toFixed(2)}`,
      `A ${lipR} ${lipR} 0 0 1 ${(W - outerX).toFixed(2)} ${orbCy.toFixed(2)}`,
      `L ${(W - outerX).toFixed(2)} ${(H - rBot).toFixed(2)}`,
      `A ${rBot} ${rBot} 0 0 1 ${(W - outerX - rBot).toFixed(2)} ${H.toFixed(2)}`,
      `L ${(outerX + rBot).toFixed(2)} ${H.toFixed(2)}`,
      `A ${rBot} ${rBot} 0 0 1 ${outerX.toFixed(2)} ${(H - rBot).toFixed(2)}`,
      `L ${outerX.toFixed(2)} ${orbCy.toFixed(2)}`,
      `A ${lipR} ${lipR} 0 0 1 ${(cxL - pR).toFixed(2)} ${orbCy.toFixed(2)}`,
      `A ${pR} ${pR} 0 0 0 ${tLx.toFixed(2)} ${tLy.toFixed(2)}`,
      `A ${rF} ${rF} 0 0 1 ${xFL.toFixed(2)} ${topY.toFixed(2)}`,
      'Z',
    ].join(' ');

    const isSm = W >= 608;
    const barInset = isSm ? 16 : 8;
    const pageD = isSm ? 40 : 36;
    const socketD = pageD + 10;
    const pageTopExpanded = Math.round((topY + 14 + H - 6 - socketD) / 2);
    const pageTopCollapsed = H - socketD - 2;
    const pageDyCollapsed = pageTopCollapsed - pageTopExpanded;
    const orbDyCollapsed = pageTopCollapsed - 2 - orbD - (orbCy - orbR);
    const pageDxLeftCollapsed = Math.round(cxL - socketD / 2) - barInset;
    const pageDxRightCollapsed = -pageDxLeftCollapsed;

    return {
      W,
      H,
      topY,
      orbD,
      orbR,
      orbCy,
      cxL,
      cxR,
      searchD,
      searchTop,
      barInset,
      pageD,
      socketD,
      pageTopExpanded,
      pageDyCollapsed,
      orbDyCollapsed,
      pageDxLeftCollapsed,
      pageDxRightCollapsed,
      path,
    };
  }, [talmudNavWidth]);

  const handleTalmudScrollToTop = useCallback(() => {
    window.dispatchEvent(new CustomEvent('talmud-reset-zoom'));
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    document.documentElement.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    document.body.scrollTop = 0;
    if (document.scrollingElement) {
      document.scrollingElement.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
      document.scrollingElement.scrollTop = 0;
    }
    const dafFolio = document.getElementById('talmud-daf-folio-anchor');
    if (dafFolio) {
      dafFolio.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
      dafFolio.scrollTop = 0;
    }
    document
      .querySelectorAll('[data-daf-scroll-pane="true"], .overflow-y-auto')
      .forEach((el) => {
        try {
          (el as HTMLElement).scrollTo({ top: 0, left: 0, behavior: 'smooth' });
          (el as HTMLElement).scrollTop = 0;
        } catch {
          // ignore
        }
      });
    window.dispatchEvent(new CustomEvent('torah-reveal-top-panel'));
    window.dispatchEvent(new CustomEvent('torah-scroll-to-top'));
  }, []);

  const startNavSwipe = useCallback(
    (y: number, x: number, source: 'pointer' | 'touch', target: EventTarget | null) => {
      if (navSwipeRef.current && navSwipeRef.current.source !== source) return;
      const startedInGroove = Boolean(
        (target as HTMLElement | null)?.closest?.('[data-talmud-groove-scroll="true"]')
      );
      navSwipeRef.current = {
        startY: y,
        startX: x,
        lastY: y,
        source,
        axisLocked: null,
        startedInGroove,
        didSwipe: false,
        collapsedAtStart: isDockCollapsed,
      };
    },
    [isDockCollapsed]
  );

  const moveNavSwipe = useCallback((y: number, x: number, source: 'pointer' | 'touch') => {
    const st = navSwipeRef.current;
    if (!st || st.source !== source) return;
    st.lastY = y;
    const dy = y - st.startY;
    const dx = x - st.startX;
    if (st.axisLocked === null && Math.max(Math.abs(dx), Math.abs(dy)) >= 6) {
      if (st.startedInGroove && Math.abs(dx) > Math.abs(dy) * 1.15) {
        st.axisLocked = 'x';
        return;
      }
      if (Math.abs(dy) >= Math.abs(dx)) {
        st.axisLocked = 'y';
        st.didSwipe = true;
      }
    }
    if (st.axisLocked === 'y') {
      if (!st.collapsedAtStart) {
        setNavDragOffsetY(dy >= 0 ? Math.min(78, dy) : Math.max(-36, dy * 0.45));
      } else {
        setNavDragOffsetY(Math.min(0, Math.max(-52, dy)));
      }
    }
  }, []);

  const endNavSwipe = useCallback(
    (y: number | undefined, source: 'pointer' | 'touch') => {
      const st = navSwipeRef.current;
      if (!st || st.source !== source) return;
      const finalY = typeof y === 'number' && !Number.isNaN(y) ? y : st.lastY;
      const dy = finalY - st.startY;
      if (st.axisLocked !== 'x' && (st.didSwipe || Math.abs(dy) >= 22)) {
        suppressNavClickRef.current = true;
        window.setTimeout(() => {
          suppressNavClickRef.current = false;
        }, 60);
        if (!st.collapsedAtStart) {
          if (dy >= 22) {
            if (isGlobalBottomSheetOpen) {
              setIsGlobalBottomSheetOpen(false);
            } else {
              setIsDockCollapsed(true);
            }
          } else if (dy <= -24 && !isGlobalBottomSheetOpen) {
            setIsGlobalBottomSheetOpen(true);
          }
        } else if (dy <= -20) {
          setIsDockCollapsed(false);
        }
      }
      navSwipeRef.current = null;
      setNavDragOffsetY(0);
    },
    [isGlobalBottomSheetOpen]
  );

  useEffect(() => {
    const onWinPointerMove = (e: PointerEvent) => {
      if (navSwipeRef.current?.source === 'pointer') {
        moveNavSwipe(e.clientY, e.clientX, 'pointer');
      }
    };
    const onWinPointerUp = (e: PointerEvent) => {
      if (navSwipeRef.current?.source === 'pointer') {
        endNavSwipe(e.clientY, 'pointer');
      }
    };
    const onWinPointerCancel = () => {
      if (navSwipeRef.current?.source === 'pointer') {
        navSwipeRef.current = null;
        setNavDragOffsetY(0);
      }
    };
    window.addEventListener('pointermove', onWinPointerMove);
    window.addEventListener('pointerup', onWinPointerUp);
    window.addEventListener('pointercancel', onWinPointerCancel);
    return () => {
      window.removeEventListener('pointermove', onWinPointerMove);
      window.removeEventListener('pointerup', onWinPointerUp);
      window.removeEventListener('pointercancel', onWinPointerCancel);
    };
  }, [moveNavSwipe, endNavSwipe]);
  const lastBottomNavClickRef = useRef<number>(0);
  const [voiceAiModalState, setVoiceAiModalState] = useState<{
    isOpen: boolean;
    initialTab: 'voice' | 'ai' | 'gemini' | 'shas';
  }>({ isOpen: false, initialTab: 'voice' });
  const [isOfflineLibraryModalOpen, setIsOfflineLibraryModalOpen] = useState<boolean>(false);
  useEffect(() => {
    const open = () => setIsOfflineLibraryModalOpen(true);
    window.addEventListener('talmud-open-offline-library', open);
    return () => window.removeEventListener('talmud-open-offline-library', open);
  }, []);
  const [isJoystickOpen, setIsJoystickOpen] = useState<boolean>(false);
  const [isStudyCenterCollapsed, setIsStudyCenterCollapsed] = useState<boolean>(false);
  const [activeRealm, setActiveRealm] = useState<SacredRealmId>('talmud');
  const [realmTarget, setRealmTarget] = useState<{ bookId?: string; chapter?: number }>({});
  const [turBookId, setTurBookId] = useState<string>('Tur,_Orach_Chaim');
  const [turSiman, setTurSiman] = useState<number>(1);
  const [turPageDirection, setTurPageDirection] = useState<1 | -1>(1);
  const [citationReturnStack, setCitationReturnStack] = useState<CitationReturnPoint[]>([]);
  const [globalFocusedPane, setGlobalFocusedPane] = useState<{
    paneId: string;
    titleHe: string;
    titleKa: string;
    isMinimized: boolean;
    isMaximized: boolean;
  } | null>(null);

  useEffect(() => {
    const onFocus = (e: Event) => {
      const detail = (
        e as CustomEvent<{
          paneId: string;
          titleHe: string;
          titleKa: string;
          isMinimized: boolean;
          isMaximized: boolean;
        }>
      ).detail;
      if (detail) {
        setGlobalFocusedPane(detail);
      }
    };
    const onOpenBottomSheet = () => {
      setIsGlobalBottomSheetOpen(true);
    };
    window.addEventListener('global-daf-pane-focus', onFocus);
    window.addEventListener('global-open-bottom-sheet', onOpenBottomSheet);
    return () => {
      window.removeEventListener('global-daf-pane-focus', onFocus);
      window.removeEventListener('global-open-bottom-sheet', onOpenBottomSheet);
    };
  }, []);
  const [pendingReturnRestore, setPendingReturnRestore] = useState<
    | (CitationReturnPoint & {
        restoreTrigger: number;
        seq: number;
        pdfRowId?: string | null;
        pdfSelectedRange?: { startIdx: number; endIdx: number } | null;
        sentenceId?: string | null;
        elementId?: string | null;
        windowScrollY?: number;
        labelKa?: string;
      })
    | null
  >(null);

  const handleRecordCitationReturnPoint = useCallback(
    (origin: {
      fromBookId?: string;
      fromBookNameKa?: string;
      fromBookNameHe?: string;
      fromChapter?: number;
      fromSectionId?: string | null;
      fromSentenceId?: string | null;
      fromElementId?: string | null;
      fromPdfRowId?: string | null;
      fromPdfSelectedRange?: { startIdx: number; endIdx: number } | null;
      fromWindowScrollY: number;
      sourceLabelKa: string;
      sourceLabelHe?: string;
      targetLabelKa?: string;
    }) => {
      const tr = TRACTATES.find((item) => item.id === selectedTractateId) || TRACTATES[0];
      const point: CitationReturnPoint = {
        id: `ret-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        fromRealm: activeRealm,
        fromTractateId: tr.id,
        fromTractateNameKa: tr.nameKa,
        fromTractateNameHe: tr.nameHe,
        fromDafId: selectedDafId,
        fromBookId: origin.fromBookId,
        fromBookNameKa: origin.fromBookNameKa,
        fromBookNameHe: origin.fromBookNameHe,
        fromChapter: origin.fromChapter,
        fromSectionId: origin.fromSectionId ?? null,
        fromSentenceId: origin.fromSentenceId ?? null,
        fromElementId: origin.fromElementId ?? null,
        fromPdfRowId: origin.fromPdfRowId ?? null,
        fromPdfSelectedRange: origin.fromPdfSelectedRange ?? null,
        fromWindowScrollY:
          typeof origin.fromWindowScrollY === 'number'
            ? origin.fromWindowScrollY
            : typeof window !== 'undefined'
              ? window.scrollY
              : 0,
        sourceLabelKa: origin.sourceLabelKa,
        sourceLabelHe: origin.sourceLabelHe,
        targetLabelKa: origin.targetLabelKa,
        timestamp: Date.now(),
      };
      setCitationReturnStack((prev) => [point, ...prev.slice(0, 14)]);
    },
    [activeRealm, selectedTractateId, selectedDafId]
  );

  const handleReturnToCitationOrigin = useCallback(() => {
    if (citationReturnStack.length === 0) return;
    const [top, ...rest] = citationReturnStack;
    setCitationReturnStack(rest);

    const targetRealm = (top.fromRealm as SacredRealmId) || 'talmud';
    setActiveRealm(targetRealm);

    if (targetRealm === 'talmud') {
      setSelectedSederId('all');
      setSelectedTractateId(top.fromTractateId);
      setSelectedDafId(top.fromDafId);
      const tr =
        TRACTATES.find((item) => item.id === top.fromTractateId) || TRACTATES[0];
      const instantBase = getCuratedOrDynamicDaf(
        tr.id,
        top.fromDafId,
        tr.nameHe,
        tr.nameKa
      );
      const instantComms = getBuiltinSefariaCommentaries(tr.id, top.fromDafId);
      setDafData({
        ...instantBase,
        allCommentaries:
          instantBase.allCommentaries && instantBase.allCommentaries.length > 0
            ? instantBase.allCommentaries
            : instantComms,
      });
    } else if (top.fromBookId) {
      setRealmTarget({ bookId: top.fromBookId, chapter: top.fromChapter || 1 });
    }

    const nowSeq = Date.now();
    setPendingReturnRestore({
      ...top,
      restoreTrigger: nowSeq,
      seq: nowSeq,
      pdfRowId: top.fromPdfRowId,
      pdfSelectedRange: top.fromPdfSelectedRange,
      sentenceId: top.fromSentenceId,
      elementId: top.fromElementId,
      windowScrollY: top.fromWindowScrollY,
      labelKa: top.sourceLabelKa,
    });

    const restoreExactDomPosition = () => {
      if (top.fromElementId) {
        const el = document.getElementById(top.fromElementId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return;
        }
      }
      if (top.fromSentenceId) {
        const sentEl = document.getElementById(`daf-sent-${top.fromSentenceId}`);
        if (sentEl) {
          sentEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          setHighlightedSentenceId(top.fromSentenceId);
          return;
        }
      }
      if (typeof top.fromWindowScrollY === 'number') {
        window.scrollTo({ top: top.fromWindowScrollY, behavior: 'smooth' });
      }
    };

    requestAnimationFrame(restoreExactDomPosition);
    setTimeout(restoreExactDomPosition, 180);
    setTimeout(restoreExactDomPosition, 420);
  }, [citationReturnStack]);
  const [isGlobeOpen, setIsGlobeOpen] = useState<boolean>(true);
  const [floatingSourceDafRequest, setFloatingSourceDafRequest] =
    useState<FloatingSourceDafRequest | null>(null);
  const [isLogoMenuOpen, setIsLogoMenuOpen] = useState<boolean>(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [isDedicationModalOpen, setIsDedicationModalOpen] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<RegisteredScholarUser | null>(() => {
    try {
      const saved = localStorage.getItem('talmud_registered_user_v1');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [activeDedication, setActiveDedication] = useState<StudyDedicationItem>({
    id: 'ded-default',
    type: 'leilui-nishmat',
    typeLabelKa: 'სულის მოსამაღლებლად (לעילוי נשמת)',
    typeLabelHe: 'לעילוי נשמת',
    honoreeNameKa: 'მარან რავ ოვაдия იოსეფი ბენ გორჯია და ყველა წმინდა ცადიკი',
    honoreeNameHe: 'מרן עובדיה בן גורג׳יה זצוק״ל',
    sponsorNameKa: 'ბეთ-მიდრაშის საზოგადოება',
    noteKa: 'დღევანდელი სწავლა ეძღვნება სულის საოხად და მთელი ისრაელის კეთილდღეობისთვის.',
  });
  const [isOnlineStatus, setIsOnlineStatus] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [offlineCachedCount, setOfflineCachedCount] = useState<number>(0);
  const [globalBottomSearchQuery, setGlobalBottomSearchQuery] = useState<string>('');
  const [topTractates30Days, setTopTractates30Days] = useState<TopTractateStat[]>(() =>
    getTopSearchedTractates30Days(5)
  );
  const [isBottomSearchFocused, setIsBottomSearchFocused] = useState<boolean>(false);
  const bottomSearchInputRef = useRef<HTMLInputElement>(null);

  // Dedicated Real-time Georgian Voice-to-Text state for Search Bar
  const [isRealtimeVoiceActive, setIsRealtimeVoiceActive] = useState<boolean>(false);
  const realtimeSpeechRecRef = useRef<any>(null);

  const handleToggleRealtimeVoiceSearch = useCallback(() => {
    if (isRealtimeVoiceActive && realtimeSpeechRecRef.current) {
      try {
        realtimeSpeechRecRef.current.stop();
      } catch {
        // ignore
      }
      realtimeSpeechRecRef.current = null;
      setIsRealtimeVoiceActive(false);
      return;
    }

    if (typeof window === 'undefined') return;
    const win = window as any;
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = 'ka-GE'; // Real-time Georgian voice-to-text
      rec.continuous = true;
      rec.interimResults = true;

      // Expand bottom drawer so user sees search bar live
      setIsGlobalBottomSheetOpen(true);
      setIsBottomSearchFocused(true);

      rec.onresult = (event: any) => {
        let finalTranscript = '';
        let interimTranscript = '';
        for (let i = 0; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript + ' ';
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }
        const text = (finalTranscript + interimTranscript).trim();
        if (text) {
          setGlobalBottomSearchQuery(text);
          setSearchHighlightQuery(text);
        }
      };

      rec.onerror = () => {
        setIsRealtimeVoiceActive(false);
        realtimeSpeechRecRef.current = null;
      };

      rec.onend = () => {
        setIsRealtimeVoiceActive(false);
        realtimeSpeechRecRef.current = null;
      };

      rec.start();
      realtimeSpeechRecRef.current = rec;
      setIsRealtimeVoiceActive(true);
    } catch {
      setIsRealtimeVoiceActive(false);
    }
  }, [isRealtimeVoiceActive]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        !e.repeat &&
        e.ctrlKey &&
        e.shiftKey &&
        !e.altKey &&
        !e.metaKey &&
        (e.code === 'KeyS' || e.key.toLowerCase() === 's')
      ) {
        e.preventDefault();
        handleToggleRealtimeVoiceSearch();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleToggleRealtimeVoiceSearch]);

  const handleExecuteSearch = useCallback(() => {
    const q = globalBottomSearchQuery.trim();
    if (!q) {
      bottomSearchInputRef.current?.focus();
      return;
    }
    setSearchHighlightQuery(q);

    // 1. Check if matching any tractate name
    const matchTr = TRACTATES.find(
      (tr) =>
        tr.nameKa.toLowerCase().includes(q.toLowerCase()) ||
        tr.nameHe.includes(q) ||
        tr.nameEn.toLowerCase().includes(q.toLowerCase())
    );
    if (matchTr) {
      recordTractateSearch(matchTr.id);
      setTopTractates30Days(getTopSearchedTractates30Days(5));
      if (activeRealm !== 'talmud') setActiveRealm('talmud');
      if (matchTr.id !== selectedTractateId) {
        setSelectedTractateId(matchTr.id);
        setSelectedDafId('2a');
      }
      setIsGlobalBottomSheetOpen(false);
      return;
    }

    // 2. Check if matching any sentence on current daf
    const allSentences = [
      ...(dafData.mishnah || []),
      ...(dafData.gemara || []),
      ...(dafData.rashi || []),
      ...(dafData.tosafot || []),
    ];
    const matchSent = allSentences.find(
      (s) =>
        (s.translationKa || '').toLowerCase().includes(q.toLowerCase()) ||
        (s.hebrewText || '').includes(q)
    );
    if (matchSent) {
      setHighlightedSentenceId(matchSent.id);
      setIsGlobalBottomSheetOpen(false);
      const anchorEl = document.getElementById('talmud-daf-folio-anchor');
      if (anchorEl) {
        anchorEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return;
    }

    // 3. If no local match, open AI & global search modal with the query
    setVoiceAiModalState({ isOpen: true, initialTab: 'ai' });
    setIsGlobalBottomSheetOpen(false);
  }, [globalBottomSearchQuery, selectedTractateId, activeRealm, dafData]);

  useEffect(() => {
    return () => {
      if (realtimeSpeechRecRef.current) {
        try {
          realtimeSpeechRecRef.current.stop();
        } catch {
          // ignore
        }
        realtimeSpeechRecRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const syncOfflineCount = async () => {
      await pruneStaleOfflineCache();
      const st = await getAllOfflineStorageStats();
      setOfflineCachedCount(st.totalDapimCount);
    };
    void syncOfflineCount();
    const onOnline = () => setIsOnlineStatus(true);
    const onOffline = () => setIsOnlineStatus(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('talmud-offline-updated', syncOfflineCount);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('talmud-offline-updated', syncOfflineCount);
    };
  }, []);

  // Cache of the active Mishnah at the end of each Daf (keyed by `${tractateId}:${dafId}`)
  const activeMishnahByDafRef = useRef<Record<string, TalmudSentence[]>>({});

  const isDark = theme === 'sanctuary-3d' || theme === 'royal-sapphire';
  const t = UI_STRINGS[uiLang] || UI_STRINGS.ka;

  const cycleNextTheme = useCallback(() => {
    setTheme((prev) => {
      const isCurrentlyDark = prev === 'sanctuary-3d' || prev === 'royal-sapphire';
      return isCurrentlyDark ? 'parchment-day' : 'sanctuary-3d';
    });
  }, []);

  const handleUpdateSettings = (next: AppSettings) => {
    setSettings(next);
    if (typeof next.dafFontSizeScale === 'number') {
      setDafFontSizeScale(next.dafFontSizeScale);
    }
    if (next.uiLang !== uiLang) {
      setUiLang(next.uiLang);
    }
    try {
      localStorage.setItem('talmud_app_settings_v2', JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleChangeDafFontSizeScale = useCallback((nextScale: number) => {
    const clamped = Math.max(70, Math.min(180, Math.round(nextScale)));
    setDafFontSizeScale(clamped);
    setSettings((prev) => {
      const updated = { ...prev, dafFontSizeScale: clamped };
      try {
        localStorage.setItem('talmud_app_settings_v2', JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
  }, []);

  const handleToggleKacunaAutoSpeak = useCallback(() => {
    setSettings((prev) => {
      const updated = {
        ...prev,
        enableKacunaAutoSpeak: !(prev.enableKacunaAutoSpeak ?? false),
      };
      try {
        localStorage.setItem('talmud_app_settings_v2', JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
  }, []);

  const handleToggleSettingFlag = useCallback(
    (key: 'enableDhInteractionDimming' | 'enableInPlaceCommentaryPopup') => {
      setSettings((prev) => {
        const updated = {
          ...prev,
          [key]: !Boolean(prev[key]),
        };
        try {
          localStorage.setItem('talmud_app_settings_v2', JSON.stringify(updated));
        } catch {
          // ignore
        }
        return updated;
      });
    },
    []
  );

  // Live 3D/Canvas and Font Zoom synchronization state
  const [liveTalmudZoomScale, setLiveTalmudZoomScale] = useState<number>(1);

  useEffect(() => {
    const onZoomState = (e: Event) => {
      const detail = (e as CustomEvent<{ scale?: number }>).detail;
      if (detail && typeof detail.scale === 'number') {
        setLiveTalmudZoomScale(detail.scale);
      }
    };
    window.addEventListener('talmud-zoom-state-change', onZoomState);
    return () => window.removeEventListener('talmud-zoom-state-change', onZoomState);
  }, []);

  const handleStepZoomIn = useCallback(() => {
    window.dispatchEvent(
      new CustomEvent('talmud-zoom-step', {
        detail: { delta: 0.15 },
      })
    );
    handleChangeDafFontSizeScale(dafFontSizeScale + 6);
  }, [dafFontSizeScale, handleChangeDafFontSizeScale]);

  const handleStepZoomOut = useCallback(() => {
    window.dispatchEvent(
      new CustomEvent('talmud-zoom-step', {
        detail: { delta: -0.15 },
      })
    );
    handleChangeDafFontSizeScale(dafFontSizeScale - 6);
  }, [dafFontSizeScale, handleChangeDafFontSizeScale]);

  const handleResetZoomScale = useCallback(() => {
    window.dispatchEvent(new CustomEvent('talmud-reset-zoom'));
    handleChangeDafFontSizeScale(100);
    setLiveTalmudZoomScale(1);
  }, [handleChangeDafFontSizeScale]);

  useEffect(() => {
    writePreference('talmud_theme_3d', theme);
  }, [theme]);

  useEffect(() => {
    writePreference('talmud_ui_lang', uiLang);
    document.documentElement.lang = uiLang;
    setSettings((prev) => {
      const updated = { ...prev, uiLang };
      try {
        localStorage.setItem('talmud_app_settings_v2', JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
  }, [uiLang]);

  // Dynamic Header & Bottom Navigation Bar visibility synchronized with scrolling
  const [hideBarsOnScroll, setHideBarsOnScroll] = useState<boolean>(false);
  const hideBarsOnScrollRef = useRef<boolean>(false);
  hideBarsOnScrollRef.current = hideBarsOnScroll;
  const [isDafSearchOpen, setIsDafSearchOpen] = useState<boolean>(false);
  const isDafSearchOpenRef = useRef<boolean>(false);
  const [isGazeHudOpen, setIsGazeHudOpen] = useState<boolean>(false);
  const isGazeHudOpenRef = useRef<boolean>(false);
  const [isAudioSyncOpen, setIsAudioSyncOpen] = useState<boolean>(false);
  const isAudioSyncOpenRef = useRef<boolean>(false);
  const hideBarsBeforeSearchRef = useRef<boolean>(false);
  const [isScrolledCompact, setIsScrolledCompact] = useState<boolean>(false);
  const lastScrollPosRef = useRef<Map<EventTarget, number>>(new Map());
  const scrollDeltaAccumRef = useRef<number>(0);
  const manualRevealLockUntilRef = useRef<number>(0);
  const touchStartYRef = useRef<number | null>(null);
  const isGlobeOpenRef = useRef<boolean>(isGlobeOpen);
  isGlobeOpenRef.current = isGlobeOpen;
  const activeRealmRef = useRef<SacredRealmId>(activeRealm);
  activeRealmRef.current = activeRealm;

  useEffect(() => {
    const syncTopDrawerBars = (wasAnyOpen: boolean, isAnyOpen: boolean) => {
      if (!wasAnyOpen && isAnyOpen) {
        hideBarsBeforeSearchRef.current = hideBarsOnScrollRef.current;
      } else if (wasAnyOpen && !isAnyOpen) {
        scrollDeltaAccumRef.current = 0;
        touchStartYRef.current = null;
        setHideBarsOnScroll(hideBarsBeforeSearchRef.current);
      }
    };
    const onDafSearchState = (e: Event) => {
      const nextOpen = Boolean((e as CustomEvent<{ open?: boolean }>).detail?.open);
      if (nextOpen === isDafSearchOpenRef.current) return;
      const wasAny =
        isDafSearchOpenRef.current || isGazeHudOpenRef.current || isAudioSyncOpenRef.current;
      isDafSearchOpenRef.current = nextOpen;
      setIsDafSearchOpen(nextOpen);
      const isAny =
        isDafSearchOpenRef.current || isGazeHudOpenRef.current || isAudioSyncOpenRef.current;
      syncTopDrawerBars(wasAny, isAny);
    };
    const onGazeHudState = (e: Event) => {
      const nextOpen = Boolean((e as CustomEvent<{ open?: boolean }>).detail?.open);
      if (nextOpen === isGazeHudOpenRef.current) return;
      const wasAny =
        isDafSearchOpenRef.current || isGazeHudOpenRef.current || isAudioSyncOpenRef.current;
      isGazeHudOpenRef.current = nextOpen;
      setIsGazeHudOpen(nextOpen);
      const isAny =
        isDafSearchOpenRef.current || isGazeHudOpenRef.current || isAudioSyncOpenRef.current;
      syncTopDrawerBars(wasAny, isAny);
    };
    const onAudioSyncState = (e: Event) => {
      const nextOpen = Boolean((e as CustomEvent<{ open?: boolean }>).detail?.open);
      if (nextOpen === isAudioSyncOpenRef.current) return;
      const wasAny =
        isDafSearchOpenRef.current || isGazeHudOpenRef.current || isAudioSyncOpenRef.current;
      isAudioSyncOpenRef.current = nextOpen;
      setIsAudioSyncOpen(nextOpen);
      const isAny =
        isDafSearchOpenRef.current || isGazeHudOpenRef.current || isAudioSyncOpenRef.current;
      syncTopDrawerBars(wasAny, isAny);
    };
    window.addEventListener('talmud-daf-search-state', onDafSearchState);
    window.addEventListener('talmud-gaze-hud-state', onGazeHudState);
    window.addEventListener('talmud-audio-sync-state', onAudioSyncState);
    return () => {
      window.removeEventListener('talmud-daf-search-state', onDafSearchState);
      window.removeEventListener('talmud-gaze-hud-state', onGazeHudState);
      window.removeEventListener('talmud-audio-sync-state', onAudioSyncState);
    };
  }, []);

  const handleRevealBothBars = useCallback(() => {
    manualRevealLockUntilRef.current = Date.now() + 900;
    scrollDeltaAccumRef.current = 0;
    touchStartYRef.current = null;
    hideBarsBeforeSearchRef.current = false;
    setHideBarsOnScroll(false);
    setIsScrolledCompact(false);
  }, []);

  // Guarantee top panel is visible by default whenever entering Torah interface (or switching realms / closing Globe)
  useEffect(() => {
    manualRevealLockUntilRef.current = Date.now() + 900;
    scrollDeltaAccumRef.current = 0;
    touchStartYRef.current = null;
    hideBarsBeforeSearchRef.current = false;
    setHideBarsOnScroll(false);
    setIsScrolledCompact(false);

    const currentKey = `${selectedTractateId}:${selectedDafId}`;
    if (prevDafSessionKeyRef.current !== currentKey) {
      const prevSnap = latestDafScrollRef.current;
      if (`${prevSnap.tractateId}:${prevSnap.dafId}` === prevDafSessionKeyRef.current) {
        sessionDafScrollMapRef.current.set(prevDafSessionKeyRef.current, { ...prevSnap });
      }
      const savedIncoming = sessionDafScrollMapRef.current.get(currentKey);
      if (
        activeRealm === 'talmud' &&
        !isGlobeOpen &&
        savedIncoming &&
        (savedIncoming.scrollY > 10 || savedIncoming.folioScrollTop > 10 || savedIncoming.folioRatio > 0.01)
      ) {
        pendingSessionScrollRef.current = { ...savedIncoming };
      } else {
        pendingSessionScrollRef.current = null;
      }
    }

    const hasPendingRestore =
      activeRealm === 'talmud' &&
      !isGlobeOpen &&
      pendingSessionScrollRef.current &&
      pendingSessionScrollRef.current.tractateId === selectedTractateId &&
      pendingSessionScrollRef.current.dafId === selectedDafId;
    if (typeof window !== 'undefined' && !hasPendingRestore) {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      const fEl = document.getElementById('talmud-daf-folio-anchor');
      if (fEl) {
        fEl.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      }
    }
  }, [activeRealm, isGlobeOpen, selectedTractateId, selectedDafId]);

  // Continuously save last-visited Talmud Daf + scroll position (including on Globe exit, realm switch, or unexpected browser exit)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const currentKey = `${selectedTractateId}:${selectedDafId}`;
    if (prevDafSessionKeyRef.current !== currentKey) {
      prevDafSessionKeyRef.current = currentKey;
      const savedIncoming = sessionDafScrollMapRef.current.get(currentKey);
      latestDafScrollRef.current = savedIncoming
        ? { ...savedIncoming }
        : {
            tractateId: selectedTractateId,
            dafId: selectedDafId,
            scrollY: 0,
            folioScrollTop: 0,
            folioRatio: 0,
          };
      try {
        localStorage.setItem(
          LAST_DAF_SESSION_KEY,
          JSON.stringify({ ...latestDafScrollRef.current, timestamp: Date.now() })
        );
      } catch {
        // ignore
      }
    }

    const captureAndSave = () => {
      if (activeRealm !== 'talmud' || isGlobeOpen) return;
      const scrollY = Math.max(0, Math.round(window.scrollY || document.documentElement.scrollTop || 0));
      const folioEl = document.getElementById('talmud-daf-folio-anchor');
      const folioScrollTop = folioEl ? Math.max(0, Math.round(folioEl.scrollTop)) : 0;
      const folioMax = folioEl ? Math.max(1, folioEl.scrollHeight - folioEl.clientHeight) : 1;
      const folioRatio = folioEl ? Number(Math.min(1, Math.max(0, folioEl.scrollTop / folioMax)).toFixed(4)) : 0;
      const snapshot = {
        tractateId: selectedTractateId,
        dafId: selectedDafId,
        scrollY,
        folioScrollTop,
        folioRatio,
      };
      latestDafScrollRef.current = snapshot;
      sessionDafScrollMapRef.current.set(currentKey, snapshot);
      try {
        localStorage.setItem(LAST_DAF_SESSION_KEY, JSON.stringify({ ...snapshot, timestamp: Date.now() }));
      } catch {
        // ignore
      }
    };

    if (activeRealm === 'talmud' && !isGlobeOpen) {
      try {
        localStorage.setItem(
          LAST_DAF_SESSION_KEY,
          JSON.stringify({
            ...latestDafScrollRef.current,
            tractateId: selectedTractateId,
            dafId: selectedDafId,
            timestamp: Date.now(),
          })
        );
      } catch {
        // ignore
      }
    } else if (
      latestDafScrollRef.current.tractateId === selectedTractateId &&
      latestDafScrollRef.current.dafId === selectedDafId &&
      (latestDafScrollRef.current.scrollY > 10 ||
        latestDafScrollRef.current.folioScrollTop > 10 ||
        latestDafScrollRef.current.folioRatio > 0.01)
    ) {
      pendingSessionScrollRef.current = { ...latestDafScrollRef.current };
    }

    let timer: number | null = null;
    const onScrollDebounced = () => {
      if (activeRealm !== 'talmud' || isGlobeOpen) return;
      const scrollY = Math.max(0, Math.round(window.scrollY || document.documentElement.scrollTop || 0));
      const fEl = document.getElementById('talmud-daf-folio-anchor');
      const folioScrollTop = fEl ? Math.max(0, Math.round(fEl.scrollTop)) : 0;
      const folioMax = fEl ? Math.max(1, fEl.scrollHeight - fEl.clientHeight) : 1;
      const folioRatio = fEl ? Number(Math.min(1, Math.max(0, fEl.scrollTop / folioMax)).toFixed(4)) : 0;
      const snapshot = {
        tractateId: selectedTractateId,
        dafId: selectedDafId,
        scrollY,
        folioScrollTop,
        folioRatio,
      };
      latestDafScrollRef.current = snapshot;
      sessionDafScrollMapRef.current.set(currentKey, snapshot);
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(captureAndSave, 140);
    };
    const onUrgentExit = () => captureAndSave();
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') captureAndSave();
    };

    const folioEl = document.getElementById('talmud-daf-folio-anchor');
    window.addEventListener('scroll', onScrollDebounced, { passive: true });
    folioEl?.addEventListener('scroll', onScrollDebounced, { passive: true });
    window.addEventListener('pagehide', onUrgentExit);
    window.addEventListener('beforeunload', onUrgentExit);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      if (timer) window.clearTimeout(timer);
      window.removeEventListener('scroll', onScrollDebounced);
      folioEl?.removeEventListener('scroll', onScrollDebounced);
      window.removeEventListener('pagehide', onUrgentExit);
      window.removeEventListener('beforeunload', onUrgentExit);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [activeRealm, isGlobeOpen, selectedTractateId, selectedDafId]);

  // Restore saved scroll position when entering/returning to the last-visited Talmud Daf
  useEffect(() => {
    if (typeof window === 'undefined' || activeRealm !== 'talmud' || isGlobeOpen) return;
    const pending = pendingSessionScrollRef.current;
    if (!pending || pending.tractateId !== selectedTractateId || pending.dafId !== selectedDafId) {
      return;
    }
    if (pending.scrollY <= 10 && pending.folioScrollTop <= 10 && pending.folioRatio <= 0.01) {
      pendingSessionScrollRef.current = null;
      return;
    }
    pendingSessionScrollRef.current = null;
    const sessionKey = `${selectedTractateId}:${selectedDafId}`;
    (window as any).__talmudRestoringLastSessionScroll = sessionKey;

    let cancelled = false;
    const cancelOnUserScroll = () => {
      cancelled = true;
    };
    window.addEventListener('wheel', cancelOnUserScroll, { passive: true, once: true });
    window.addEventListener('touchstart', cancelOnUserScroll, { passive: true, once: true });

    const applyScrollRestore = () => {
      if (cancelled) return;
      const folioEl = document.getElementById('talmud-daf-folio-anchor');
      if (isDafMobileFullscreen && folioEl) {
        const targetTop =
          pending.folioScrollTop > 10
            ? pending.folioScrollTop
            : Math.round(pending.folioRatio * Math.max(0, folioEl.scrollHeight - folioEl.clientHeight));
        if (targetTop > 0) folioEl.scrollTo({ top: targetTop, behavior: 'auto' });
      } else if (pending.scrollY > 10) {
        window.scrollTo({ top: pending.scrollY, behavior: 'auto' });
      }
    };

    const rafId = window.requestAnimationFrame(applyScrollRestore);
    const t1 = window.setTimeout(applyScrollRestore, 160);
    const t2 = window.setTimeout(applyScrollRestore, 480);
    const tClear = window.setTimeout(() => {
      if ((window as any).__talmudRestoringLastSessionScroll === sessionKey) {
        delete (window as any).__talmudRestoringLastSessionScroll;
      }
    }, 750);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(tClear);
      window.removeEventListener('wheel', cancelOnUserScroll);
      window.removeEventListener('touchstart', cancelOnUserScroll);
    };
  }, [activeRealm, isGlobeOpen, selectedTractateId, selectedDafId, isDafMobileFullscreen]);

  useEffect(() => {
    const handleRevealAndScrollTop = () => {
      handleRevealBothBars();
      window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
      document.documentElement.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
      document.body.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
      if (document.scrollingElement) {
        document.scrollingElement.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
      }
      const dafFolio = document.getElementById('talmud-daf-folio-anchor');
      if (dafFolio) {
        dafFolio.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
      }
      document
        .querySelectorAll('[data-daf-scroll-pane="true"], .overflow-y-auto')
        .forEach((el) => {
          try {
            (el as HTMLElement).scrollTo({ top: 0, left: 0, behavior: 'smooth' });
          } catch {
            // ignore
          }
        });
    };
    window.addEventListener('torah-reveal-top-panel', handleRevealAndScrollTop);
    window.addEventListener('torah-scroll-to-top', handleRevealAndScrollTop);
    return () => {
      window.removeEventListener('torah-reveal-top-panel', handleRevealAndScrollTop);
      window.removeEventListener('torah-scroll-to-top', handleRevealAndScrollTop);
    };
  }, [handleRevealBothBars]);

  // Synchronize documentElement dark mode class with current theme
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', isDark);
    }
  }, [isDark]);

  // Fullscreen Daf on Mobile & Desktop (დაფის გაშლა მთლიან მობილურის ეკრანზე — In-App Pure Viewport Fullscreen)
  const handleToggleDafFullscreen = useCallback(() => {
    setIsDafMobileFullscreen((prev) => !prev);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isDafMobileFullscreen) {
        setIsDafMobileFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDafMobileFullscreen]);

  useEffect(() => {
    const handler = () => handleToggleDafFullscreen();
    window.addEventListener('global-toggle-daf-fullscreen', handler);
    return () => window.removeEventListener('global-toggle-daf-fullscreen', handler);
  }, [handleToggleDafFullscreen]);

  // Monitor scroll position to show/hide the floating Pearl "Return to Talmud Daf" button
  // AND dynamically hide/show BOTH the fixed top header & fixed bottom bar in 100% sync with scrolling
  useEffect(() => {
    const isIgnoredControlTarget = (target: EventTarget | null): boolean => {
      if (!(target instanceof HTMLElement)) return false;
      return Boolean(
        target.closest('header') ||
          target.closest('[data-daf-search-panel="true"]') ||
          target.closest('[data-modern-dock="true"]') ||
          target.closest('[data-searchable-select-portal="true"]') ||
          target.closest('[data-globe-control="true"]') ||
          target.classList.contains('marquee-auto-scroll') ||
          target.classList.contains('marquee-text-wrap')
      );
    };

    let dafVisRaf = 0;
    const checkDafVisibility = () => {
      dafVisRaf = 0;
      if (isGlobeOpenRef.current || activeRealmRef.current === 'sefaria-ka') return;
      const winY = window.scrollY || document.documentElement.scrollTop || 0;
      const el = document.getElementById('talmud-daf-folio-anchor');
      if (!el) {
        const shouldShow = winY > 150;
        setShowReturnToDafPearl((prev) => (prev === shouldShow ? prev : shouldShow));
        if (shouldShow) setPearlDirection('up');
        return;
      }
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const isScrolledPastTop = r.top < -120 || winY > 220;
      const isScrolledBelowView = r.top > vh * 0.48;
      if (isScrolledPastTop) {
        setPearlDirection((prev) => (prev === 'up' ? prev : 'up'));
        setShowReturnToDafPearl((prev) => (prev ? prev : true));
      } else if (isScrolledBelowView) {
        setPearlDirection((prev) => (prev === 'down' ? prev : 'down'));
        setShowReturnToDafPearl((prev) => (prev ? prev : true));
      } else {
        setShowReturnToDafPearl((prev) => (prev ? false : prev));
      }
    };

    const scheduleCheckDafVisibility = () => {
      if (!dafVisRaf) {
        dafVisRaf = requestAnimationFrame(checkDafVisibility);
      }
    };

    const handleDynamicScroll = (e?: Event) => {
      if (isGlobeOpenRef.current || activeRealmRef.current === 'sefaria-ka') return;
      scheduleCheckDafVisibility();
      if (Date.now() < manualRevealLockUntilRef.current) return;

      const target = (e?.target as HTMLElement | Document | Window) || window;
      if (isIgnoredControlTarget(target)) return;

      let currentY = 0;
      if (
        target === window ||
        target === document ||
        target === document.documentElement ||
        target === document.body
      ) {
        currentY = window.scrollY || document.documentElement.scrollTop || 0;
        const compact = currentY > 36;
        setIsScrolledCompact((prev) => (prev === compact ? prev : compact));
      } else if (target instanceof HTMLElement) {
        currentY = target.scrollTop || 0;
      }

      const prevY = lastScrollPosRef.current.get(target) ?? currentY;
      const delta = currentY - prevY;
      lastScrollPosRef.current.set(target, currentY);

      if (Math.abs(delta) < 2) return;

      if (
        isDafSearchOpenRef.current ||
        isGazeHudOpenRef.current ||
        isAudioSyncOpenRef.current
      )
        return;

      const winY = window.scrollY || document.documentElement.scrollTop || 0;
      if (winY < 16 && currentY < 16 && delta < 0) {
        scrollDeltaAccumRef.current = 0;
        setHideBarsOnScroll((prev) => (prev ? false : prev));
        return;
      }

      if (
        (delta > 0 && scrollDeltaAccumRef.current < 0) ||
        (delta < 0 && scrollDeltaAccumRef.current > 0)
      ) {
        scrollDeltaAccumRef.current = delta;
      } else {
        scrollDeltaAccumRef.current += delta;
      }

      if (scrollDeltaAccumRef.current > 18) {
        setHideBarsOnScroll((prev) => (prev ? prev : true));
        scrollDeltaAccumRef.current = 0;
      } else if (scrollDeltaAccumRef.current < -14) {
        setHideBarsOnScroll((prev) => (prev ? false : prev));
        scrollDeltaAccumRef.current = 0;
      }
    };

    const handleWheelGlobal = (e: WheelEvent) => {
      if (
        isGlobeOpenRef.current ||
        activeRealmRef.current === 'sefaria-ka' ||
        isDafSearchOpenRef.current ||
        isGazeHudOpenRef.current ||
        isAudioSyncOpenRef.current
      )
        return;
      if (Date.now() < manualRevealLockUntilRef.current) return;
      if (e.ctrlKey || e.metaKey) return;
      if (isIgnoredControlTarget(e.target)) return;
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;

      if (e.deltaY > 18) {
        setHideBarsOnScroll(true);
      } else if (e.deltaY < -14) {
        setHideBarsOnScroll(false);
      }
    };

    const handleTouchStartGlobal = (e: TouchEvent) => {
      if (
        isGlobeOpenRef.current ||
        activeRealmRef.current === 'sefaria-ka' ||
        isDafSearchOpenRef.current ||
        isGazeHudOpenRef.current ||
        isAudioSyncOpenRef.current ||
        isIgnoredControlTarget(e.target)
      ) {
        touchStartYRef.current = null;
        return;
      }
      if (e.touches.length === 1) {
        touchStartYRef.current = e.touches[0].clientY;
      } else {
        touchStartYRef.current = null;
      }
    };

    const handleTouchMoveGlobal = (e: TouchEvent) => {
      if (
        isGlobeOpenRef.current ||
        activeRealmRef.current === 'sefaria-ka' ||
        isDafSearchOpenRef.current ||
        isGazeHudOpenRef.current ||
        isAudioSyncOpenRef.current
      )
        return;
      if (Date.now() < manualRevealLockUntilRef.current) return;
      if (isIgnoredControlTarget(e.target)) return;
      if (e.touches.length !== 1 || touchStartYRef.current === null) return;
      if (document.body.dataset.talmudPanning === 'true') return;
      const currentTouchY = e.touches[0].clientY;
      const fingerDeltaY = touchStartYRef.current - currentTouchY; // > 0 means swiping up (scrolling down)
      if (fingerDeltaY > 28) {
        setHideBarsOnScroll(true);
        touchStartYRef.current = currentTouchY;
      } else if (fingerDeltaY < -22) {
        setHideBarsOnScroll(false);
        touchStartYRef.current = currentTouchY;
      }
    };

    const handleRevealEvent = () => {
      manualRevealLockUntilRef.current = Date.now() + 900;
      scrollDeltaAccumRef.current = 0;
      hideBarsBeforeSearchRef.current = false;
      setHideBarsOnScroll(false);
    };

    window.addEventListener('scroll', handleDynamicScroll, { passive: true, capture: true });
    window.addEventListener('wheel', handleWheelGlobal, { passive: true });
    window.addEventListener('touchstart', handleTouchStartGlobal, { passive: true });
    window.addEventListener('touchmove', handleTouchMoveGlobal, { passive: true });
    window.addEventListener('resize', checkDafVisibility, { passive: true });
    window.addEventListener('reveal-top-header-bar', handleRevealEvent);
    return () => {
      if (dafVisRaf) cancelAnimationFrame(dafVisRaf);
      window.removeEventListener('scroll', handleDynamicScroll, { capture: true } as EventListenerOptions);
      window.removeEventListener('wheel', handleWheelGlobal);
      window.removeEventListener('touchstart', handleTouchStartGlobal);
      window.removeEventListener('touchmove', handleTouchMoveGlobal);
      window.removeEventListener('resize', checkDafVisibility);
      window.removeEventListener('reveal-top-header-bar', handleRevealEvent);
    };
  }, []);

  useEffect(() => {
    writePreference('talmud_scholar_notes', JSON.stringify(notes));
  }, [notes]);

  useEffect(() => {
    writePreference('talmud_completed_dapim', JSON.stringify(completedDapim));
  }, [completedDapim]);

  const [sharedCalendarDate, setSharedCalendarDate] = useState<Date>(() => new Date());

  const currentTractate = useMemo(
    () => TRACTATES.find((tr) => tr.id === selectedTractateId) || TRACTATES[0],
    [selectedTractateId]
  );

  const [isMishnahMapOpen, setIsMishnahMapOpen] = useState(false);
  const [isMishnahGuideOpen, setIsMishnahGuideOpen] = useState(false);
  const dafMishnahHe = useMemo(
    () => (dafData.mishnah || []).map((m) => m.hebrew || m.hebrewText || '').filter(Boolean),
    [dafData.mishnah]
  );
  const mishnahChapter = useMishnahChapter(
    currentTractate.id,
    selectedDafId,
    dafMishnahHe,
    isMishnahMapOpen || isMishnahGuideOpen
  );
  const mishnahPct = useMemo(() => {
    const len = (arr) => (arr || []).reduce((n, x) => n + (x.hebrew || x.hebrewText || '').length, 0);
    const m = len(dafData.mishnah), g = len(dafData.gemara);
    return m + g > 0 ? Math.round((m / (m + g)) * 100) : 0;
  }, [dafData.mishnah, dafData.gemara]);

  // Sync selectedSederId to the active Daf's Seder so filter windows always display the active Daf by default
  useEffect(() => {
    if (currentTractate?.sederId && selectedSederId !== currentTractate.sederId) {
      setSelectedSederId(currentTractate.sederId);
    }
  }, [currentTractate?.sederId]);

  const { onlineCount, activeScholars } = useLiveOnlinePresence(
    activeRealm,
    `${currentTractate.nameHe} ${selectedDafId}`
  );

  const handleNavigateRealmOrTalmud = useCallback(
    (
      realmId: SacredRealmId,
      bookId?: string,
      chapter?: number,
      tractateId?: string,
      dafId?: string
    ) => {
      manualRevealLockUntilRef.current = Date.now() + 900;
      scrollDeltaAccumRef.current = 0;
      setHideBarsOnScroll(false);
      setActiveRealm(realmId);
      if (bookId || chapter) {
        setRealmTarget({ bookId, chapter });
      }
      if (realmId === 'tur') {
        if (bookId) {
          const matchedTur = TUR_BOOKS.find(
            (b) => b.id === bookId || b.sefariaRef === bookId || b.nameHe === bookId
          );
          if (matchedTur) setTurBookId(matchedTur.id);
        }
        if (chapter && Number.isFinite(chapter) && chapter >= 1) {
          setTurSiman(chapter);
        }
      }
      if (realmId === 'talmud' && tractateId) {
        const norm = tractateId.trim().toLowerCase().replace(/[\s-]+/g, '_');
        const canon = TRACTATES.find((tr) => tr.id.toLowerCase() === norm);
        setSelectedTractateId(canon ? canon.id : tractateId);
        if (dafId) setSelectedDafId(dafId);
      }
    },
    []
  );

  // Record current Daf in Recently Viewed list
  useEffect(() => {
    setRecentlyViewedDapim((prev) => {
      const entry: RecentlyViewedDaf = {
        tractateId: currentTractate.id,
        dafId: selectedDafId,
        tractateNameHe: currentTractate.nameHe,
        tractateNameKa: currentTractate.nameKa,
        timestamp: Date.now(),
      };
      const filtered = prev.filter(
        (item) => !(item.tractateId === entry.tractateId && item.dafId === entry.dafId)
      );
      const updated = [entry, ...filtered].slice(0, 10);
      try {
        localStorage.setItem('talmud_recently_viewed_v1', JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
  }, [currentTractate, selectedDafId]);

  const sederOptions: SelectOption[] = useMemo(() => {
    return [
      {
        value: 'all',
        badgeHe: 'כל הש״ס',
        label: 'ყველა სედერი (6 სედერი • 37 ტრაქტატი)',
        sublabel: 'ბაბილონის თალმუდის სრული კატალოგი',
      },
      ...SEDARIM.map((s) => ({
        value: s.id,
        badgeHe: s.nameHe,
        label: `${s.nameKa} (${s.nameEn})`,
        sublabel: `სედერი ${s.nameKa}`,
      })),
    ];
  }, []);

  const filteredTractates = useMemo(() => {
    if (selectedSederId === 'all') return TRACTATES;
    return TRACTATES.filter((tr) => tr.sederId === selectedSederId);
  }, [selectedSederId]);

  const tractateOptions: SelectOption[] = useMemo(() => {
    return filteredTractates.map((tr) => ({
      value: tr.id,
      badgeHe: tr.nameHe,
      label: `${tr.nameKa} • ${tr.nameEn}`,
      sublabel: `${tr.descriptionKa} (2a–${tr.lastDaf}b • ${tr.chapters} თავი)`,
    }));
  }, [filteredTractates]);

  const dafList = useMemo(
    () => generateDafListForTractate(currentTractate.lastDaf),
    [currentTractate]
  );

  const dafOptions: SelectOption[] = useMemo(() => {
    return dafList.map((dafId) => {
      const num = parseInt(dafId, 10);
      const isB = dafId.endsWith('b');
      const dafHe = toHebrewDafNumber(num);
      const amudSign = isB ? ':' : '.';
      return {
        value: dafId,
        badgeHe: `דף ${dafHe}${amudSign}`,
        label: `დაფი ${dafId} (${currentTractate.nameKa} ${dafHe} ${isB ? 'ע״ב' : 'ע״א'})`,
        sublabel: isB ? 'უკანა გვერდი — ამუდ ბეთი (עמוד ב׳)' : 'წინა გვერდი — ამუდ ალეფი (עמוד א׳)',
      };
    });
  }, [dafList, currentTractate]);

  const currentTurBook = useMemo(
    () => TUR_BOOKS.find((b) => b.id === turBookId) || TUR_BOOKS[0],
    [turBookId]
  );

  const turBookOptions: SelectOption[] = useMemo(
    () =>
      TUR_BOOKS.map((b) => ({
        value: b.id,
        badgeHe: b.subGroupHe || b.nameHe,
        label: b.nameKa,
        sublabel: `${b.nameHe} • 1–${b.chaptersCount} სიმანი`,
      })),
    []
  );

  const turSimanOptions: SelectOption[] = useMemo(() => {
    const count = currentTurBook?.chaptersCount || 697;
    return Array.from({ length: count }, (_, idx) => {
      const n = idx + 1;
      const gem = numberToHebrewGematria(n);
      return {
        value: String(n),
        badgeHe: `סי׳ ${gem}`,
        label: `სიმანი ${n} (סימן ${gem})`,
        sublabel: currentTurBook.nameKa.split(' (')[0],
      };
    });
  }, [currentTurBook]);

  // Load Daf data (Curated or live Sefaria with full Commentary Connections)
  useEffect(() => {
    let cancelled = false;
    setSelectedTarget(null);
    setWordExplainStage('none');
    setHighlightedSentenceId(null);

    const baseData = getCuratedOrDynamicDaf(
      currentTractate.id,
      selectedDafId,
      currentTractate.nameHe,
      currentTractate.nameKa
    );

    const builtinComms = getBuiltinSefariaCommentaries(currentTractate.id, selectedDafId);
    const initialDafPayload: DafPageData = {
      ...baseData,
      allCommentaries:
        baseData.allCommentaries && baseData.allCommentaries.length > 0
          ? baseData.allCommentaries
          : builtinComms,
    };
    setDafData(initialDafPayload);

    const isFullyCurated =
      (currentTractate.id === 'Berakhot' &&
        (selectedDafId === '2a' || selectedDafId === '2b' || selectedDafId === '9a' || selectedDafId === '9b')) ||
      (currentTractate.id === 'Taanit' &&
        (selectedDafId === '2a' || selectedDafId === '2b' || selectedDafId === '5a')) ||
      (currentTractate.id === 'Shabbat' &&
        (selectedDafId === '2a' || selectedDafId === '21b')) ||
      (currentTractate.id === 'Bava_Metzia' &&
        (selectedDafId === '2a' || selectedDafId === '21a')) ||
      (currentTractate.id === 'Pesachim' &&
        (selectedDafId === '2a' || selectedDafId === '108a')) ||
      (currentTractate.id === 'Sanhedrin' && selectedDafId === '37a') ||
      (currentTractate.id === 'Kiddushin' && selectedDafId === '40b') ||
      (currentTractate.id === 'Bava_Kamma' && selectedDafId === '2a') ||
      (currentTractate.id === 'Sukkah' && selectedDafId === '45b') ||
      (currentTractate.id === 'Ketubot' && selectedDafId === '17a');

    if (baseData.mishnah && baseData.mishnah.length > 0) {
      activeMishnahByDafRef.current[`${currentTractate.id}:${selectedDafId}`] =
        baseData.mishnah;
    }

    // Check IndexedDB local offline cache first so previously viewed or pack-downloaded Dapim load instantaneously offline!
    getDafFromOfflineStorage(currentTractate.id, selectedDafId).then((cachedRec) => {
      if (cancelled) return;
      if (
        cachedRec &&
        cachedRec.dafData &&
        cachedRec.dafData.tractateId === currentTractate.id &&
        cachedRec.dafData.dafId === selectedDafId &&
        cachedRec.dafData.gemara?.length > 0 &&
        !(
          currentTractate.id !== 'Taanit' &&
          (cachedRec.dafData.gemara[0]?.id?.toLowerCase().includes('taanit') ||
            cachedRec.dafData.gemara[0]?.hebrewText?.includes('גבורות גשמים') ||
            cachedRec.dafData.gemara[0]?.explanationKa?.includes('თაანით'))
        )
      ) {
        setDafData(cachedRec.dafData);
      } else {
        saveDafToOfflineStorage(initialDafPayload, 'viewed');
      }
    });

    async function resolvePreviousActiveMishnah(): Promise<TalmudSentence[]> {
      const dafIdx = dafList.indexOf(selectedDafId);
      if (dafIdx <= 0) {
        return getInitialActiveMishnahForTractate(currentTractate.id);
      }

      // 1. Check in-memory cache of preceding dapim
      for (let i = dafIdx - 1; i >= 0; i--) {
        const prevDaf = dafList[i];
        const cached = activeMishnahByDafRef.current[`${currentTractate.id}:${prevDaf}`];
        if (cached && cached.length > 0) {
          return [cached[cached.length - 1]];
        }
      }

      // 2. Scan up to 3 preceding dapim (and 2a) from Sefaria to find the latest Mishnah before this Daf
      const candidateDapim: string[] = [];
      for (let i = dafIdx - 1; i >= Math.max(0, dafIdx - 3); i--) {
        candidateDapim.push(dafList[i]);
      }
      if (!candidateDapim.includes('2a')) {
        candidateDapim.push('2a');
      }

      for (const candDaf of candidateDapim) {
        try {
          const resp = await fetch(
            `https://www.sefaria.org/api/texts/${encodeURIComponent(
              `${currentTractate.id}.${candDaf}`
            )}?commentary=0&context=0`
          );
          if (!resp.ok) continue;
          const j = await resp.json();
          const hSegs = flattenSefariaTextArray(j.he).slice(0, 16);
          const eSegs = flattenSefariaTextArray(j.text).slice(0, 16);
          const parsed = classifyDafSegments(hSegs, eSegs, candDaf === '2a');
          if (parsed.newMishnahSegments.length > 0) {
            const lastM =
              parsed.newMishnahSegments[parsed.newMishnahSegments.length - 1];
            const kaTrans = await translateToGeorgianLive(
              lastM.en || lastM.he,
              lastM.en ? 'en' : 'iw'
            );
            const foundSentence: TalmudSentence = {
              id: `${currentTractate.id}-${candDaf}-active-m`,
              source: 'mishnah',
              dibburHamatchil: `המשנה הנוכחית (מדף ${candDaf})`,
              hebrewText: lastM.he,
              translationHe: lastM.he,
              translationKa:
                kaTrans ||
                `მიმდინარე მიშნა გვერდიდან ${candDaf}, რომელზეც გრძელდება გემარის მსჯელობა.`,
              explanationKa: `მიმდინარე მიშნა (${currentTractate.nameKa} ${candDaf}), რომელზეც აგებულია ამ გვერდის გემარა.`,
              explanationHe: `המשנה מדף ${candDaf} שעליה נסוב המשך הגמרא.`,
              sugyaStage: {
                type: 'mishnah',
                labelHe: `המשנה הנוכחית (מדף ${candDaf})`,
                labelKa: `მიმდინარე მიშნა (დაფი ${candDaf}-დან)`,
              },
            };
            activeMishnahByDafRef.current[`${currentTractate.id}:${candDaf}`] = [
              foundSentence,
            ];
            return [foundSentence];
          }
        } catch {
          // continue
        }
      }

      return getInitialActiveMishnahForTractate(currentTractate.id);
    }

    async function enrichFromSefaria() {
      if (!isFullyCurated) {
        setLoadingDaf(true);
      }

      try {
        const ref = `${currentTractate.id}.${selectedDafId}`;
        const url = `https://www.sefaria.org/api/texts/${encodeURIComponent(
          ref
        )}?commentary=1&context=1`;
        const response = await fetch(url);
        if (!response.ok) throw new Error('Sefaria fetch error');
        const json = await response.json();
        if (cancelled) return;

        // Extract ALL linked commentaries & cross-references from Sefaria
        const rawLinks: Record<string, unknown>[] = Array.isArray(json.commentary)
          ? json.commentary
          : [];

        const extractedCommentaries: SefariaCommentaryItem[] = [];
        const seenCommentaries = new Set<string>();

        for (let idx = 0; idx < rawLinks.length; idx++) {
          const item = rawLinks[idx];
          const rawHeText = flattenSefariaTextArray(item.he).join(' ');
          const heText = rawHeText.replace(/[A-Za-z]/g, '').replace(/\s+/g, ' ').trim();
          const enText = flattenSefariaTextArray(item.text).join(' ');
          if (!heText) continue;

          const rawTitleEn = String(
            item.collectiveTitle && typeof item.collectiveTitle === 'object'
              ? (item.collectiveTitle as Record<string, unknown>).en || item.index_title || 'Commentator'
              : item.index_title || item.type || 'Commentator'
          );
          const rawTitleHe = String(
            item.collectiveTitle && typeof item.collectiveTitle === 'object'
              ? (item.collectiveTitle as Record<string, unknown>).he || 'מפרש'
              : 'מפרש'
          );
          const rawCat = String(item.category || item.type || 'Commentary');
          const refStr = String(item.ref || item.sourceRef || `${rawTitleEn}-${idx}`);
          if (seenCommentaries.has(refStr)) continue;
          seenCommentaries.add(refStr);

          const mappedMeta = mapSefariaCommentatorMeta(rawTitleEn, rawTitleHe, rawCat);

          extractedCommentaries.push({
            id: `sef-comm-${idx}`,
            commentatorEn: rawTitleEn,
            commentatorHe: mappedMeta.he,
            commentatorKa: mappedMeta.ka,
            category: rawCat,
            categoryKa: mappedMeta.categoryKa,
            ref: refStr,
            heRef: String(item.heRef || item.sourceHeRef || mappedMeta.he),
            anchorText: item.anchorText ? stripHtmlTags(String(item.anchorText)) : undefined,
            anchorVerse: typeof item.anchorVerse === 'number' ? item.anchorVerse : undefined,
            he: heText,
            en: enText,
            translationKa: '',
          });

          if (extractedCommentaries.length >= 160) break;
        }

        const mergedCommentaries = [
          ...builtinComms,
          ...extractedCommentaries.filter(
            (ext) => !builtinComms.some((b) => b.commentatorHe === ext.commentatorHe && b.he.slice(0, 25) === ext.he.slice(0, 25))
          ),
        ];

        // Also extract all Rashi and Tosafot from Sefaria so curated dapim also have 100% complete Rashi & Tosafot
        const allRashiLinks = extractedCommentaries.filter(
          (c) =>
            c.commentatorEn.toLowerCase().includes('rashi') ||
            c.commentatorHe.includes('רש"י') ||
            c.commentatorHe.includes('רש״י')
        );
        const allTosafotLinks = extractedCommentaries.filter(
          (c) =>
            c.commentatorEn.toLowerCase().includes('tosafot') ||
            c.commentatorHe.includes('תוספות')
        );

        if (isFullyCurated) {
          const extraRashi: TalmudSentence[] = [];
          for (let idx = 0; idx < allRashiLinks.length; idx++) {
            const r = allRashiLinks[idx];
            const cleanHe = r.he;
            const alreadyInBase = baseData.rashi.some(
              (br) =>
                br.hebrewText.slice(0, 18) === cleanHe.slice(0, 18) ||
                (br.dibburHamatchil && cleanHe.startsWith(br.dibburHamatchil.slice(0, 10)))
            );
            if (!alreadyInBase) {
              const splitParts = cleanHe.split(/[-–:]/);
              const dibbur =
                splitParts.length > 1
                  ? splitParts[0].trim()
                  : cleanHe.split(' ').slice(0, 3).join(' ');
              const body =
                splitParts.length > 1 ? splitParts.slice(1).join(' ').trim() : cleanHe;
              const ka = await translateToGeorgianLive(r.en || r.he, r.en ? 'en' : 'iw');
              extraRashi.push({
                id: `${currentTractate.id}-${selectedDafId}-r-extra-${idx + 1}`,
                source: 'rashi',
                dibburHamatchil: dibbur,
                hebrewText: body,
                translationHe: cleanHe,
                translationKa: ka || 'რაშის კლასიკური განმარტება გემარის მოცემულ სტრიქონზე.',
                explanationKa: `რაშის განმარტება (${r.heRef || r.ref}): ${ka || cleanHe}`,
                explanationHe: `פירוש רש"י על הסוגיה בדף ${selectedDafId}.`,
              });
            }
          }

          const extraTosafot: TalmudSentence[] = [];
          for (let idx = 0; idx < allTosafotLinks.length; idx++) {
            const tos = allTosafotLinks[idx];
            const cleanHe = tos.he;
            const alreadyInBase = baseData.tosafot.some(
              (bt) =>
                bt.hebrewText.slice(0, 18) === cleanHe.slice(0, 18) ||
                (bt.dibburHamatchil && cleanHe.startsWith(bt.dibburHamatchil.slice(0, 10)))
            );
            if (!alreadyInBase) {
              const splitParts = cleanHe.split(/[-–:]/);
              const dibbur =
                splitParts.length > 1
                  ? splitParts[0].trim()
                  : cleanHe.split(' ').slice(0, 4).join(' ');
              const body =
                splitParts.length > 1 ? splitParts.slice(1).join(' ').trim() : cleanHe;
              const ka = await translateToGeorgianLive(tos.en || tos.he, tos.en ? 'en' : 'iw');
              extraTosafot.push({
                id: `${currentTractate.id}-${selectedDafId}-t-extra-${idx + 1}`,
                source: 'tosafot',
                dibburHamatchil: dibbur,
                hebrewText: body,
                translationHe: cleanHe,
                translationKa: ka || 'თოსაფოთის შედარებითი ანალიზი და კითხვა-პასუხი.',
                explanationKa: `თოსაფოთის დიალექტიკური განმარტება (${tos.heRef || tos.ref}): ${ka || cleanHe}`,
                explanationHe: `חידושי התוספות על הסוגיה בדף ${selectedDafId}.`,
              });
            }
          }

          if (!cancelled) {
            setDafData((prev) => {
              const updatedCurated: DafPageData = {
                ...prev,
                rashi: extraRashi.length > 0 ? [...baseData.rashi, ...extraRashi] : prev.rashi,
                tosafot: extraTosafot.length > 0 ? [...baseData.tosafot, ...extraTosafot] : prev.tosafot,
                allCommentaries:
                  mergedCommentaries.length > 0 ? mergedCommentaries : prev.allCommentaries,
              };
              saveDafToOfflineStorage(updatedCurated, 'viewed');
              return updatedCurated;
            });
          }
          return;
        }

        // For non-curated dapim, accurately classify Mishnah vs Gemara segments!
        const heSegments = flattenSefariaTextArray(json.he);
        const enSegments = flattenSefariaTextArray(json.text);

        if (heSegments.length > 0) {
          const isFirstDaf2a = selectedDafId === '2a';
          const {
            newMishnahSegments,
            gemaraSegments,
            hasGemaraBeforeFirstNewMishnah,
          } = classifyDafSegments(heSegments, enSegments, isFirstDaf2a);

          const rashiLinks = allRashiLinks;
          const tosafotLinks = allTosafotLinks;
          const masoretLinks = extractedCommentaries
            .filter(
              (c) =>
                c.category.toLowerCase().includes('talmud') ||
                c.category.toLowerCase().includes('tanakh')
            )
            .slice(0, 4);

          const masoretItems: MasoretRef[] =
            masoretLinks.length > 0
              ? masoretLinks.map((m, idx) => ({
                  id: `mas-live-${idx}`,
                  marker: ['א', 'ב', 'ג', 'ד'][idx] || 'א',
                  refHe: m.heRef,
                  refKa: `${m.commentatorKa} (${m.ref})`,
                }))
              : baseData.masoretHaShas;

          // PHASE 1: Instant update with Sefaria Hebrew text so Daf transitions feel immediate (<300ms)
          if (!cancelled) {
            const quickMishnah: TalmudSentence[] =
              newMishnahSegments.length > 0
                ? newMishnahSegments.map((seg, idx) => ({
                    id: `${currentTractate.id}-${selectedDafId}-m-new-${idx + 1}`,
                    source: 'mishnah',
                    dibburHamatchil: isFirstDaf2a ? undefined : `מתני׳ דף ${selectedDafId}`,
                    hebrewText: seg.he,
                    translationHe: seg.he,
                    translationKa:
                      baseData.mishnah[idx]?.translationKa ||
                      `მიშნა (${currentTractate.nameKa} ${selectedDafId}, მონაკვეთი ${idx + 1}).`,
                    explanationKa:
                      baseData.mishnah[idx]?.explanationKa ||
                      `მიშნა (${currentTractate.nameKa} ${selectedDafId}).`,
                    explanationHe: `משנה בדף ${selectedDafId} במסכת ${currentTractate.nameHe}.`,
                    sugyaStage: {
                      type: 'mishnah',
                      labelHe: isFirstDaf2a ? 'מתני׳ • משנה' : `מתני׳ חדשה בדף זה (${selectedDafId})`,
                      labelKa: isFirstDaf2a
                        ? 'მიშნა (დაფის დასაწყისი)'
                        : `ახალი მიშნა ამ დაფზე (${selectedDafId})`,
                    },
                  }))
                : baseData.mishnah;

            const quickGemara: TalmudSentence[] =
              gemaraSegments.length > 0
                ? gemaraSegments.map((seg, idx) => ({
                    id: `${currentTractate.id}-${selectedDafId}-g${idx + 1}`,
                    source: 'gemara',
                    hebrewText: seg.he,
                    translationHe: seg.he,
                    translationKa:
                      baseData.gemara[idx % Math.max(1, baseData.gemara.length)]?.translationKa ||
                      `გემარის სუგია (${currentTractate.nameKa} ${selectedDafId}, მონაკვეთი ${idx + 1}).`,
                    explanationKa:
                      baseData.gemara[idx % Math.max(1, baseData.gemara.length)]?.explanationKa ||
                      `გემარის სუგია (მონაკვეთი ${idx + 1}) — ${currentTractate.nameKa} ${selectedDafId}.`,
                    explanationHe: `סוגיית הגמרא בדף ${selectedDafId} (קטע ${idx + 1}).`,
                    sugyaStage: {
                      type: idx % 2 === 0 ? 'question' : 'answer',
                      labelHe: idx % 2 === 0 ? 'שקלא וטריא' : 'תירוץ הגמרא',
                      labelKa: idx % 2 === 0 ? 'სუგიის განხილვა' : 'გემარის განმარტება',
                    },
                  }))
                : baseData.gemara;

            const quickRashi: TalmudSentence[] =
              rashiLinks.length > 0
                ? rashiLinks.map((r, idx) => {
                    const cleanHe = r.he;
                    const splitParts = cleanHe.split(/[-–:]/);
                    const dibbur =
                      splitParts.length > 1
                        ? splitParts[0].trim()
                        : cleanHe.split(' ').slice(0, 3).join(' ');
                    const body =
                      splitParts.length > 1 ? splitParts.slice(1).join(' ').trim() : cleanHe;
                    return {
                      id: `${currentTractate.id}-${selectedDafId}-r${idx + 1}`,
                      source: 'rashi',
                      dibburHamatchil: dibbur,
                      hebrewText: body,
                      translationHe: cleanHe,
                      translationKa:
                        baseData.rashi[idx % Math.max(1, baseData.rashi.length)]?.translationKa ||
                        'რაშის კლასიკური განმარტება გემარის მოცემულ სტრიქონზე.',
                      explanationKa: `რაშის განმარტება (${r.heRef || r.ref}).`,
                      explanationHe: `פירוש רש"י על הסוגיה בדף ${selectedDafId}.`,
                    };
                  })
                : baseData.rashi;

            const quickTosafot: TalmudSentence[] =
              tosafotLinks.length > 0
                ? tosafotLinks.map((tos, idx) => {
                    const cleanHe = tos.he;
                    const splitParts = cleanHe.split(/[-–:]/);
                    const dibbur =
                      splitParts.length > 1
                        ? splitParts[0].trim()
                        : cleanHe.split(' ').slice(0, 4).join(' ');
                    const body =
                      splitParts.length > 1 ? splitParts.slice(1).join(' ').trim() : cleanHe;
                    return {
                      id: `${currentTractate.id}-${selectedDafId}-t${idx + 1}`,
                      source: 'tosafot',
                      dibburHamatchil: dibbur,
                      hebrewText: body,
                      translationHe: cleanHe,
                      translationKa:
                        baseData.tosafot[idx % Math.max(1, baseData.tosafot.length)]
                          ?.translationKa || 'თოსაფოთის შედარებითი ანალიზი და კითხვა-პასუხი.',
                      explanationKa: `თოსაფოთის დიალექტიკური განმარტება (${tos.heRef || tos.ref}).`,
                      explanationHe: `חידושי התוספות על הסוגיה בדף ${selectedDafId}.`,
                    };
                  })
                : baseData.tosafot;

            setDafData({
              ...baseData,
              openingWordHe: heSegments[0].split(' ')[0] || baseData.openingWordHe,
              mishnah: quickMishnah,
              gemara: quickGemara,
              rashi: quickRashi,
              tosafot: quickTosafot,
              masoretHaShas: masoretItems,
              allCommentaries: mergedCommentaries,
            });
            setLoadingDaf(false);
          }

          // PHASE 2: Background live Georgian translations for top segments
          const newMishnahItems: TalmudSentence[] = await Promise.all(
            newMishnahSegments.map(async (seg, idx) => {
              const ka = await translateToGeorgianLive(
                seg.en || seg.he,
                seg.en ? 'en' : 'iw'
              );
              const labelKa = isFirstDaf2a
                ? 'მიშნა (დაფის დასაწყისი)'
                : `ახალი მიშნა ამ დაფზე (${selectedDafId})`;
              const labelHe = isFirstDaf2a
                ? 'מתני׳ • משנה'
                : `מתני׳ חדשה בדף זה (${selectedDafId})`;
              return {
                id: `${currentTractate.id}-${selectedDafId}-m-new-${idx + 1}`,
                source: 'mishnah',
                dibburHamatchil: isFirstDaf2a ? undefined : `מתני׳ דף ${selectedDafId}`,
                hebrewText: seg.he,
                translationHe: seg.he,
                translationKa:
                  ka ||
                  baseData.mishnah[idx]?.translationKa ||
                  `მიშნა (${currentTractate.nameKa} ${selectedDafId}, მონაკვეთი ${idx + 1}).`,
                explanationKa: `${labelKa}: ${
                  ka || `${currentTractate.nameKa} ${selectedDafId}`
                }`,
                explanationHe: `משנה בדף ${selectedDafId} במסכת ${currentTractate.nameHe}.`,
                sugyaStage: {
                  type: 'mishnah',
                  labelHe,
                  labelKa,
                },
              };
            })
          );

          let finalMishnahItems: TalmudSentence[] = [];
          if (newMishnahItems.length === 0) {
            const prevMishnah = await resolvePreviousActiveMishnah();
            finalMishnahItems = prevMishnah.map((pm, idx) => ({
              ...pm,
              id: `${currentTractate.id}-${selectedDafId}-prev-m-${idx + 1}`,
              dibburHamatchil: pm.dibburHamatchil || 'המשנה הנוכחית (מהדף הקודם)',
              sugyaStage: {
                type: 'mishnah',
                labelHe: 'המשנה הנוכחית (נמשך בגמרא)',
                labelKa: 'მიმდინარე მიშნა (წინა დაფიდან — გრძელდება გემარა)',
              },
            }));
            activeMishnahByDafRef.current[`${currentTractate.id}:${selectedDafId}`] =
              finalMishnahItems;
          } else if (hasGemaraBeforeFirstNewMishnah && !isFirstDaf2a) {
            const prevMishnah = await resolvePreviousActiveMishnah();
            const taggedPrevMishnah = prevMishnah.map((pm, idx) => ({
              ...pm,
              id: `${currentTractate.id}-${selectedDafId}-prev-m-${idx + 1}`,
              dibburHamatchil: 'משנה קודמת (המשך הגמרא בדף זה)',
              sugyaStage: {
                type: 'mishnah' as const,
                labelHe: 'משנה קודמת (המשך הגמרא בדף זה)',
                labelKa: 'წინა მიშნა (ამ დაფზე ჯერ კიდევ გრძელდება მისი გემარა)',
              },
            }));
            finalMishnahItems = [...taggedPrevMishnah, ...newMishnahItems];
            activeMishnahByDafRef.current[`${currentTractate.id}:${selectedDafId}`] = [
              newMishnahItems[newMishnahItems.length - 1],
            ];
          } else {
            finalMishnahItems = newMishnahItems;
            activeMishnahByDafRef.current[`${currentTractate.id}:${selectedDafId}`] = [
              newMishnahItems[newMishnahItems.length - 1],
            ];
          }

          const gemaraItems: TalmudSentence[] = await Promise.all(
            gemaraSegments.map(async (seg, idx) => {
              const fallbackKa =
                baseData.gemara[idx % Math.max(1, baseData.gemara.length)]?.translationKa ||
                `გემარის სუგია (${currentTractate.nameKa} ${selectedDafId}, მონაკვეთი ${idx + 1}).`;
              const kaText =
                idx < 8
                  ? (await translateToGeorgianLive(
                      seg.en || seg.he,
                      seg.en ? 'en' : 'iw'
                    )) || fallbackKa
                  : fallbackKa;
              return {
                id: `${currentTractate.id}-${selectedDafId}-g${idx + 1}`,
                source: 'gemara',
                hebrewText: seg.he,
                translationHe: seg.he,
                translationKa: kaText,
                explanationKa: `გემარის სუგია (მონაკვეთი ${idx + 1}) — ${currentTractate.nameKa} ${selectedDafId}: ${kaText}`,
                explanationHe: `סוגיית הגמרא בדף ${selectedDafId} (קטע ${idx + 1}).`,
                sugyaStage: {
                  type: idx % 2 === 0 ? 'question' : 'answer',
                  labelHe: idx % 2 === 0 ? 'שקלא וטריא' : 'תירוץ הגמרא',
                  labelKa: idx % 2 === 0 ? 'სუგიის განხილვა' : 'გემარის განმარტება',
                },
              };
            })
          );

          const rashiTranslations = await Promise.all(
            rashiLinks.map(async (r, idx) => {
              const fallbackKa =
                baseData.rashi[idx % Math.max(1, baseData.rashi.length)]?.translationKa ||
                'რაშის კლასიკური განმარტება გემარის მოცემულ სტრიქონზე.';
              if (idx >= 8) return fallbackKa;
              const ka = await translateToGeorgianLive(r.en || r.he, r.en ? 'en' : 'iw');
              return ka || fallbackKa;
            })
          );

          const rashiItems: TalmudSentence[] =
            rashiLinks.length > 0
              ? rashiLinks.map((r, idx) => {
                  const cleanHe = r.he;
                  const splitParts = cleanHe.split(/[-–:]/);
                  const dibbur =
                    splitParts.length > 1
                      ? splitParts[0].trim()
                      : cleanHe.split(' ').slice(0, 3).join(' ');
                  const body =
                    splitParts.length > 1 ? splitParts.slice(1).join(' ').trim() : cleanHe;
                  return {
                    id: `${currentTractate.id}-${selectedDafId}-r${idx + 1}`,
                    source: 'rashi',
                    dibburHamatchil: dibbur,
                    hebrewText: body,
                    translationHe: cleanHe,
                    translationKa: rashiTranslations[idx],
                    explanationKa: `რაშის განმარტება (${r.heRef || r.ref}): ${rashiTranslations[idx]}`,
                    explanationHe: `פירוש רש"י על הסוגיה בדף ${selectedDafId}.`,
                  };
                })
              : baseData.rashi;

          const tosafotTranslations = await Promise.all(
            tosafotLinks.map(async (tos, idx) => {
              const fallbackKa =
                baseData.tosafot[idx % Math.max(1, baseData.tosafot.length)]?.translationKa ||
                'თოსაფოთის შედარებითი ანალიზი და კითხვა-პასუხი.';
              if (idx >= 6) return fallbackKa;
              const ka = await translateToGeorgianLive(tos.en || tos.he, tos.en ? 'en' : 'iw');
              return ka || fallbackKa;
            })
          );

          const tosafotItems: TalmudSentence[] =
            tosafotLinks.length > 0
              ? tosafotLinks.map((tos, idx) => {
                  const cleanHe = tos.he;
                  const splitParts = cleanHe.split(/[-–:]/);
                  const dibbur =
                    splitParts.length > 1
                      ? splitParts[0].trim()
                      : cleanHe.split(' ').slice(0, 4).join(' ');
                  const body =
                    splitParts.length > 1 ? splitParts.slice(1).join(' ').trim() : cleanHe;
                  return {
                    id: `${currentTractate.id}-${selectedDafId}-t${idx + 1}`,
                    source: 'tosafot',
                    dibburHamatchil: dibbur,
                    hebrewText: body,
                    translationHe: cleanHe,
                    translationKa: tosafotTranslations[idx],
                    explanationKa: `თოსაფოთის დიალექტიკური განმარტება (${tos.heRef || tos.ref}): ${tosafotTranslations[idx]}`,
                    explanationHe: `חידושי התוספות על הסוגיה בדף ${selectedDafId}.`,
                  };
                })
              : baseData.tosafot;

          if (!cancelled) {
            const enrichedDafPayload: DafPageData = {
              ...baseData,
              openingWordHe: heSegments[0].split(' ')[0] || baseData.openingWordHe,
              mishnah: finalMishnahItems,
              gemara: gemaraItems.length > 0 ? gemaraItems : baseData.gemara,
              rashi: rashiItems,
              tosafot: tosafotItems,
              masoretHaShas: masoretItems,
              allCommentaries: mergedCommentaries,
            };
            setDafData(enrichedDafPayload);
            saveDafToOfflineStorage(enrichedDafPayload, 'viewed');
          }
        }
      } catch {
        // Keep instantaneous fallback
      } finally {
        if (!cancelled) setLoadingDaf(false);
      }
    }

    if (activeRealm !== 'talmud' || isGlobeOpen) {
      return () => {
        cancelled = true;
      };
    }

    enrichFromSefaria();

    return () => {
      cancelled = true;
    };
  }, [currentTractate, selectedDafId, activeRealm, isGlobeOpen]);

  // When searchHighlightQuery is active and dafData updates, locate the matching sentence/word and highlight + scroll to it
  useEffect(() => {
    if (!searchHighlightQuery.trim()) return;
    const qRaw = searchHighlightQuery.trim();
    const qLower = qRaw.toLowerCase();
    const qCleanHe = normalizeHebrewWord(qRaw);
    const qTokensHe = qRaw
      .split(/[\s,.:;?!()[\]"'„“״׳—–-]+/)
      .map((w) => normalizeHebrewWord(w))
      .filter((w) => w.length >= 2);

    const allSentences: TalmudSentence[] = [
      ...(dafData.mishnah || []),
      ...(dafData.gemara || []),
      ...(dafData.rashi || []),
      ...(dafData.tosafot || []),
      ...(dafData.chavruta || []),
      ...(dafData.meforshim || []),
    ];
    if (allSentences.length === 0) return;

    const matchedSentence =
      allSentences.find((s) => {
        const heNorm = normalizeHebrewWord(s.hebrewText || '');
        const kaLower = (s.translationKa || '').toLowerCase();
        const expLower = (s.explanationKa || '').toLowerCase();
        if (qCleanHe.length >= 2 && heNorm.includes(qCleanHe)) return true;
        if (qTokensHe.length >= 2) {
          const hitCount = qTokensHe.filter((tok) => heNorm.includes(tok)).length;
          if (hitCount >= Math.min(2, qTokensHe.length)) return true;
        }
        if (qLower.length >= 2 && (kaLower.includes(qLower) || expLower.includes(qLower))) return true;
        const words = qLower.split(/\s+/).filter((w) => w.length >= 3);
        return words.some(
          (w) =>
            kaLower.includes(w) ||
            expLower.includes(w) ||
            (normalizeHebrewWord(w).length >= 2 && heNorm.includes(normalizeHebrewWord(w)))
        );
      }) || allSentences[0];

    if (matchedSentence) {
      setHighlightedSentenceId(matchedSentence.id);
      const heWords = (matchedSentence.hebrewText || '').trim().split(/\s+/).filter(Boolean);
      const matchedWord =
        heWords.find((w) => {
          const nw = normalizeHebrewWord(w);
          return (
            nw &&
            ((qCleanHe.length >= 2 && (nw.includes(qCleanHe) || qCleanHe.includes(nw))) ||
              qTokensHe.some((tok) => nw.includes(tok) || tok.includes(nw)))
          );
        }) ||
        heWords[0] ||
        qRaw;

      const timer = window.setTimeout(() => {
        const sentEl = document.getElementById(`sentence-${matchedSentence.id}`);
        if (sentEl) {
          const scrollCol = sentEl.closest('.overflow-y-auto') as HTMLElement | null;
          if (scrollCol) {
            const elRect = sentEl.getBoundingClientRect();
            const colRect = scrollCol.getBoundingClientRect();
            const deltaTop = elRect.top - colRect.top - colRect.height * 0.25;
            scrollCol.scrollTo({
              top: Math.max(0, scrollCol.scrollTop + deltaTop),
              behavior: 'smooth',
            });
          }
          sentEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          const r = sentEl.getBoundingClientRect();
          setSelectedTarget({
            word: matchedWord,
            cleanWord: normalizeHebrewWord(matchedWord) || matchedWord,
            sentence: matchedSentence,
            rect: {
              top: r.top,
              left: r.left,
              bottom: r.bottom,
              right: r.right,
              width: Math.min(120, r.width),
              height: Math.min(36, r.height),
            },
          });
          setWordExplainStage('marked');
        }
      }, 360);
      return () => window.clearTimeout(timer);
    }
  }, [searchHighlightQuery, dafData]);

  // 3-Stage Word & Sentence Selection Handler:
  // Tap 1: Marks word/sentence in soft color + cross-highlights related Rashi/Tosafot/Commentary entries across the Daf.
  // Tap 2 (on already marked word/sentence): Opens compact Note window right below/above the word.
  // From Note window: User can open the full Deep Explanation Screen.
  const latestSelectReqIdRef = useRef(0);

  const handleSelectWordOrSentence = useCallback(
    async (
      word: string,
      sentence: TalmudSentence,
      rect: DOMRect,
      initialMode?: AnalysisMode
    ) => {
      const reqId = ++latestSelectReqIdRef.current;
      const cleanWord = normalizeHebrewWord(word);
      const isSameTarget =
        selectedTarget &&
        selectedTarget.sentence.id === sentence.id &&
        selectedTarget.cleanWord === cleanWord;

      setHighlightedSentenceId(sentence.id);

      const targetObj: SelectedDafTarget = {
        word,
        cleanWord,
        sentence,
        rect: {
          top: rect.top,
          left: rect.left,
          bottom: rect.bottom,
          right: rect.right,
          width: rect.width,
          height: rect.height,
        },
      };

      setSelectedTarget(targetObj);
      if (initialMode) {
        setActiveMode(initialMode);
      }

      if (wordExplainStage === 'deep') {
        // User is inside the Deep Study Window: tapping any word explains it immediately right inside the window!
        setWordExplainStage('deep');
      } else if (wordExplainStage === 'note') {
        // User is inside the Note Window: tapping another word keeps note window open with the new word
        if (isSameTarget) {
          setWordExplainStage('deep');
        } else {
          setWordExplainStage('note');
        }
      } else if (wordExplainStage === 'marked') {
        if (isSameTarget) {
          setWordExplainStage('note');
        } else {
          setWordExplainStage('marked');
        }
      } else {
        setWordExplainStage('marked');
      }

      const heSnippetKey = (sentence.hebrewText || sentence.hebrew || '').slice(0, 32);
      const cacheKey = `${activeRealm}:${currentTractate.id}:${selectedDafId}:${sentence.id}:${heSnippetKey}:${cleanWord}`;
      if (analysisCache[cacheKey]) {
        const cached = analysisCache[cacheKey];
        if (initialMode === 'source-lookup' && !cached.sourceDetails) {
          // Proceed to fetch sourceDetails
        } else {
          setAnalysisResult(cached);
          return;
        }
      }

      const lex = findLexiconEntry(word);
      const builtinSource: SourceLookupResult | undefined =
        sentence.sourceDetails ||
        findBuiltinSourceForText(`${word} ${sentence.hebrewText}`) ||
        undefined;

      // Ensure sentence Georgian translation is truly Georgian (never raw English)
      let initialSentenceKa = sentence.translationKa || '';
      if (!initialSentenceKa || containsLatinButNoGeorgian(initialSentenceKa)) {
        initialSentenceKa = 'მიმდინარეობს ქართული თარგმანის მომზადება...';
      }

      const instantResult: WordSentenceAnalysisResult = {
        wordTranslationHebrew:
          lex?.translationHe || `משמעות המילה "${word}" בהקשר הסוגיה: ${sentence.translationHe || sentence.hebrewText}`,
        wordTranslationGeorgian:
          lex?.translationKa ||
          `სიტყვა „${word}“ (${transliterateHebrewToGeorgian(word)})`,
        wordTransliterationGeorgian: lex?.translitKa || transliterateHebrewToGeorgian(word),
        wordRootAndGrammar:
          lex?.rootAndGrammar || 'ებრაულ-არამეული კანონიკური ლექსიკური ერთეული',
        wordExplanationGeorgian:
          lex?.explanationKa || sentence.explanationKa || initialSentenceKa,
        wordExplanationHebrew: lex?.explanationHe || sentence.explanationHe || sentence.hebrewText,
        sentenceTranslationHebrew: sentence.translationHe || sentence.hebrewText,
        sentenceTranslationGeorgian: initialSentenceKa,
        sentenceExplanationGeorgian: sentence.explanationKa || initialSentenceKa,
        sentenceExplanationHebrew: sentence.explanationHe || sentence.hebrewText,
        sugyaRole: sentence.sugyaStage
          ? `${sentence.sugyaStage.labelKa} (${sentence.sugyaStage.labelHe})`
          : `წყარო: ${sentence.source.toUpperCase()}`,
        sourceDetails: builtinSource,
      };

      // Immediately update analysisResult synchronously so the Note window NEVER shows a stale previous word!
      setAnalysisResult(instantResult);

      // Immediately ensure Georgian translations are populated even if offline/APK or non-lexicon word
      const needsWordKa = !lex?.translationKa;
      const needsSentKa =
        !sentence.translationKa ||
        containsLatinButNoGeorgian(sentence.translationKa) ||
        sentence.translationKa.includes('თალმუდის ორიგინალური სტრიქონი');
      const needsExplainKa =
        !sentence.explanationKa ||
        containsLatinButNoGeorgian(sentence.explanationKa) ||
        sentence.explanationKa.includes('ვილნას შასის კლასიკური ტექსტი');

      if (needsWordKa || needsSentKa || needsExplainKa || !builtinSource) {
        setAnalysisLoading(true);
        try {
          // 1) Try live Google Translate first for instant reliable Georgian text
          const [liveWordKa, liveWordHe, liveSentKa, liveExplainKa] = await Promise.all([
            needsWordKa ? translateToGeorgianLive(word, 'iw') : Promise.resolve(lex?.translationKa || ''),
            needsWordKa ? translateToModernHebrewLive(word) : Promise.resolve(lex?.translationHe || ''),
            needsSentKa
              ? translateToGeorgianLive(
                  containsLatinButNoGeorgian(sentence.translationKa)
                    ? sentence.translationKa
                    : sentence.hebrewText,
                  containsLatinButNoGeorgian(sentence.translationKa) ? 'en' : 'iw'
                )
              : Promise.resolve(sentence.translationKa),
            needsExplainKa
              ? translateToGeorgianLive(
                  containsLatinButNoGeorgian(sentence.explanationKa)
                    ? sentence.explanationKa
                    : sentence.hebrewText,
                  containsLatinButNoGeorgian(sentence.explanationKa) ? 'en' : 'iw'
                )
              : Promise.resolve(sentence.explanationKa),
          ]);

          if (reqId !== latestSelectReqIdRef.current) return;

          const updatedWithLive: WordSentenceAnalysisResult = {
            ...instantResult,
            wordTranslationGeorgian:
              lex?.translationKa ||
              normalizeGeorgianJewishTerms(liveWordKa) ||
              instantResult.wordTranslationGeorgian,
            wordTranslationHebrew:
              lex?.translationHe || liveWordHe || instantResult.wordTranslationHebrew,
            wordExplanationGeorgian:
              lex?.explanationKa ||
              (liveWordKa
                ? `სიტყვა „${word}“ (${instantResult.wordTransliterationGeorgian}) ნიშნავს: „${normalizeGeorgianJewishTerms(
                    liveWordKa
                  )}“. კონტექსტი: ${
                    normalizeGeorgianJewishTerms(liveSentKa) || instantResult.sentenceTranslationGeorgian
                  }`
                : normalizeGeorgianJewishTerms(liveExplainKa) || instantResult.wordExplanationGeorgian),
            sentenceTranslationGeorgian:
              normalizeGeorgianJewishTerms(liveSentKa) || instantResult.sentenceTranslationGeorgian,
            sentenceExplanationGeorgian:
              normalizeGeorgianJewishTerms(liveExplainKa) || instantResult.sentenceExplanationGeorgian,
          };

          setAnalysisResult(updatedWithLive);

          // 2) Also query Gemini backend (works in both Web and Android APK via getBackendUrl)
          const res = await fetch(getBackendUrl('/api/talmud/analyze'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              word,
              sentence: sentence.hebrewText,
              sourceType: sentence.source,
              tractate: activeRealm === 'siddur' ? 'სიდური כוונת הלב' : currentTractate.nameKa,
              daf: selectedDafId,
            }),
          });

          if (reqId !== latestSelectReqIdRef.current) return;

          if (res.ok) {
            const aiData = await res.json();
            const isGenericWordFallback =
              !aiData.wordTranslationGeorgian ||
              aiData.wordTranslationGeorgian.includes('თალმუდური ტერმინი მოცემულ სუგიაში');
            const isGenericExplainFallback =
              !aiData.wordExplanationGeorgian ||
              aiData.wordExplanationGeorgian.includes('წარმოადგენს მსჯელობის საკვანძო ელემენტს');
            const isGenericSentFallback =
              !aiData.sentenceTranslationGeorgian ||
              aiData.sentenceTranslationGeorgian.includes('თალმუდის სტრიქონის კონტექსტუალური თარგმანი');

            const merged: WordSentenceAnalysisResult = {
              wordTranslationHebrew:
                lex?.translationHe ||
                (!isGenericWordFallback ? aiData.wordTranslationHebrew : '') ||
                updatedWithLive.wordTranslationHebrew,
              wordTranslationGeorgian:
                lex?.translationKa ||
                (!isGenericWordFallback
                  ? normalizeGeorgianJewishTerms(aiData.wordTranslationGeorgian)
                  : '') ||
                updatedWithLive.wordTranslationGeorgian,
              wordTransliterationGeorgian:
                lex?.translitKa ||
                (!isGenericWordFallback ? aiData.wordTransliterationGeorgian : '') ||
                updatedWithLive.wordTransliterationGeorgian,
              wordRootAndGrammar:
                lex?.rootAndGrammar ||
                (!isGenericWordFallback ? aiData.wordRootAndGrammar : '') ||
                updatedWithLive.wordRootAndGrammar,
              wordExplanationGeorgian:
                lex?.explanationKa ||
                (!isGenericExplainFallback
                  ? normalizeGeorgianJewishTerms(aiData.wordExplanationGeorgian)
                  : '') ||
                updatedWithLive.wordExplanationGeorgian,
              wordExplanationHebrew:
                lex?.explanationHe ||
                (!isGenericExplainFallback ? aiData.wordExplanationHebrew : '') ||
                updatedWithLive.wordExplanationHebrew,
              sentenceTranslationHebrew:
                (!isGenericSentFallback ? aiData.sentenceTranslationHebrew : '') ||
                updatedWithLive.sentenceTranslationHebrew,
              sentenceTranslationGeorgian:
                (!needsSentKa ? sentence.translationKa : '') ||
                (!isGenericSentFallback
                  ? normalizeGeorgianJewishTerms(aiData.sentenceTranslationGeorgian)
                  : '') ||
                updatedWithLive.sentenceTranslationGeorgian,
              sentenceExplanationGeorgian:
                (!needsExplainKa ? sentence.explanationKa : '') ||
                (!isGenericSentFallback
                  ? normalizeGeorgianJewishTerms(aiData.sentenceExplanationGeorgian)
                  : '') ||
                updatedWithLive.sentenceExplanationGeorgian,
              sentenceExplanationHebrew:
                aiData.sentenceExplanationHebrew || updatedWithLive.sentenceExplanationHebrew,
              sugyaRole: aiData.sugyaRole || updatedWithLive.sugyaRole,
              sourceDetails: aiData.sourceDetails || builtinSource,
            };
            if (reqId === latestSelectReqIdRef.current) {
              setAnalysisResult(merged);
            }
            setAnalysisCache((prev) => ({ ...prev, [cacheKey]: merged }));
          } else {
            setAnalysisCache((prev) => ({ ...prev, [cacheKey]: updatedWithLive }));
          }
        } catch {
          // Keep live Google translation fallback
        } finally {
          if (reqId === latestSelectReqIdRef.current) {
            setAnalysisLoading(false);
          }
        }
      } else {
        setAnalysisCache((prev) => ({ ...prev, [cacheKey]: instantResult }));
      }
    },
    [activeRealm, currentTractate, selectedDafId, analysisCache, selectedTarget, wordExplainStage]
  );

  // If user switches to 'source-lookup' and sourceDetails isn't populated yet, fetch it on demand
  const handleSelectMode = useCallback(
    async (mode: AnalysisMode) => {
      setActiveMode(mode);
      if (
        mode === 'source-lookup' &&
        selectedTarget &&
        analysisResult &&
        !analysisResult.sourceDetails
      ) {
        const builtin = findBuiltinSourceForText(
          `${selectedTarget.word} ${selectedTarget.sentence.hebrewText}`
        );
        if (builtin) {
          setAnalysisResult((prev) => (prev ? { ...prev, sourceDetails: builtin } : prev));
          return;
        }

        setAnalysisLoading(true);
        try {
          const res = await fetch(getBackendUrl('/api/talmud/source-lookup'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              word: selectedTarget.word,
              sentence: selectedTarget.sentence.hebrewText,
              tractate: currentTractate.nameKa,
              daf: selectedDafId,
            }),
          });
          if (res.ok) {
            const srcData: SourceLookupResult = await res.json();
            setAnalysisResult((prev) =>
              prev ? { ...prev, sourceDetails: srcData } : prev
            );
          }
        } catch {
          // Keep default fallback inside WordSentencePopover
        } finally {
          setAnalysisLoading(false);
        }
      }
    },
    [selectedTarget, analysisResult, currentTractate, selectedDafId]
  );

  const handlePrevAmud = useCallback(
    (fromBottomBar = false) => {
      if (fromBottomBar) {
        lastBottomNavClickRef.current = Date.now();
        setHideBarsOnScroll(false);
      }
      setPageTurnDirection(-1);
      setSelectedTarget(null);
      setWordExplainStage('none');
      setSearchHighlightQuery('');
      playBookPageTurnSound();
      const idx = dafList.indexOf(selectedDafId);
      if (idx > 0) {
        setSelectedDafId(dafList[idx - 1]);
      } else {
        const trIdx = TRACTATES.findIndex((t) => t.id === currentTractate.id);
        const prevTr =
          trIdx > 0 ? TRACTATES[trIdx - 1] : TRACTATES[TRACTATES.length - 1];
        const prevDafList = generateDafListForTractate(prevTr.lastDaf);
        setSelectedTractateId(prevTr.id);
        setSelectedDafId(prevDafList[prevDafList.length - 1] || '2a');
      }
    },
    [dafList, selectedDafId, currentTractate]
  );

  const handleNextAmud = useCallback(
    (fromBottomBar = false) => {
      if (fromBottomBar) {
        lastBottomNavClickRef.current = Date.now();
        setHideBarsOnScroll(false);
      }
      setPageTurnDirection(1);
      setSelectedTarget(null);
      setWordExplainStage('none');
      setSearchHighlightQuery('');
      playBookPageTurnSound();
      const idx = dafList.indexOf(selectedDafId);
      if (idx >= 0 && idx < dafList.length - 1) {
        setSelectedDafId(dafList[idx + 1]);
      } else {
        const trIdx = TRACTATES.findIndex((t) => t.id === currentTractate.id);
        const nextTr =
          trIdx >= 0 && trIdx < TRACTATES.length - 1
            ? TRACTATES[trIdx + 1]
            : TRACTATES[0];
        setSelectedTractateId(nextTr.id);
        setSelectedDafId('2a');
      }
    },
    [dafList, selectedDafId, currentTractate]
  );

  const adjacentDafContextCacheRef = useRef<
    Record<string, { dafExcerptHe: string; dafReferenceKa?: string }>
  >({});

  const handleAudioSyncNavigateToDaf = useCallback(
    (targetDafId: string) => {
      const clean = targetDafId.trim().toLowerCase();
      const curIdx = dafList.indexOf(selectedDafId);
      const nextIdx = dafList.indexOf(clean);
      if (nextIdx < 0 || clean === selectedDafId) return;
      setPageTurnDirection(curIdx >= 0 && nextIdx < curIdx ? -1 : 1);
      setSelectedTarget(null);
      setWordExplainStage('none');
      setSearchHighlightQuery('');
      playBookPageTurnSound();
      setSelectedDafId(clean);
    },
    [dafList, selectedDafId]
  );

  const handleLoadAdjacentDafContext = useCallback(
    async (
      targetDafId: string
    ): Promise<{ dafExcerptHe: string; dafReferenceKa?: string } | null> => {
      const cleanDafId = targetDafId.trim().toLowerCase();
      const cacheKey = `${currentTractate.id}:${cleanDafId}`;
      const memCached = adjacentDafContextCacheRef.current[cacheKey];
      if (memCached) return memCached;

      try {
        const offlineRec = await getDafFromOfflineStorage(currentTractate.id, cleanDafId);
        if (offlineRec?.dafData && offlineRec.dafData.tractateId === currentTractate.id) {
          const allSents = [
            ...(offlineRec.dafData.mishnah || []),
            ...(offlineRec.dafData.gemara || []),
          ];
          const excerptHe = allSents
            .map((s) => s.hebrewText || s.hebrew)
            .filter(Boolean)
            .join('\n')
            .slice(0, 10_000);
          const refKa = allSents
            .map((s, idx) => {
              const he = (s.hebrewText || s.hebrew || '').trim();
              const ka = (s.translationKa || s.explanationKa || '').trim();
              if (!he && !ka) return '';
              const tag = s.source === 'mishnah' ? 'მიშნა' : 'გემარა';
              return ka ? `[${idx + 1} • ${tag}] ${he}\n→ ${ka}` : `[${idx + 1} • ${tag}] ${he}`;
            })
            .filter(Boolean)
            .join('\n')
            .slice(0, 12_000);
          if (excerptHe) {
            const payload = { dafExcerptHe: excerptHe, dafReferenceKa: refKa || undefined };
            adjacentDafContextCacheRef.current[cacheKey] = payload;
            return payload;
          }
        }
      } catch {
        // Fallback to network / curated
      }

      try {
        const resp = await fetch(
          `https://www.sefaria.org/api/texts/${encodeURIComponent(
            `${currentTractate.id}.${cleanDafId}`
          )}?commentary=0&context=0`
        );
        if (resp.ok) {
          const j = await resp.json();
          const hSegs = flattenSefariaTextArray(j.he);
          const eSegs = flattenSefariaTextArray(j.text);
          if (hSegs.length > 0) {
            const excerptHe = hSegs.join('\n').slice(0, 10_000);
            const refKa = hSegs
              .map((he, idx) =>
                eSegs[idx] ? `[${idx + 1}] ${he}\n→ ${eSegs[idx]}` : `[${idx + 1}] ${he}`
              )
              .join('\n')
              .slice(0, 12_000);
            const payload = { dafExcerptHe: excerptHe, dafReferenceKa: refKa || undefined };
            adjacentDafContextCacheRef.current[cacheKey] = payload;
            return payload;
          }
        }
      } catch {
        // Fallback to curated/dynamic
      }

      const base = getCuratedOrDynamicDaf(
        currentTractate.id,
        cleanDafId,
        currentTractate.nameHe,
        currentTractate.nameKa
      );
      const fallbackSents = [...(base.mishnah || []), ...(base.gemara || [])];
      const fallbackHe = fallbackSents
        .map((s) => s.hebrewText || s.hebrew)
        .filter(Boolean)
        .join('\n')
        .slice(0, 10_000);
      if (!fallbackHe) return null;
      const fallbackPayload = { dafExcerptHe: fallbackHe };
      adjacentDafContextCacheRef.current[cacheKey] = fallbackPayload;
      return fallbackPayload;
    },
    [currentTractate.id, currentTractate.nameHe, currentTractate.nameKa]
  );

  const formatNoteTimestamp = () =>
    new Date().toLocaleString('ka-GE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  const handleAddNote = (noteText: string) => {
    const trimmed = noteText.trim();
    if (!selectedTarget || !trimmed) return;
    const newNote: ScholarNote = {
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tractateId: currentTractate.id,
      dafId: selectedDafId,
      sentenceId: selectedTarget.sentence.id,
      word: selectedTarget.word,
      hebrewSnippet: selectedTarget.sentence.hebrewText.slice(0, 90),
      noteText: trimmed,
      createdAt: formatNoteTimestamp(),
      authorName: currentUser?.fullName || undefined,
      replies: [],
    };
    setNotes((prev) => [newNote, ...prev]);
  };

  const handleAddDafNote = (sectionLabel: string, noteText: string) => {
    const trimmed = noteText.trim();
    if (!trimmed) return;
    const firstSentence =
      dafData.mishnah[0] || dafData.gemara[0] || dafData.rashi[0];
    const newNote: ScholarNote = {
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tractateId: currentTractate.id,
      dafId: selectedDafId,
      sentenceId: firstSentence?.id || `${currentTractate.id}-${selectedDafId}`,
      word: sectionLabel || 'მთლიანი დაფი (כל הדף)',
      hebrewSnippet: firstSentence ? firstSentence.hebrewText.slice(0, 90) : `${currentTractate.nameHe} ${selectedDafId}`,
      noteText: trimmed,
      createdAt: formatNoteTimestamp(),
      authorName: currentUser?.fullName || undefined,
      replies: [],
    };
    setNotes((prev) => [newNote, ...prev]);
  };

  const handleUpdateNote = (id: string, noteText: string, sectionLabel?: string) => {
    const trimmed = noteText.trim();
    if (!trimmed) return;
    const updatedAt = formatNoteTimestamp();
    setNotes((prev) =>
      prev.map((n) =>
        n.id === id
          ? {
              ...n,
              noteText: trimmed,
              word: sectionLabel !== undefined ? sectionLabel : n.word,
              updatedAt,
            }
          : n
      )
    );
  };

  const handleDeleteNote = (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  const handleAddNoteReply = (noteId: string, replyText: string) => {
    const trimmed = replyText.trim();
    if (!trimmed) return;
    const newReply = {
      id: `reply-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      text: trimmed,
      createdAt: formatNoteTimestamp(),
      authorName: currentUser?.fullName || undefined,
    };
    setNotes((prev) =>
      prev.map((n) =>
        n.id === noteId
          ? {
              ...n,
              replies: [...(n.replies || []), newReply],
            }
          : n
      )
    );
  };

  const handleUpdateNoteReply = (noteId: string, replyId: string, replyText: string) => {
    const trimmed = replyText.trim();
    if (!trimmed) return;
    const updatedAt = formatNoteTimestamp();
    setNotes((prev) =>
      prev.map((n) =>
        n.id === noteId
          ? {
              ...n,
              replies: (n.replies || []).map((r) =>
                r.id === replyId ? { ...r, text: trimmed, updatedAt } : r
              ),
            }
          : n
      )
    );
  };

  const handleDeleteNoteReply = (noteId: string, replyId: string) => {
    setNotes((prev) =>
      prev.map((n) =>
        n.id === noteId
          ? {
              ...n,
              replies: (n.replies || []).filter((r) => r.id !== replyId),
            }
          : n
      )
    );
  };

  const handlePrevTurSiman = useCallback(
    (fromBottomBar = false) => {
      if (fromBottomBar) {
        lastBottomNavClickRef.current = Date.now();
        setHideBarsOnScroll(false);
      }
      setTurPageDirection(-1);
      setSelectedTarget(null);
      setWordExplainStage('none');
      setSearchHighlightQuery('');
      playBookPageTurnSound();
      if (turSiman > 1) {
        setTurSiman(turSiman - 1);
      } else {
        const curIdx = TUR_BOOKS.findIndex((b) => b.id === currentTurBook.id);
        const prevVol =
          curIdx > 0 ? TUR_BOOKS[curIdx - 1] : TUR_BOOKS[TUR_BOOKS.length - 1];
        setTurBookId(prevVol.id);
        setTurSiman(prevVol.chaptersCount);
      }
    },
    [turSiman, currentTurBook]
  );

  const handleNextTurSiman = useCallback(
    (fromBottomBar = false) => {
      if (fromBottomBar) {
        lastBottomNavClickRef.current = Date.now();
        setHideBarsOnScroll(false);
      }
      setTurPageDirection(1);
      setSelectedTarget(null);
      setWordExplainStage('none');
      setSearchHighlightQuery('');
      playBookPageTurnSound();
      if (turSiman < currentTurBook.chaptersCount) {
        setTurSiman(turSiman + 1);
      } else {
        const curIdx = TUR_BOOKS.findIndex((b) => b.id === currentTurBook.id);
        const nextVol =
          curIdx >= 0 && curIdx < TUR_BOOKS.length - 1
            ? TUR_BOOKS[curIdx + 1]
            : TUR_BOOKS[0];
        setTurBookId(nextVol.id);
        setTurSiman(1);
      }
    },
    [turSiman, currentTurBook]
  );

  const handleToggleDafComplete = (dafKey: string) => {
    const isMarkingComplete = !completedDapim.includes(dafKey);
    setCompletedDapim((prev) =>
      prev.includes(dafKey) ? prev.filter((k) => k !== dafKey) : [...prev, dafKey]
    );
    if (isMarkingComplete) {
      const [trId, dId] = dafKey.split(':');
      const turVol = TUR_BOOKS.find((b) => b.id === trId);
      if (turVol) {
        const sNum = Number(dId) || turSiman;
        emitDafCompletedCelebration({
          dafKey,
          labelKa: `${turVol.nameKa.split(' (')[0]} • სიმანი ${sNum}`,
          labelHe: `${turVol.nameHe} סי׳ ${numberToHebrewGematria(sNum)}`,
        });
        return;
      }
      const trObj = TRACTATES.find((tr) => tr.id === trId) || currentTractate;
      emitDafCompletedCelebration({
        dafKey,
        labelKa: `${trObj.nameKa} • დაფი ${dId || selectedDafId}`,
        labelHe: `${trObj.nameHe} דף ${dId || selectedDafId}`,
      });
    }
  };

  const handleNavigateFromVoiceOrAi = useCallback(
    (tractateId: string, dafId: string, sectionId?: string, highlightQuery?: string) => {
      const cleanTractate =
        TRACTATES.find(
          (tr) =>
            tr.id.toLowerCase() === tractateId.trim().toLowerCase() ||
            tr.nameKa === tractateId.trim() ||
            tr.nameHe === tractateId.trim()
        ) ||
        TRACTATES.find((tr) => tr.id === tractateId) ||
        currentTractate;

      let cleanDafId = dafId.trim().toLowerCase();
      if (/^\d+$/.test(cleanDafId)) {
        cleanDafId = `${cleanDafId}a`;
      }
      const validDapim = generateDafListForTractate(cleanTractate.lastDaf);
      if (!validDapim.includes(cleanDafId)) {
        cleanDafId = validDapim[0] || '2a';
      }

      setActiveRealm('talmud');
      setWorkspaceTab('daf');
      setPageTurnDirection(1);
      setSelectedSederId('all');
      setSelectedTractateId(cleanTractate.id);
      setSelectedDafId(cleanDafId);
      setSelectedTarget(null);
      setWordExplainStage('none');
      setSearchHighlightQuery(highlightQuery ? highlightQuery.trim() : '');
      setRestoreScrollTrigger((c) => c + 1);

      const instantBase = getCuratedOrDynamicDaf(
        cleanTractate.id,
        cleanDafId,
        cleanTractate.nameHe,
        cleanTractate.nameKa
      );
      const instantComms = getBuiltinSefariaCommentaries(cleanTractate.id, cleanDafId);
      setDafData({
        ...instantBase,
        allCommentaries:
          instantBase.allCommentaries && instantBase.allCommentaries.length > 0
            ? instantBase.allCommentaries
            : instantComms,
      });

      const scrollToTarget = () => {
        if (sectionId) {
          const el = document.getElementById(sectionId);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
          }
        }
        const anchorEl = document.getElementById('talmud-daf-folio-anchor');
        if (anchorEl) {
          anchorEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      };

      requestAnimationFrame(scrollToTarget);
      setTimeout(scrollToTarget, 140);
    },
    [currentTractate]
  );

  const handleNavigateFromShasSearch = useCallback(
    (item: ShasSearchResultItem, options?: ShasJumpOptions) => {
      const sectionMeta = SHAS_SECTION_LABELS[item.section];
      const targetPhrase = (item.matchedPhraseHe || item.plainSnippetHe || '').trim();
      handleNavigateFromVoiceOrAi(
        item.tractateId,
        item.dafId,
        sectionMeta?.domSectionId,
        targetPhrase
      );

      if (typeof window === 'undefined') return;
      const requestId = `shas-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const focusDetail = {
        requestId,
        tractateId: item.tractateId,
        dafId: item.dafId,
        section: item.section,
        phrase: targetPhrase,
        focusCommentary: Boolean(options?.focusCommentary),
        activatedAt: Date.now(),
      };
      window.dispatchEvent(new CustomEvent('talmud-shas-search-focus', { detail: focusDetail }));
      window.setTimeout(() => {
        window.dispatchEvent(
          new CustomEvent('talmud-shas-search-focus', { detail: focusDetail })
        );
      }, 280);
      window.setTimeout(() => {
        window.dispatchEvent(
          new CustomEvent('talmud-shas-commentary-focus', {
            detail: {
              tractateId: item.tractateId,
              dafId: item.dafId,
              section: item.section,
              phrase: targetPhrase,
              focusCommentary: Boolean(options?.focusCommentary),
            },
          })
        );
      }, 120);
    },
    [handleNavigateFromVoiceOrAi]
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onNavigateReq = (e: Event) => {
      const detail = (
        e as CustomEvent<{ item?: ShasSearchResultItem; options?: ShasJumpOptions }>
      ).detail;
      if (detail?.item) {
        handleNavigateFromShasSearch(detail.item, detail.options);
      }
    };
    window.addEventListener('talmud-shas-navigate-request', onNavigateReq);
    return () => {
      window.removeEventListener('talmud-shas-navigate-request', onNavigateReq);
    };
  }, [handleNavigateFromShasSearch]);

  const activeLangObj =
    LANGUAGE_OPTIONS.find((l) => l.id === uiLang) || LANGUAGE_OPTIONS[0];

  const barsHidden = hideBarsOnScroll;

  return (
    <div
      data-talmud-app="true"
      className={`min-h-screen w-full max-w-[100vw] overflow-x-clip ${
        isDafMobileFullscreen || activeRealm === 'sefaria-ka'
          ? 'pt-0 pb-0'
          : `${barsHidden ? 'pt-0' : 'pt-[54px] sm:pt-[58px]'} ${isDockCollapsed ? 'pb-0' : 'pb-28'}`
      } transition-all duration-300 ${
        theme === 'celestial-slate'
          ? 'bg-[#EBF3FB] text-[#1E293B]'
          : isDark
            ? 'bg-[#0B1524] text-[#E2E8F0]'
            : 'bg-[#EBF4FF] text-[#12241A]'
      }`}
    >
      {/* FIXED DYNAMIC TOP HEADER — DAY (SOFT SKY BLUE / LIGHT WOOD) & NIGHT (CELESTIAL NAVY) */}
      <header
        data-crystal-bar="true"
        className={`fixed top-0 left-0 right-0 z-[95] w-full max-w-[100vw] box-border px-2 sm:px-4 lg:px-6 ${
          isScrolledCompact ? 'py-1 sm:py-1.5' : 'py-1.5 sm:py-2'
        } ${
          theme === 'celestial-slate'
            ? 'bg-[#EBF3FB]/98 border-b border-[#BED4EB] shadow-[0_2px_14px_rgba(30,58,95,0.08)] text-[#1E293B]'
            : isDark
              ? 'bg-[#0F1E33]/98 border-b border-[#1E3352] shadow-[0_4px_24px_rgba(0,0,0,0.5)]'
              : 'bg-[#F2F7FC]/98 border-b border-[#CFE1F4] shadow-[0_2px_14px_rgba(15,35,60,0.06)]'
        } backdrop-blur-xl flex items-center justify-between gap-2 transition-all duration-500 ease-in-out ${
          barsHidden ||
          isDafMobileFullscreen ||
          activeRealm === 'sefaria-ka' ||
          isDafSearchOpen ||
          isGazeHudOpen ||
          isAudioSyncOpen
            ? '-translate-y-full opacity-0 pointer-events-none'
            : 'translate-y-0 opacity-100'
        }`}
      >
        {/* Left Brand Zone: Deep Recessed 3D Glass Socket with Golden Rim + Spinning Sphere Crown & Magen David */}
        <div className="crystal-sphere-socket shrink-0">
          <button
            type="button"
            data-raw-btn="true"
            onClick={() => setIsLogoMenuOpen((v) => !v)}
            title="აპლიკაციის მენიუ — კრისტალური სამეფო გვირგვინი და მბრუნავი მაგენ დავითი"
            aria-label="აპლიკაციის მენიუ"
            className="crystal-orb relative w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center shrink-0 hover:scale-105 active:scale-95 transition-transform cursor-pointer focus:outline-none"
          >
            <AxialRotatingSphereCanvas accentColor="#F59E0B" idx={0} />
            <motion.span
              animate={{ rotateY: [0, 360] }}
              transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
              style={{ transformStyle: 'preserve-3d' }}
              className="relative z-10 flex items-center justify-center"
            >
              <SpinningCrystalCrownMagenDavidEmblem size={24} />
            </motion.span>
          </button>
        </div>

        {/* Center-Right Workspace Tab Concept Switcher + Quick Controls (Smooth scroll, never overlaps brand) */}
        <div className="flex-1 min-w-0 flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar flex-nowrap whitespace-nowrap scroll-smooth crystal-pocket py-1">
          {/* Tab Concept Switcher with Light Wood styling */}
          <div
            className={`inline-flex items-center p-0.5 rounded-xl border shrink-0 shadow-xs ${
              isDark
                ? 'bg-[#152338] border-[#253D63]'
                : 'bg-[#EFE3D3] border-[#DECAB3]'
            }`}
          >
            {(
              [
                { id: 'daf', icon: '📜', labelKa: 'დაფი', title: 'წმინდა დაფის მთავარი ეკრანი' },
                { id: 'controls', icon: '🧭', labelKa: 'ტრაქტატი', title: 'კასკადური სარჩევი (სედერი • ტრაქტატი • ფერეკი • მიშნა)' },
                { id: 'study-hub', icon: '🏛️', labelKa: 'ცენტრი 30+', title: '30+ სასწავლო მოდული და მეფორშიმი' },
              ] as const
            ).map((tab) => {
              const active = workspaceTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setWorkspaceTab(tab.id);
                    if (tab.id === 'daf') {
                      setShowAboveDaf(false);
                      document
                        .getElementById('talmud-daf-folio-anchor')
                        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    } else if (tab.id === 'controls') {
                      setIsCascadingSelectorOpen(true);
                    } else if (tab.id === 'study-hub') {
                      setShowBelowDaf(true);
                      setIsStudyCenterCollapsed(false);
                      setTimeout(() => {
                        document
                          .getElementById('daf-section-study-center')
                          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }, 80);
                    }
                  }}
                  title={tab.title}
                  className={`px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-black transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? isDark
                        ? 'bg-[#E6A64C] text-[#140A02] shadow-xs'
                        : 'bg-[#D49B45] text-[#140A02] shadow-xs'
                      : isDark
                        ? 'text-[#CBD5E1] hover:text-white hover:bg-white/10'
                        : 'text-[#4A2E1B] hover:text-black hover:bg-white/60'
                  }`}
                >
                  <span className="inline-flex items-center gap-1 truncate">
                    <AnimatedGlobeIconWrapper duration={6}>
                      <span className="text-xs select-none">{tab.icon}</span>
                    </AnimatedGlobeIconWrapper>
                    <span>{tab.labelKa}</span>
                  </span>
                </button>
              );
            })}
          </div>

          {/* Settings Trigger inside scrollable toolbar */}
          <button
            type="button"
            onClick={() => {
              setIsSettingsModalOpen(true);
              setIsRecentDropdownOpen(false);
              setIsLangDropdownOpen(false);
            }}
            className={`h-8 sm:h-9 px-2.5 rounded-xl border text-[11px] sm:text-xs font-black flex items-center gap-1.5 transition-all duration-300 cursor-pointer shrink-0 shadow-xs ${
              isDark
                ? 'bg-[#152338] hover:bg-[#203656] border-[#253D63] text-[#FAF5EB]'
                : 'bg-white hover:bg-[#FAF4EC] border-[#DECAB3] text-[#1A0F07]'
            }`}
            title="პარამეტრების მენიუ"
          >
            <AnimatedGlobeIconWrapper duration={6.5}>
              <Settings className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            </AnimatedGlobeIconWrapper>
            <span className="hidden sm:inline">პარამეტრები</span>
          </button>

          {/* Export & Download Trigger inside scrollable toolbar */}
          <button
            type="button"
            onClick={() => {
              setIsExportModalOpen(true);
              setIsRecentDropdownOpen(false);
              setIsLangDropdownOpen(false);
            }}
            className={`h-8 sm:h-9 px-2.5 rounded-xl border text-[11px] sm:text-xs font-black flex items-center gap-1.5 transition-all duration-300 cursor-pointer shrink-0 shadow-xs ${
              isDark
                ? 'bg-amber-950/70 hover:bg-amber-900 border-amber-600/50 text-amber-200'
                : 'bg-amber-100/80 hover:bg-amber-200/90 border-amber-400 text-amber-950'
            }`}
            title="პროექტისა და კოდის ექსპორტი (Source Code ZIP, Full ZIP, APK)"
          >
            <Archive className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            <span className="font-extrabold">ექსპორტი</span>
          </button>

          {/* 0a) Live Online Users Counter & Modern Auth Trigger */}
          <button
            type="button"
            onClick={() => {
              setIsAuthModalOpen(true);
              setIsRecentDropdownOpen(false);
              setIsLangDropdownOpen(false);
            }}
            title="ამჟამად აპლიკაციაში ონლაინ მყოფი მომხმარებლები და რეგისტრაცია"
            className="h-8 sm:h-9 px-2.5 rounded-xl border border-emerald-600/70 bg-emerald-100 hover:bg-emerald-200/90 dark:bg-emerald-950/90 dark:hover:bg-emerald-900 text-emerald-950 dark:text-emerald-100 text-[11px] sm:text-xs font-black flex items-center gap-1.5 cursor-pointer shrink-0 shadow-xs transition-all"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-600 dark:bg-emerald-400 animate-pulse shrink-0" />
            <AnimatedGlobeIconWrapper duration={5.5}>
              <Users className="w-3.5 h-3.5 text-emerald-800 dark:text-emerald-300 shrink-0" />
            </AnimatedGlobeIconWrapper>
            <span className="tabular-nums font-black text-emerald-950 dark:text-emerald-100">{onlineCount}</span>
            <span className="hidden xl:inline text-[11px] font-black text-emerald-950 dark:text-emerald-100">
              {currentUser ? currentUser.fullName.split(' ')[0] : t.onlineLabel}
            </span>
          </button>

          {/* 0b) 3D Galactic Globe Trigger */}
          <button
            type="button"
            onClick={() => {
              setIsGlobeOpen(true);
              setIsRecentDropdownOpen(false);
              setIsLangDropdownOpen(false);
            }}
            title="გალაქტიკური 3D გლობუსი"
            className="h-8 sm:h-9 px-2.5 rounded-xl border border-[#C5B49D] dark:border-amber-500/30 bg-white dark:bg-[#201812] hover:bg-[#FAF6F0] dark:hover:bg-[#2C211A] text-[#120B04] dark:text-[#FAF5EB] text-[11px] sm:text-xs font-black flex items-center gap-1.5 cursor-pointer shrink-0 shadow-xs transition-all"
          >
            <AnimatedMiniGlobeIcon sizeClass="w-5 h-5 sm:w-5.5 sm:h-5.5" iconSizeClass="w-2.5 h-2.5 sm:w-3 sm:h-3" />
            <span className="hidden lg:inline">{t.globeBtn}</span>
          </button>

          {/* 0c) Crystal Mouse Joystick & Smart Line Navigator Trigger */}
          <button
            type="button"
            onClick={() => {
              setIsJoystickOpen((v) => !v);
              setIsRecentDropdownOpen(false);
              setIsLangDropdownOpen(false);
            }}
            title="კრისტალური ჯოისტიკი & ვირტუალური მაუსი (სტრიქონებზე გადასვლა, ეკრანზე მოძრაობა, იად-თორა)"
            className={`h-8 sm:h-9 px-2.5 rounded-xl border text-[11px] sm:text-xs font-black flex items-center gap-1.5 cursor-pointer shrink-0 transition-all shadow-xs ${
              isJoystickOpen
                ? 'bg-[#78350F] dark:bg-amber-600 text-white border-[#4E2106] dark:border-amber-300 shadow-sm ring-1 ring-[#78350F]/40'
                : 'border-[#C5B49D] dark:border-amber-500/30 bg-white dark:bg-[#201812] hover:bg-[#FAF6F0] dark:hover:bg-[#2C211A] text-[#120B04] dark:text-[#FAF5EB]'
            }`}
          >
            <AnimatedGlobeIconWrapper duration={6}>
              <Gamepad2 className="w-4 h-4 text-amber-700 dark:text-amber-400 stroke-[2.2] shrink-0" />
            </AnimatedGlobeIconWrapper>
            <span className="hidden lg:inline">ჯოისტიკი</span>
          </button>

          {/* 1) Above-Daf Show/Hide Button */}
          <button
            type="button"
            onClick={() => setShowAboveDaf((v) => !v)}
            className={`h-8 sm:h-9 min-w-[32px] sm:min-w-[36px] px-2.5 rounded-xl border text-[11px] font-black flex items-center justify-center gap-1 transition-all duration-300 cursor-pointer shrink-0 shadow-xs ${
              showAboveDaf
                ? 'bg-[#78350F] dark:bg-amber-600 text-white border-[#4E2106] dark:border-amber-300 shadow-sm'
                : 'bg-white dark:bg-[#201812] hover:bg-[#FAF6F0] dark:hover:bg-[#2C211A] border-[#C5B49D] dark:border-amber-500/30 text-[#120B04] dark:text-[#FAF5EB]'
            }`}
            title="თალმუდის დაფის ზემოთ არსებული პანელის გამოჩენა / დამალვა"
          >
            <span className="flex flex-col items-center justify-center leading-none">
              <span className="w-3.5 sm:w-4 h-[2px] rounded-full bg-current mb-[2px]" />
              <AnimatedGlobeIconWrapper duration={5.8}>
                {showAboveDaf ? (
                  <Eye className="w-3.5 h-3.5" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5" />
                )}
              </AnimatedGlobeIconWrapper>
            </span>
            <span className="hidden xl:inline whitespace-nowrap">
              {t.abovePanel}
            </span>
          </button>

          {/* 2) Below-Daf Show/Hide Button */}
          <button
            type="button"
            onClick={() => setShowBelowDaf((v) => !v)}
            className={`h-8 sm:h-9 min-w-[32px] sm:min-w-[36px] px-2.5 rounded-xl border text-[11px] font-black flex items-center justify-center gap-1 transition-all duration-300 cursor-pointer shrink-0 shadow-xs ${
              showBelowDaf
                ? 'bg-[#78350F] dark:bg-amber-600 text-white border-[#4E2106] dark:border-amber-300 shadow-sm'
                : 'bg-white dark:bg-[#201812] hover:bg-[#FAF6F0] dark:hover:bg-[#2C211A] border-[#C5B49D] dark:border-amber-500/30 text-[#120B04] dark:text-[#FAF5EB]'
            }`}
            title="თალმუდის დაფის ქვემოთ არსებული პანელის გამოჩენა / დამალვა"
          >
            <span className="flex flex-col items-center justify-center leading-none">
              <AnimatedGlobeIconWrapper duration={5.8}>
                {showBelowDaf ? (
                  <Eye className="w-3.5 h-3.5" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5" />
                )}
              </AnimatedGlobeIconWrapper>
              <span className="w-3.5 sm:w-4 h-[2px] rounded-full bg-current mt-[2px]" />
            </span>
            <span className="hidden xl:inline whitespace-nowrap">
              {t.belowPanel}
            </span>
          </button>

          {/* 2b) Recently Viewed Pages Trigger */}
          <button
            type="button"
            onClick={() => {
              setIsRecentDropdownOpen((v) => !v);
              setIsLangDropdownOpen(false);
            }}
            className={`h-8 sm:h-9 min-w-[32px] sm:min-w-[36px] px-2.5 rounded-xl border text-xs font-black flex items-center justify-center gap-1 transition-all duration-300 cursor-pointer shrink-0 shadow-xs ${
              isRecentDropdownOpen
                ? 'bg-[#78350F] dark:bg-amber-600 text-white border-[#4E2106] dark:border-amber-300 shadow-sm'
                : 'bg-white dark:bg-[#201812] hover:bg-[#FAF6F0] dark:hover:bg-[#2C211A] border-[#C5B49D] dark:border-amber-500/30 text-[#120B04] dark:text-[#FAF5EB]'
            }`}
            title="ბოლოს ნანახი დაფები (Recently Viewed)"
          >
            <AnimatedGlobeIconWrapper duration={6.2}>
              <History className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-700 dark:text-amber-400 shrink-0" />
            </AnimatedGlobeIconWrapper>
            <span className="hidden xl:inline whitespace-nowrap">{t.historyBtn}</span>
          </button>

          {/* 2c) Full Offline Library Button */}
          <button
            type="button"
            onClick={() => {
              setIsOfflineLibraryModalOpen(true);
              setIsRecentDropdownOpen(false);
              setIsLangDropdownOpen(false);
            }}
            className={`h-8 sm:h-9 min-w-[32px] sm:min-w-[36px] px-2.5 rounded-xl border text-xs font-black flex items-center justify-center gap-1 transition-all duration-300 cursor-pointer shrink-0 shadow-xs ${
              !isOnlineStatus
                ? 'bg-amber-100 dark:bg-amber-950/80 border-amber-600 text-[#422006] dark:text-[#FAF5EB] shadow-sm'
                : 'bg-white dark:bg-[#201812] hover:bg-[#FAF6F0] dark:hover:bg-[#2C211A] border-[#C5B49D] dark:border-amber-500/30 text-[#120B04] dark:text-[#FAF5EB]'
            }`}
            title="სრული ოფლაინ ბიბლიოთეკა და ტრაქტატების ჩამომტვირთავი"
          >
            <AnimatedGlobeIconWrapper duration={6}>
              {!isOnlineStatus ? (
                <WifiOff className="w-3.5 h-3.5 text-amber-700 dark:text-amber-300 shrink-0" />
              ) : (
                <HardDrive className="w-3.5 h-3.5 text-amber-800 dark:text-[#DECAA9] shrink-0" />
              )}
            </AnimatedGlobeIconWrapper>
            <span className="hidden xl:inline whitespace-nowrap">{t.offlineShas}</span>
            {offlineCachedCount > 0 && (
              <span className="hidden sm:inline px-1.5 py-0.2 rounded-full text-[10px] bg-[#6B4226] border border-[#C49A6C]/60 text-[#FAF5EB] font-bold">
                {offlineCachedCount}
              </span>
            )}
          </button>

          {/* 3) Language Dropdown Trigger — Animated Mini Globe Icon */}
          <button
            type="button"
            onClick={() => {
              setIsLangDropdownOpen((v) => !v);
              setIsRecentDropdownOpen(false);
            }}
            className={`h-8 sm:h-9 px-2 rounded-xl border text-[11px] sm:text-xs font-black flex items-center gap-1.5 transition-all duration-300 cursor-pointer shrink-0 shadow-xs ${
              isLangDropdownOpen
                ? 'bg-[#78350F] dark:bg-amber-600 text-white border-[#4E2106] dark:border-amber-300 shadow-sm'
                : 'bg-white dark:bg-[#201812] hover:bg-[#FAF6F0] dark:hover:bg-[#2C211A] border-[#C5B49D] dark:border-amber-500/30 text-[#120B04] dark:text-[#FAF5EB]'
            }`}
            title="ენის არჩევა (7 ენა)"
          >
            <AnimatedMiniGlobeIcon sizeClass="w-5 h-5" iconSizeClass="w-2.5 h-2.5" />
            <span className="uppercase tracking-tight font-black">{activeLangObj.short}</span>
            <ChevronDown
              className={`w-3 h-3 shrink-0 transition-transform duration-300 ${
                isLangDropdownOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {/* 3a) Direct Torah / Chumash Access (Icon-only) */}
          <button
            type="button"
            onClick={() => setActiveRealm((prev) => (prev === 'torah' ? 'talmud' : 'torah'))}
            className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl border flex items-center justify-center transition-all duration-300 cursor-pointer shrink-0 shadow-xs ${
              activeRealm === 'torah'
                ? 'bg-[#C89456] text-[#140A02] border-[#8C5D2A] shadow-sm ring-1 ring-[#C89456]/40'
                : 'bg-white hover:bg-[#FAF4EC] dark:bg-[#152338] dark:hover:bg-[#203656] border-[#DECAB3] dark:border-[#253D63] text-amber-800 dark:text-amber-300'
            }`}
            title="ხუმაში • חומש — წმინდა თორა და צורת הדף"
            aria-label="ხუმაში"
          >
            <AnimatedGlobeIconWrapper duration={6}>
              <BookOpen className="w-4 h-4 stroke-[2.2]" />
            </AnimatedGlobeIconWrapper>
          </button>

          {/* 3a-1) Direct Siddur Access (Icon-only) */}
          <button
            type="button"
            onClick={() => setActiveRealm((prev) => (prev === 'siddur' ? 'talmud' : 'siddur'))}
            className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl border flex items-center justify-center transition-all duration-300 cursor-pointer shrink-0 shadow-xs ${
              activeRealm === 'siddur'
                ? 'bg-[#C89456] text-[#140A02] border-[#8C5D2A] shadow-sm ring-1 ring-[#C89456]/40'
                : 'bg-white hover:bg-[#FAF4EC] dark:bg-[#152338] dark:hover:bg-[#203656] border-[#DECAB3] dark:border-[#253D63] text-amber-700 dark:text-amber-300'
            }`}
            title="სიდური • סידור כוונת הלב — ლოცვები და კავანოთი"
            aria-label="სიდური"
          >
            <AnimatedGlobeIconWrapper duration={5.5}>
              <Flame className="w-4 h-4 stroke-[2.2]" />
            </AnimatedGlobeIconWrapper>
          </button>

          {/* 3a-2) Direct Yalkut Yosef Access (Icon-only) */}
          <button
            type="button"
            onClick={() =>
              setActiveRealm((prev) => (prev === 'yalkut-yosef' ? 'talmud' : 'yalkut-yosef'))
            }
            className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl border flex items-center justify-center transition-all duration-300 cursor-pointer shrink-0 shadow-xs ${
              activeRealm === 'yalkut-yosef'
                ? 'bg-[#C89456] text-[#140A02] border-[#8C5D2A] shadow-sm ring-1 ring-[#C89456]/40'
                : 'bg-white hover:bg-[#FAF4EC] dark:bg-[#152338] dark:hover:bg-[#203656] border-[#DECAB3] dark:border-[#253D63] text-amber-800 dark:text-amber-300'
            }`}
            title="იალკუტ იოსეფი • ילקוט יוסף — ჰალახა და შულხან არუხი"
            aria-label="იალკუტ იოსეფი"
          >
            <AnimatedGlobeIconWrapper duration={6.2}>
              <Scale className="w-4 h-4 stroke-[2.2]" />
            </AnimatedGlobeIconWrapper>
          </button>

          {/* 3a-3) Direct Daily Two Halakhot Access (Icon-only) */}
          <button
            type="button"
            onClick={() =>
              setActiveRealm((prev) => (prev === 'daily-halakhot' ? 'talmud' : 'daily-halakhot'))
            }
            className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl border flex items-center justify-center transition-all duration-300 cursor-pointer shrink-0 shadow-xs ${
              activeRealm === 'daily-halakhot'
                ? 'bg-emerald-700 text-white border-emerald-900 shadow-sm ring-1 ring-emerald-600/40'
                : 'bg-white hover:bg-[#FAF4EC] dark:bg-[#152338] dark:hover:bg-[#203656] border-[#DECAB3] dark:border-[#253D63] text-emerald-800 dark:text-emerald-300'
            }`}
            title="ყოველდღიური 2 ჰალახა • שתי הלכות בכל יום"
            aria-label="2 ჰალახა"
          >
            <AnimatedGlobeIconWrapper duration={6}>
              <Calendar className="w-4 h-4 stroke-[2.2]" />
            </AnimatedGlobeIconWrapper>
          </button>

          {/* 3b) Direct Daily Blessings Access (Icon-only, not gift icon) */}
          <button
            type="button"
            onClick={() =>
              setActiveRealm((prev) => (prev === 'blessings' ? 'talmud' : 'blessings'))
            }
            className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl border flex items-center justify-center transition-all duration-300 cursor-pointer shrink-0 shadow-xs ${
              activeRealm === 'blessings'
                ? 'bg-[#C89456] text-[#140A02] border-[#8C5D2A] shadow-sm'
                : 'bg-white hover:bg-[#FAF4EC] dark:bg-[#152338] dark:hover:bg-[#203656] border-[#DECAB3] dark:border-[#253D63] text-amber-800 dark:text-amber-300'
            }`}
            title="ყოველდღიური კურთხევები • ברכות הנהנין והמצוות"
            aria-label="კურთხევები"
          >
            <AnimatedGlobeIconWrapper duration={6}>
              <HeartHandshake className="w-4 h-4 stroke-[2.2]" />
            </AnimatedGlobeIconWrapper>
          </button>

          {/* 3c) Direct Shas-wide Text Search Modal */}
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('talmud-open-shas-search'))}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl border flex items-center justify-center transition-all duration-300 cursor-pointer shrink-0 shadow-xs bg-white hover:bg-[#FAF4EC] dark:bg-[#152338] dark:hover:bg-[#203656] border-[#DECAB3] dark:border-[#253D63] text-amber-800 dark:text-amber-300"
            title="მთელ შასში ძიება — მიშნა, გემარა, რაში, თოსაფოთი (Ctrl+Shift+F)"
            aria-label="მთელ შასში ძიება"
          >
            <AnimatedGlobeIconWrapper duration={6}>
              <Search className="w-4 h-4 stroke-[2.2]" />
            </AnimatedGlobeIconWrapper>
          </button>
        </div>

        {/* Fixed day/night switch — seated inside deep recessed 3D golden-rimmed glass sphere socket */}
        <div className="crystal-sphere-socket shrink-0">
          <button
            type="button"
            data-raw-btn="true"
            onClick={cycleNextTheme}
            className="crystal-orb relative w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center shrink-0 hover:scale-105 active:scale-95 transition-transform cursor-pointer focus:outline-none"
            title={isDark ? 'დღის რეჟიმი' : 'ღამის რეჟიმი'}
            aria-label={isDark ? 'დღის რეჟიმზე გადასვლა' : 'ღამის რეჟიმზე გადასვლა'}
          >
            <AxialRotatingSphereCanvas accentColor="#F59E0B" idx={1} />
            <AnimatedGlobeIconWrapper duration={6}>
              {isDark ? <Sun className="w-4 h-4 stroke-[2.25]" /> : <Moon className="w-4 h-4 stroke-[2.25]" />}
            </AnimatedGlobeIconWrapper>
          </button>
        </div>
      </header>

      {/* VIEWPORT-CLAMPED RECENTLY VIEWED DAFIM DROPDOWN (SOFT SLOW FADE-IN / FADE-OUT) */}
      <AnimatePresence>
        {isRecentDropdownOpen && (
          <>
            <motion.div
              key="recent-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4, ease: 'easeInOut' }}
              onClick={() => setIsRecentDropdownOpen(false)}
              className="fixed inset-0 z-[125] bg-black/25"
            />
            <motion.div
              key="recent-dropdown-panel"
              initial={{ opacity: 0, y: -10, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.97 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className={`fixed top-[62px] sm:top-[68px] left-3 right-3 mx-auto w-[calc(100vw-24px)] max-w-[350px] sm:left-auto sm:right-6 sm:mx-0 sm:w-80 box-border rounded-2xl border-2 p-3 shadow-[0_18px_45px_rgba(0,0,0,0.75)] backdrop-blur-2xl z-[130] ${
                isDark
                  ? 'bg-[#21160F]/98 border-[#C49A6C]/70 text-[#FAF5EB]'
                  : 'bg-[#FAF5EB]/98 border-[#4A2E1B]/70 text-[#21160F]'
              }`}
            >
              <div className="px-2 py-1.5 text-[11px] font-extrabold uppercase tracking-wider opacity-85 border-b border-[#8C6239]/35 mb-2 flex items-center justify-between gap-2">
                <span className="truncate">ბოლოს ნანახი დაფები</span>
                <span dir="rtl" className="shrink-0">דפים אחרונים</span>
              </div>
              {/* Sort Mode Toggle: Most Recently Viewed vs Tractate Order */}
              <div className="grid grid-cols-2 gap-1.5 mb-2.5 p-1 rounded-xl bg-black/15 border border-[#8C6239]/30">
                <button
                  type="button"
                  onClick={() => setRecentSortOrder('recent')}
                  className={`px-2 py-1.5 rounded-lg text-[10.5px] font-extrabold transition-all cursor-pointer truncate ${
                    recentSortOrder === 'recent'
                      ? 'bg-gradient-to-b from-[#6B4226] to-[#4A2E1B] text-[#FAF5EB] shadow-sm border border-[#C49A6C]/60'
                      : isDark
                        ? 'text-[#E8D8BE]/75 hover:text-[#FAF5EB]'
                        : 'text-[#3B2313]/75 hover:text-[#21160F]'
                  }`}
                  title="დალაგება ბოლოს ნანახის მიხედვით (Most Recently Viewed)"
                >
                  ბოლოს ნანახით
                </button>
                <button
                  type="button"
                  onClick={() => setRecentSortOrder('tractate')}
                  className={`px-2 py-1.5 rounded-lg text-[10.5px] font-extrabold transition-all cursor-pointer truncate ${
                    recentSortOrder === 'tractate'
                      ? 'bg-gradient-to-b from-[#6B4226] to-[#4A2E1B] text-[#FAF5EB] shadow-sm border border-[#C49A6C]/60'
                      : isDark
                        ? 'text-[#E8D8BE]/75 hover:text-[#FAF5EB]'
                        : 'text-[#3B2313]/75 hover:text-[#21160F]'
                  }`}
                  title="დალაგება ტრაქტატების კანონიკური რიგით (Tractate Order)"
                >
                  ტრაქტატის რიგით
                </button>
              </div>
              <div className="max-h-64 overflow-y-auto space-y-1.5 pr-0.5">
                {sortedRecentlyViewedDapim.map((item) => {
                  const isCurrent =
                    item.tractateId === currentTractate.id && item.dafId === selectedDafId;
                  const tractateOrderIndex =
                    TRACTATES.findIndex((tr) => tr.id === item.tractateId) + 1;
                  return (
                    <button
                      key={`${item.tractateId}:${item.dafId}`}
                      type="button"
                      onClick={() => {
                        handleNavigateFromVoiceOrAi(item.tractateId, item.dafId);
                        setIsRecentDropdownOpen(false);
                      }}
                      className={`w-full px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between gap-2 transition-all duration-300 cursor-pointer box-border ${
                        isCurrent
                          ? 'bg-[#5C3A21] text-[#FAF5EB] shadow-sm'
                          : isDark
                            ? 'hover:bg-[#332217] text-[#F5ECDA] bg-[#2B1B10]/60'
                            : 'hover:bg-[#E8D8BE] text-[#21160F] bg-[#EFE4D0]/70'
                      }`}
                    >
                      <div className="min-w-0 flex-1 text-left">
                        <div className="truncate font-extrabold flex items-center gap-1.5">
                          {recentSortOrder === 'tractate' && tractateOrderIndex > 0 && (
                            <span className="px-1.5 py-0.2 rounded-md text-[9.5px] bg-[#8C6239]/35 border border-[#C49A6C]/40">
                              #{tractateOrderIndex}
                            </span>
                          )}
                          <span className="truncate">
                            {item.tractateNameKa} • {item.dafId}
                          </span>
                        </div>
                        <div
                          dir="rtl"
                          className={`text-[11px] font-serif truncate ${
                            isCurrent ? 'text-[#E8D8BE]' : 'text-[#8C6239]'
                          }`}
                        >
                          {item.tractateNameHe} דף {item.dafId}
                        </div>
                      </div>
                      {isCurrent && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* VIEWPORT-CLAMPED LANGUAGE DROPDOWN (SOFT SLOW FADE-IN / FADE-OUT) */}
      <AnimatePresence>
        {isLangDropdownOpen && (
          <>
            <motion.div
              key="lang-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4, ease: 'easeInOut' }}
              onClick={() => setIsLangDropdownOpen(false)}
              className="fixed inset-0 z-[125] bg-black/25"
            />
            <motion.div
              key="lang-dropdown-panel"
              initial={{ opacity: 0, y: -10, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.97 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className={`fixed top-[62px] sm:top-[68px] left-3 right-3 mx-auto w-[calc(100vw-24px)] max-w-[260px] sm:left-auto sm:right-4 sm:mx-0 sm:w-60 box-border rounded-2xl border-2 p-2.5 shadow-[0_18px_45px_rgba(0,0,0,0.75)] backdrop-blur-2xl z-[130] ${
                isDark
                  ? 'bg-[#21160F]/98 border-[#C49A6C]/70 text-[#FAF5EB]'
                  : 'bg-[#FAF5EB]/98 border-[#4A2E1B]/70 text-[#21160F]'
              }`}
            >
              <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider opacity-80 border-b border-[#8C6239]/30 mb-1.5">
                ენის არჩევა • Language
              </div>
              <div className="space-y-1">
                {LANGUAGE_OPTIONS.map((lang) => {
                  const active = uiLang === lang.id;
                  return (
                    <button
                      key={lang.id}
                      type="button"
                      onClick={() => {
                        setUiLang(lang.id);
                        setIsLangDropdownOpen(false);
                      }}
                      className={`w-full px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center justify-between gap-2 transition-all duration-300 cursor-pointer box-border ${
                        active
                          ? 'bg-[#5C3A21] text-[#FAF5EB] shadow-sm'
                          : isDark
                            ? 'hover:bg-[#332217] text-[#F5ECDA]'
                            : 'hover:bg-[#E8D8BE] text-[#21160F]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[11px] font-black uppercase min-w-[28px] text-left">
                          {lang.short}
                        </span>
                        <span className="truncate">{lang.native}</span>
                      </div>
                      {active && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* DAILY STUDY DEDICATION & SINGLE-LINE QUICK ACCESS REALMS RIBBON (Hidden in Siddur, Torah & Tur so user lands directly on Daf) */}
      {showAboveDaf && activeRealm !== 'siddur' && activeRealm !== 'torah' && activeRealm !== 'tur' && (
        <DailyStudyDedicationRibbon
          activeDedication={activeDedication}
          onOpenDedicationModal={() => setIsDedicationModalOpen(true)}
          activeRealm={activeRealm}
          onSelectRealm={(r) => setActiveRealm(r)}
          isDark={isDark}
        />
      )}



      {/* MAIN TZURAT HADAF 3D FOLIO CANVAS — TALMUD, TANAKH, HALAKHA SCHOOLS, BLESSINGS OR CALENDAR */}
      {!isGlobeOpen && (
      <main
        id="talmud-main-content"
        style={{
          scrollSnapType:
            isDafMobileFullscreen || activeRealm === 'sefaria-ka' ? 'none' : 'y proximity',
          scrollPaddingTop: '64px',
        }}
        className={`w-full max-w-[1920px] mx-auto transition-all ${
          isDafMobileFullscreen || activeRealm === 'sefaria-ka'
            ? 'p-0 m-0 max-w-none'
            : 'px-1 sm:px-3 lg:px-5 py-1.5'
        }`}
      >
        {activeRealm === 'sefaria-ka' ? (
          <SefariaGeorgiaView
            isDark={isDark}
            onBackToGlobe={() => setIsGlobeOpen(true)}
            onOpenMainMenu={() => setIsLogoMenuOpen((v) => !v)}
          />
        ) : activeRealm === 'calendar' ? (
          <HebrewHalakhicCalendarView
            isDark={isDark}
            onNavigateToRealm={handleNavigateRealmOrTalmud}
            externalSelectedDate={sharedCalendarDate}
            onSelectDateExternal={(d) => setSharedCalendarDate(d)}
            onOpenSiddurDailyPrayer={(d) => {
              setSharedCalendarDate(d);
              setActiveRealm('siddur');
            }}
            onBackHome={() => setActiveRealm('talmud')}
            onToggleTheme={cycleNextTheme}
            onOpenMenu={() => setIsLogoMenuOpen((v) => !v)}
          />
        ) : activeRealm === 'siddur' ? (
          <SiddurInteractiveView
            isDark={isDark}
            selectedTarget={selectedTarget}
            wordExplainStage={wordExplainStage === 'none' ? 'marked' : wordExplainStage}
            onSelectWordOrSentence={handleSelectWordOrSentence}
            onOpenWordNote={() => setWordExplainStage('note')}
            onOpenVoiceNav={() =>
              setVoiceAiModalState({ isOpen: true, initialTab: 'voice' })
            }
            onOpenAiNav={() =>
              setVoiceAiModalState({ isOpen: true, initialTab: 'ai' })
            }
            onAddDafNote={handleAddDafNote}
            onDeleteNote={handleDeleteNote}
            notes={notes}
            highlightedSentenceId={highlightedSentenceId}
            searchHighlightQuery={searchHighlightQuery}
            showAboveDaf={showAboveDaf}
            onToggleAboveDaf={() => setShowAboveDaf((v) => !v)}
            showBelowDaf={showBelowDaf}
            onToggleBelowDaf={() => setShowBelowDaf((v) => !v)}
            dafFontSizeScale={dafFontSizeScale}
            onChangeDafFontSizeScale={handleChangeDafFontSizeScale}
            onNavigateToTractateDaf={(trId, dId, secId, hlQuery) =>
              handleNavigateFromVoiceOrAi(trId, dId, secId, hlQuery)
            }
            onOpenFloatingSourceDaf={(req) => setFloatingSourceDafRequest(req)}
            onRecordCitationReturnPoint={handleRecordCitationReturnPoint}
            pendingReturnRestore={pendingReturnRestore}
            onOpenDailyBlessingsGuide={() => setActiveRealm('blessings')}
            externalCalendarDate={sharedCalendarDate}
            onChangeExternalCalendarDate={(d) => setSharedCalendarDate(d)}
            onNavigateToRealm={handleNavigateRealmOrTalmud}
          />
        ) : activeRealm === 'daily-halakhot' ? (
          <DailyTwoHalakhotView
            isDark={isDark}
            externalDate={sharedCalendarDate}
            onChangeExternalDate={(d) => setSharedCalendarDate(d)}
            onNavigateToRealm={(realmId, target) =>
              handleNavigateRealmOrTalmud(
                realmId,
                target?.bookId,
                target?.chapter,
                target?.tractateId,
                target?.dafId
              )
            }
            onNavigateToTalmudDaf={(trId, dId, secId) => {
              handleRecordCitationReturnPoint({
                fromWindowScrollY: typeof window !== 'undefined' ? window.scrollY : 0,
                sourceLabelKa: 'ყოველდღიური 2 ჰალახა (ב׳ הלכות ביום)',
                targetLabelKa: `${trId} ${dId}`,
              });
              handleNavigateFromVoiceOrAi(trId, dId, secId);
            }}
          />
        ) : activeRealm === 'blessings' ? (
          <DailyBlessingsView
            isDark={isDark}
            fontSize={Math.round((18 * dafFontSizeScale) / 100)}
            appLanguage={uiLang}
            selectedTarget={selectedTarget}
            onSelectWordOrSentence={handleSelectWordOrSentence}
            onOpenSiddurPdfView={() => setActiveRealm('siddur')}
            onNavigateToTalmudDaf={(trId, dId, secId) => {
              handleRecordCitationReturnPoint({
                fromWindowScrollY: typeof window !== 'undefined' ? window.scrollY : 0,
                sourceLabelKa: 'ყოველდღიური ბერახოთი / სიდური',
                targetLabelKa: `${trId} ${dId}`,
              });
              handleNavigateFromVoiceOrAi(trId, dId, secId);
            }}
          />
        ) : activeRealm === 'tur' ? (
          <TurDafInterface
            bookId={turBookId}
            siman={turSiman}
            direction={turPageDirection}
            isDark={isDark}
            dafFontSizeScale={dafFontSizeScale}
            selectedTarget={selectedTarget}
            onSelectWordOrSentence={handleSelectWordOrSentence}
            searchHighlightQuery={searchHighlightQuery}
            onPrevSiman={() => handlePrevTurSiman(false)}
            onNextSiman={() => handleNextTurSiman(false)}
            externalFullViewport={isDafMobileFullscreen}
            onExternalToggleFullViewport={handleToggleDafFullscreen}
            onOpenFloatingSourceDaf={(req) => setFloatingSourceDafRequest(req)}
            onRecordCitationReturnPoint={handleRecordCitationReturnPoint}
            pendingReturnRestore={pendingReturnRestore}
          />
        ) : activeRealm !== 'talmud' ? (
          <ClassicSacredDafView
            realmId={activeRealm}
            onChangeRealm={(r) => setActiveRealm(r)}
            initialBookId={realmTarget.bookId}
            initialChapter={realmTarget.chapter}
            isDark={isDark}
            dafFontSizeScale={dafFontSizeScale}
            onChangeDafFontSizeScale={handleChangeDafFontSizeScale}
            selectedTarget={selectedTarget}
            onSelectWordOrSentence={handleSelectWordOrSentence}
            onOpenWordNote={(word, sentence, rect) => {
              handleSelectWordOrSentence(word, sentence, rect, 'word-ka');
              setWordExplainStage('note');
            }}
            searchHighlightQuery={searchHighlightQuery}
            showAboveDaf={showAboveDaf}
            onToggleAboveDaf={() => setShowAboveDaf((v) => !v)}
            showBelowDaf={showBelowDaf}
            onToggleBelowDaf={() => setShowBelowDaf((v) => !v)}
            onNavigateToTalmudDaf={(trId, dId, secId) =>
              handleNavigateFromVoiceOrAi(trId, dId, secId)
            }
            onOpenFloatingSourceDaf={(req) => setFloatingSourceDafRequest(req)}
            onRecordCitationReturnPoint={handleRecordCitationReturnPoint}
            pendingReturnRestore={pendingReturnRestore}
            onOpenVoiceNav={() =>
              setVoiceAiModalState({ isOpen: true, initialTab: 'voice' })
            }
            onOpenAiNav={() =>
              setVoiceAiModalState({ isOpen: true, initialTab: 'ai' })
            }
          />
        ) : (
          <ClassicTalmudDaf
            dafData={dafData}
            tractateNameHe={currentTractate.nameHe}
            tractateNameKa={currentTractate.nameKa}
            selectedTarget={selectedTarget}
            wordExplainStage={
              wordExplainStage === 'none' ? 'marked' : wordExplainStage
            }
            onSelectWordOrSentence={handleSelectWordOrSentence}
            onOpenWordNote={() => setWordExplainStage('note')}
            onPrevAmud={() => handlePrevAmud(false)}
            onNextAmud={() => handleNextAmud(false)}
            onOpenVoiceNav={() =>
              setVoiceAiModalState({ isOpen: true, initialTab: 'voice' })
            }
            onOpenAiNav={() =>
              setVoiceAiModalState({ isOpen: true, initialTab: 'ai' })
            }
            onAddDafNote={handleAddDafNote}
            onUpdateNote={handleUpdateNote}
            onDeleteNote={handleDeleteNote}
            onAddNoteReply={handleAddNoteReply}
            onUpdateNoteReply={handleUpdateNoteReply}
            onDeleteNoteReply={handleDeleteNoteReply}
            currentUserName={currentUser?.fullName}
            isDark={isDark}
            theme={theme}
            notes={notes}
            highlightedSentenceId={highlightedSentenceId}
            searchHighlightQuery={searchHighlightQuery}
            showAboveDaf={showAboveDaf}
            onToggleAboveDaf={() => setShowAboveDaf((v) => !v)}
            showBelowDaf={showBelowDaf}
            onToggleBelowDaf={() => setShowBelowDaf((v) => !v)}
            pageTurnDirection={pageTurnDirection}
            restoreScrollTrigger={restoreScrollTrigger}
            dafFontSizeScale={dafFontSizeScale}
            onChangeDafFontSizeScale={handleChangeDafFontSizeScale}
            onNavigateToTractateDaf={(trId, dId, secId, hlQuery) =>
              handleNavigateFromVoiceOrAi(trId, dId, secId, hlQuery)
            }
            onOpenFloatingSourceDaf={(req) => setFloatingSourceDafRequest(req)}
            onRecordCitationReturnPoint={handleRecordCitationReturnPoint}
            pendingReturnRestore={pendingReturnRestore}
            externalFullViewport={isDafMobileFullscreen}
            onExternalToggleFullViewport={handleToggleDafFullscreen}
            enablePdfProgressHighlight={Boolean(settings.enablePdfProgressHighlight)}
            enableGemaraBoldToggle={Boolean(settings.enableGemaraBoldToggle)}
            enableRashiFocusMode={Boolean(settings.enableRashiFocusMode)}
            enableCommentaryJumpSpotlight={Boolean(settings.enableCommentaryJumpSpotlight)}
            enableDhInteractionDimming={Boolean(settings.enableDhInteractionDimming)}
            enableInPlaceCommentaryPopup={Boolean(settings.enableInPlaceCommentaryPopup)}
            onLoadAdjacentDafContext={handleLoadAdjacentDafContext}
            onNavigateToAudioSyncDaf={handleAudioSyncNavigateToDaf}
            belowDafStudyCenter={
              showBelowDaf ? (
                <SmartStudyPanels
                  dafData={dafData}
                  tractateNameHe={currentTractate.nameHe}
                  tractateNameKa={currentTractate.nameKa}
                  isDark={isDark}
                  uiLang={uiLang}
                  notes={notes}
                  onAddDafNote={handleAddDafNote}
                  onUpdateNote={handleUpdateNote}
                  onDeleteNote={handleDeleteNote}
                  onHighlightSentence={(id) => {
                    setHighlightedSentenceId(null);
                    setTimeout(() => {
                      setHighlightedSentenceId(id);
                      const anchorEl = document.getElementById('talmud-daf-folio-anchor');
                      if (anchorEl) {
                        anchorEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }
                    }, 25);
                  }}
                  completedDapim={completedDapim}
                  onToggleDafComplete={handleToggleDafComplete}
                  onNavigateToDaf={(trId, dId) => {
                    handleRecordCitationReturnPoint({
                      fromSectionId: 'daf-section-study-center',
                      fromElementId: 'daf-section-study-center',
                      fromWindowScrollY: typeof window !== 'undefined' ? window.scrollY : 0,
                      sourceLabelKa: `${currentTractate.nameKa} ${selectedDafId} • სასწავლო ცენტრი`,
                      targetLabelKa: `${trId} ${dId}`,
                    });
                    handleNavigateFromVoiceOrAi(trId, dId);
                  }}
                  onNavigateFromShas={handleNavigateFromShasSearch}
                  isCollapsed={!showBelowDaf || isStudyCenterCollapsed}
                  onToggleCollapse={() => {
                    if (!showBelowDaf) {
                      setShowBelowDaf(true);
                      setIsStudyCenterCollapsed(false);
                    } else {
                      setIsStudyCenterCollapsed((v) => !v);
                    }
                  }}
                />
              ) : null
            }
          />
        )}
      </main>
      )}

      {/* TOP-LEFT LOGO MASTER INTERFACES MENU */}
      <TopLeftLogoInterfacesMenu
        isOpen={isLogoMenuOpen}
        onClose={() => setIsLogoMenuOpen(false)}
        activeRealm={activeRealm}
        onSelectRealm={(r) => setActiveRealm(r)}
        onOpenGlobe={() => setIsGlobeOpen(true)}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        onOpenDedicationModal={() => setIsDedicationModalOpen(true)}
        onOpenSettings={() => setIsSettingsModalOpen(true)}
        isDark={isDark}
      />

      {/* GALACTIC 3D GLOBE OPENING SCREEN & AI KACUNA GREETER */}
      <GalacticGlobeAndAiGreeter
        isGlobeOpen={isGlobeOpen}
        onCloseGlobe={() => setIsGlobeOpen(false)}
        onOpenGlobe={() => setIsGlobeOpen(true)}
        onSelectRealm={handleNavigateRealmOrTalmud}
        activeRealm={activeRealm}
        bottomSheetExpanded={isGlobalBottomSheetOpen}
        isDark={isDark}
        hasOverlayModalOpen={
          isSettingsModalOpen ||
          isExportModalOpen ||
          isOfflineLibraryModalOpen ||
          isAuthModalOpen ||
          isDedicationModalOpen ||
          isCascadingSelectorOpen ||
          voiceAiModalState.isOpen
        }
        onOpenSettings={() => setIsSettingsModalOpen(true)}
        onOpenOfflineLibrary={() => setIsOfflineLibraryModalOpen(true)}
        onOpenCascadingSelector={() => {
          setIsGlobeOpen(false);
          setIsCascadingSelectorOpen(true);
        }}
        onOpenSearchSheet={() => {
          setIsGlobeOpen(false);
          setIsGlobalBottomSheetOpen(true);
        }}
        onOpenVoiceAi={(initialTab) =>
          setVoiceAiModalState({ isOpen: true, initialTab })
        }
        onOpenExportModal={() => setIsExportModalOpen(true)}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        onOpenDedicationModal={() => setIsDedicationModalOpen(true)}
        theme={theme}
        onToggleTheme={cycleNextTheme}
        uiLang={uiLang}
        onChangeUiLang={setUiLang}
        onlineCount={onlineCount}
        enableAutoSpeak={settings.enableKacunaAutoSpeak ?? false}
        onToggleAutoSpeak={handleToggleKacunaAutoSpeak}
      />

      {/* AUTH / ONLINE USERS, STUDY DEDICATION, AND FINANCE/ALIYOT MODALS */}
      <CommunityModalsManager
        authModalOpen={isAuthModalOpen}
        onCloseAuthModal={() => setIsAuthModalOpen(false)}
        dedicationModalOpen={isDedicationModalOpen}
        onCloseDedicationModal={() => setIsDedicationModalOpen(false)}
        currentUser={currentUser}
        onUpdateUser={setCurrentUser}
        activeDedication={activeDedication}
        onSelectDedication={setActiveDedication}
        onlineCount={onlineCount}
        activeScholars={activeScholars}
        isDark={isDark}
        uiLang={uiLang}
      />

      {/* FLOATING SOURCE DAF NOTE WINDOW (Requirement 2: Opens cited Daf right inside the current interface without switching screens!) */}
      <FloatingSourceDafNoteWindow
        request={floatingSourceDafRequest}
        onClose={() => setFloatingSourceDafRequest(null)}
        onOpenInMainTalmud={(trId, dId) => {
          setFloatingSourceDafRequest(null);
          handleNavigateFromVoiceOrAi(trId, dId);
        }}
        isDark={isDark}
        onSelectWordOrSentence={handleSelectWordOrSentence}
      />

      {/* UNIFIED STRETCHING BOTTOM NAVIGATION PANEL — SPRING PHYSICS & SLEEK MODERN FILTERING */}
      {!isGlobeOpen && activeRealm !== 'torah' && activeRealm !== 'sefaria-ka' && (
        <>
          <AnimatePresence>
            {isGlobalBottomSheetOpen && (
              <motion.div
                key="global-bottom-sheet-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
                onClick={() => setIsGlobalBottomSheetOpen(false)}
                className="fixed inset-0 z-[205] bg-slate-950/45 backdrop-blur-xs"
              />
            )}
          </AnimatePresence>

          <motion.nav
            data-modern-dock="true"
            data-collapsed={isDockCollapsed && !isGlobalBottomSheetOpen ? 'true' : 'false'}
            aria-label="ქვედა ნავიგაციის პანელი"
            initial={false}
            animate={{ opacity: 1 }}
            className="fixed bottom-0 left-0 right-0 z-[290] pointer-events-none flex flex-col items-center px-1.5 sm:px-3 pb-[max(0.35rem,env(safe-area-inset-bottom))] w-full transition-opacity"
          >
            {/* EXPANDABLE DRAWER (Opens cleanly above the floating panel on swipe-up or secondary menu trigger) */}
            <AnimatePresence initial={false}>
              {isGlobalBottomSheetOpen && (
                <motion.div
                  key="global-panel-expanded-body"
                  variants={cascadingMenuContainerVariants}
                  initial="hidden"
                  animate="visible"
                  exit="hidden"
                  className={`pointer-events-auto w-full max-w-[760px] mb-2 max-h-[calc(100dvh-132px)] overflow-y-auto overscroll-contain no-scrollbar rounded-2xl border shadow-2xl transition-colors ${
                    theme === 'celestial-slate'
                      ? 'bg-[#EBF3FB]/98 text-[#1E293B] border-[#94B8DC]'
                      : isDark
                        ? 'bg-[#071636]/98 text-[#FAF5EB] border-cyan-400/35'
                        : 'bg-[#FAF5EC]/98 text-[#2C180B] border-[#D8C7B0]'
                  }`}
                >
                  <div className="px-3 sm:px-4 py-2.5 flex flex-col gap-2.5">
                    {/* PRESERVED SECONDARY DAF CONTROLS STRIP */}
                    <div
                      onWheel={(e) => {
                        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                          e.currentTarget.scrollLeft += e.deltaY;
                        }
                      }}
                      className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 border-b border-stone-400/25 dark:border-cyan-400/20 touch-pan-x scroll-smooth"
                    >
                      {/* Toggle Daf / Siman Completed */}
                      {(() => {
                        const completionKey =
                          activeRealm === 'tur'
                            ? `${currentTurBook.id}:${turSiman}`
                            : `${currentTractate.id}:${selectedDafId}`;
                        const isDone = completedDapim.includes(completionKey);
                        return (
                          <button
                            type="button"
                            data-raw-btn="true"
                            data-flat-btn="true"
                            onClick={() => handleToggleDafComplete(completionKey)}
                            className={`w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer transition-all shrink-0 shadow-xs active:scale-95 ${
                              isDone
                                ? 'bg-emerald-500/25 border-emerald-500 text-emerald-800 dark:text-emerald-300 font-bold'
                                : 'bg-white/90 dark:bg-stone-800/85 hover:bg-emerald-500/15 border-stone-300/70 dark:border-white/10 text-stone-800 dark:text-stone-200'
                            }`}
                            title={
                              isDone
                                ? activeRealm === 'tur'
                                  ? 'სიმანი შესწავლილია ✓'
                                  : 'დაფი შესწავლილია ✓'
                                : activeRealm === 'tur'
                                  ? 'მონიშნე სიმანი შესწავლილად (Completed)'
                                  : 'მონიშნე დაფი შესწავლილად (Completed)'
                            }
                            aria-label="მონიშნე შესწავლილად"
                          >
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                          </button>
                        );
                      })()}

                      {/* Bookmark / Jump to Stopped Line */}
                      <button
                        type="button"
                        data-raw-btn="true"
                        data-flat-btn="true"
                        onClick={() => {
                          window.dispatchEvent(
                            new CustomEvent('global-talmud-bookmark-step', {
                              detail: { dir: 'jump' },
                            })
                          );
                        }}
                        className="w-9 h-9 rounded-xl bg-white/90 dark:bg-stone-800/85 hover:bg-amber-500/15 text-stone-800 dark:text-stone-200 border border-stone-300/70 dark:border-white/10 flex items-center justify-center cursor-pointer transition-all shrink-0 shadow-xs active:scale-95"
                        title="სანიშნე — ბოლოს შეჩერებულ სტრიქონზე გადასვლა (Bookmark Jump)"
                        aria-label="სანიშნე"
                      >
                        <Bookmark className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
                      </button>

                      {/* Stopped Line Stepper */}
                      <div className="flex items-center gap-0.5 rounded-xl border border-stone-300/70 dark:border-white/10 bg-white/90 dark:bg-stone-800/85 p-0.5 shrink-0 shadow-xs">
                        <button
                          type="button"
                          data-raw-btn="true"
                          data-flat-btn="true"
                          onClick={() => {
                            window.dispatchEvent(
                              new CustomEvent('global-talmud-bookmark-step', {
                                detail: { dir: 'prev' },
                              })
                            );
                          }}
                          className="w-7 h-8 rounded-lg hover:bg-amber-500/15 text-stone-800 dark:text-stone-200 flex items-center justify-center cursor-pointer transition-colors active:scale-95"
                          title="წინა სტრიქონზე გადასვლა"
                          aria-label="წინა სტრიქონი"
                        >
                          <ChevronUp className="w-3.5 h-3.5 stroke-[2.5]" />
                        </button>
                        <div className="w-[1px] h-4 bg-stone-300 dark:bg-white/15" />
                        <button
                          type="button"
                          data-raw-btn="true"
                          data-flat-btn="true"
                          onClick={() => {
                            window.dispatchEvent(
                              new CustomEvent('global-talmud-bookmark-step', {
                                detail: { dir: 'next' },
                              })
                            );
                          }}
                          className="w-7 h-8 rounded-lg hover:bg-amber-500/15 text-stone-800 dark:text-stone-200 flex items-center justify-center cursor-pointer transition-colors active:scale-95"
                          title="შემდეგ სტრიქონზე გადასვლა"
                          aria-label="შემდეგი სტრიქონი"
                        >
                          <ChevronDown className="w-3.5 h-3.5 stroke-[2.5]" />
                        </button>
                      </div>

                      {/* Line Translation Mode Toggle */}
                      <button
                        type="button"
                        data-raw-btn="true"
                        data-flat-btn="true"
                        onClick={() => {
                          window.dispatchEvent(new CustomEvent('talmud-toggle-line-translate'));
                        }}
                        className="w-9 h-9 rounded-xl bg-white/90 dark:bg-stone-800/85 hover:bg-amber-500/15 text-stone-800 dark:text-stone-200 border border-stone-300/70 dark:border-white/10 flex items-center justify-center cursor-pointer transition-all shrink-0 shadow-xs active:scale-95"
                        title="სტრიქონის ავტო-თარგმანი / ახსნა (ქართულად)"
                        aria-label="ხაზის თარგმანი"
                      >
                        <Languages className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                      </button>

                      {/* Interactive Zoom Controls */}
                      <div className="flex items-center gap-0.5 rounded-xl border border-stone-300/80 dark:border-amber-400/25 bg-white/95 dark:bg-stone-900/90 p-0.5 shrink-0 shadow-sm">
                        <button
                          type="button"
                          data-raw-btn="true"
                          data-flat-btn="true"
                          onClick={handleStepZoomOut}
                          className="w-7 h-8 rounded-lg hover:bg-amber-500/15 dark:hover:bg-white/10 text-stone-700 dark:text-amber-200 flex items-center justify-center cursor-pointer transition-colors active:scale-95"
                          title="ზუმის დაპატარავება (-15%)"
                          aria-label="დაპატარავება"
                        >
                          <ZoomOut className="w-3.5 h-3.5 stroke-[2.2]" />
                        </button>
                        <button
                          type="button"
                          data-raw-btn="true"
                          data-flat-btn="true"
                          onClick={handleResetZoomScale}
                          className="px-2 h-8 rounded-lg hover:bg-amber-500/20 text-stone-900 dark:text-amber-300 flex items-center gap-1 justify-center cursor-pointer text-[11px] font-black font-mono tracking-tight transition-colors group active:scale-95"
                          title="საწყის ზომაზე დაბრუნება (100%)"
                          aria-label="100% ზომა"
                        >
                          <span>{Math.round(liveTalmudZoomScale * 100)}%</span>
                          {Math.round(liveTalmudZoomScale * 100) !== 100 && (
                            <RotateCcw className="w-2.5 h-2.5 opacity-70 group-hover:rotate-180 transition-transform duration-300 text-amber-600 dark:text-amber-400" />
                          )}
                        </button>
                        <button
                          type="button"
                          data-raw-btn="true"
                          data-flat-btn="true"
                          onClick={handleStepZoomIn}
                          className="w-7 h-8 rounded-lg hover:bg-amber-500/15 dark:hover:bg-white/10 text-stone-700 dark:text-amber-200 flex items-center justify-center cursor-pointer transition-colors active:scale-95"
                          title="ზუმის გადიდება (+15%)"
                          aria-label="გადიდება"
                        >
                          <ZoomIn className="w-3.5 h-3.5 stroke-[2.2]" />
                        </button>
                      </div>

                      {/* Expand Daf to Full Screen */}
                      <button
                        type="button"
                        data-raw-btn="true"
                        data-flat-btn="true"
                        onClick={handleToggleDafFullscreen}
                        className={`w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer transition-all shrink-0 shadow-xs active:scale-95 ${
                          isDafMobileFullscreen
                            ? 'bg-amber-500 text-stone-950 font-black border-amber-400 shadow-sm ring-2 ring-amber-400/40'
                            : 'bg-white/90 dark:bg-stone-800/85 hover:bg-amber-500/15 text-stone-800 dark:text-stone-200 border-stone-300/70 dark:border-white/10'
                        }`}
                        title={
                          isDafMobileFullscreen
                            ? 'მთლიანი ეკრანიდან გამოსვლა'
                            : 'დაფის გაშლა მთლიან ეკრანზე (Fullscreen)'
                        }
                        aria-label="მთლიან ეკრანზე გაშლა"
                      >
                        {isDafMobileFullscreen ? (
                          <Minimize2 className="w-4 h-4 stroke-[2.25] shrink-0" />
                        ) : (
                          <Maximize2 className="w-4 h-4 stroke-[2.25] shrink-0" />
                        )}
                      </button>

                      {/* Active-Field Collapse / Expand */}
                      {globalFocusedPane && (
                        <>
                          <button
                            type="button"
                            data-raw-btn="true"
                            data-flat-btn="true"
                            onClick={() =>
                              window.dispatchEvent(
                                new CustomEvent('global-daf-pane-action', {
                                  detail: { paneId: globalFocusedPane.paneId, action: 'minimize' },
                                })
                              )
                            }
                            className={`w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer transition-all border shrink-0 relative active:scale-95 ${
                              globalFocusedPane.isMinimized
                                ? 'bg-amber-500 text-stone-950 border-amber-400 font-bold'
                                : 'bg-white/90 dark:bg-stone-800/85 hover:bg-amber-500/15 text-stone-800 dark:text-stone-200 border-stone-300/70 dark:border-white/10'
                            }`}
                            title={
                              globalFocusedPane.isMinimized
                                ? `${globalFocusedPane.titleKa} — ჩაკეცილი ველის აღდგენა`
                                : `${globalFocusedPane.titleKa} — ამ ველის ჩაკეცვა (Minimize)`
                            }
                            aria-label="ველის ჩაკეცვა"
                          >
                            <Minus className="w-4 h-4 stroke-[2.5]" />
                            <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-amber-500" />
                          </button>
                          <button
                            type="button"
                            data-raw-btn="true"
                            data-flat-btn="true"
                            onClick={() =>
                              window.dispatchEvent(
                                new CustomEvent('global-daf-pane-action', {
                                  detail: { paneId: globalFocusedPane.paneId, action: 'maximize' },
                                })
                              )
                            }
                            className="w-9 h-9 rounded-xl bg-white/90 dark:bg-stone-800/85 hover:bg-amber-500/15 text-stone-800 dark:text-stone-200 border border-stone-300/70 dark:border-white/10 flex items-center justify-center cursor-pointer transition-all shrink-0 relative shadow-xs active:scale-95"
                            title={`${globalFocusedPane.titleKa} — ამ ველის გაშლა (Expand)`}
                            aria-label="ველის გაშლა"
                          >
                            <Square className="w-3.5 h-3.5 stroke-[2.2]" />
                            <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-amber-500" />
                          </button>
                        </>
                      )}

                      {/* Fast Voice Search */}
                      <button
                        type="button"
                        data-raw-btn="true"
                        data-flat-btn="true"
                        onClick={handleToggleRealtimeVoiceSearch}
                        className={`w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer transition-all shrink-0 shadow-xs active:scale-95 relative ${
                          isRealtimeVoiceActive
                            ? 'bg-rose-600 text-white border-rose-500 shadow-md ring-2 ring-rose-400/60 animate-pulse'
                            : 'bg-white/90 dark:bg-stone-800/85 hover:bg-amber-500/15 border-stone-300/70 dark:border-white/10 text-stone-800 dark:text-stone-200'
                        }`}
                        title={
                          isRealtimeVoiceActive
                            ? 'ქართული ხმოვანი ჩაწერის შეჩერება (Ctrl+Shift+S)'
                            : 'ქართული ხმოვანი ძიება დაფზე (Ctrl+Shift+S)'
                        }
                        aria-label="ქართული ხმოვანი ძიება"
                      >
                        <Mic
                          className={`w-4 h-4 shrink-0 transition-colors ${
                            isRealtimeVoiceActive ? 'text-white' : 'text-amber-600 dark:text-amber-400'
                          }`}
                        />
                      </button>

                      {/* AI Analysis */}
                      <button
                        type="button"
                        data-raw-btn="true"
                        data-flat-btn="true"
                        onClick={() => setVoiceAiModalState({ isOpen: true, initialTab: 'ai' })}
                        className="w-9 h-9 rounded-xl bg-white/90 dark:bg-stone-800/85 hover:bg-amber-500/15 border border-stone-300/70 dark:border-white/10 text-stone-800 dark:text-stone-200 flex items-center justify-center cursor-pointer transition-all shrink-0 shadow-xs active:scale-95"
                        title="AI ანალიზი და ჭკვიანი ძიება"
                        aria-label="AI ანალიზი"
                      >
                        <Sparkles className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
                      </button>

                      {/* Shas Search */}
                      <button
                        type="button"
                        data-raw-btn="true"
                        data-flat-btn="true"
                        onClick={() => window.dispatchEvent(new CustomEvent('talmud-open-shas-search'))}
                        className="w-9 h-9 rounded-xl bg-white/90 dark:bg-stone-800/85 hover:bg-amber-500/15 border border-stone-300/70 dark:border-white/10 text-stone-800 dark:text-stone-200 flex items-center justify-center cursor-pointer transition-all shrink-0 shadow-xs active:scale-95"
                        title="მთელ შასში ძიება — მიშნა, გემარა, რაში, თოსაფოთი (Ctrl+Shift+F)"
                        aria-label="მთელ შასში ძიება"
                      >
                        <Search className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
                      </button>

                      {activeRealm === 'talmud' && (
                        <>
                          <button
                            type="button"
                            data-raw-btn="true"
                            data-flat-btn="true"
                            aria-pressed={isAudioSyncOpen}
                            onClick={() => window.dispatchEvent(new CustomEvent('talmud-toggle-audio-sync'))}
                            className={`h-9 px-2.5 rounded-xl border flex items-center justify-center gap-1.5 cursor-pointer transition-all shrink-0 shadow-xs active:scale-95 ${
                              isAudioSyncOpen
                                ? 'bg-amber-500 text-stone-950 font-black border-amber-400 shadow-sm ring-2 ring-amber-400/40'
                                : 'bg-white/90 dark:bg-stone-800/85 hover:bg-amber-500/15 text-stone-800 dark:text-stone-200 border-stone-300/70 dark:border-white/10'
                            }`}
                            title="აუდიო სინქი — აუდიო გაკვეთილის სინქრონიზაცია დაფის ტექსტთან"
                            aria-label="აუდიო სინქი"
                          >
                            <Headphones className="w-4 h-4 shrink-0" />
                            <span className="text-[11px] font-black whitespace-nowrap">აუდიო სინქი</span>
                          </button>

                          <button
                            type="button"
                            data-raw-btn="true"
                            data-flat-btn="true"
                            aria-pressed={isGazeHudOpen}
                            onClick={() => window.dispatchEvent(new CustomEvent('talmud-toggle-gaze-hud'))}
                            className={`h-9 px-2.5 rounded-xl border flex items-center justify-center gap-1.5 cursor-pointer transition-all shrink-0 shadow-xs active:scale-95 ${
                              isGazeHudOpen
                                ? 'bg-amber-500 text-stone-950 font-black border-amber-400 shadow-sm ring-2 ring-amber-400/40'
                                : 'bg-white/90 dark:bg-stone-800/85 hover:bg-amber-500/15 text-stone-800 dark:text-stone-200 border-stone-300/70 dark:border-white/10'
                            }`}
                            title="თვალით ნავიგაცია — თვალის მოძრაობით ინტერაქცია"
                            aria-label="თვალით ნავიგაცია"
                          >
                            <Eye className="w-4 h-4 shrink-0" />
                            <span className="text-[11px] font-black whitespace-nowrap">თვალით ნავიგაცია</span>
                          </button>

                          <button
                            type="button"
                            data-raw-btn="true"
                            data-flat-btn="true"
                            role="switch"
                            aria-checked={Boolean(settings.enableDhInteractionDimming)}
                            onClick={() => handleToggleSettingFlag('enableDhInteractionDimming')}
                            className={`h-9 px-2.5 rounded-xl border flex items-center justify-center gap-1.5 cursor-pointer transition-all shrink-0 shadow-xs active:scale-95 ${
                              settings.enableDhInteractionDimming
                                ? 'bg-amber-500 text-stone-950 font-black border-amber-400 shadow-sm ring-2 ring-amber-400/40'
                                : 'bg-white/90 dark:bg-stone-800/85 hover:bg-amber-500/15 text-stone-800 dark:text-stone-200 border-stone-300/70 dark:border-white/10'
                            }`}
                            title="რაშისა და თოსაფოთის დიბურ ჰამათხილის ინტერაქცია"
                            aria-label="დიბურ ჰამათხილის ინტერაქცია"
                          >
                            <Eye className="w-4 h-4 shrink-0" />
                            <span className="text-[11px] font-black whitespace-nowrap">დიბურ ჰამათხილი</span>
                          </button>

                          <button
                            type="button"
                            data-raw-btn="true"
                            data-flat-btn="true"
                            role="switch"
                            aria-checked={Boolean(settings.enableInPlaceCommentaryPopup)}
                            onClick={() => handleToggleSettingFlag('enableInPlaceCommentaryPopup')}
                            className={`h-9 px-2.5 rounded-xl border flex items-center justify-center gap-1.5 cursor-pointer transition-all shrink-0 shadow-xs active:scale-95 ${
                              settings.enableInPlaceCommentaryPopup
                                ? 'bg-sky-600 text-white font-black border-sky-400 shadow-sm ring-2 ring-sky-400/40'
                                : 'bg-white/90 dark:bg-stone-800/85 hover:bg-sky-500/15 text-stone-800 dark:text-stone-200 border-stone-300/70 dark:border-white/10'
                            }`}
                            title="კომენტარის ადგილზე ფანჯარა (გადასვლის გარეშე რაში/თოსაფოთი/ნიშნულები)"
                            aria-label="ადგილზე ფანჯარა"
                          >
                            <BookOpen className="w-4 h-4 shrink-0" />
                            <span className="text-[11px] font-black whitespace-nowrap">ადგილზე ფანჯარა</span>
                          </button>
                        </>
                      )}
                    </div>

                    <div className="flex flex-col gap-3">
                      {/* ROW 1: INSTANT TEXT SEARCH WITH CONTINUOUS RUNNING TICKER (STICKY AT TOP SO KEYBOARD NEVER HIDES IT) */}
                      <motion.div
                        variants={cascadingMenuItemVariants}
                        className={`sticky top-0 z-30 pb-1 pt-0.5 flex flex-col gap-2 transition-colors ${
                          theme === 'celestial-slate'
                            ? 'bg-[#EBF3FB]'
                            : isDark
                              ? 'bg-[#071636]'
                              : 'bg-[#FAF5EC]'
                        }`}
                      >
                        <div
                          onClick={() => {
                            bottomSearchInputRef.current?.focus();
                            setIsBottomSearchFocused(true);
                          }}
                          className={`relative flex items-center gap-2 border rounded-xl px-3 py-2 transition-all cursor-text overflow-hidden ${
                            theme === 'celestial-slate'
                              ? 'bg-white/95 border-[#94B8DC] text-[#1E293B] focus-within:border-sky-500 focus-within:ring-2 focus-within:ring-sky-400/20'
                              : isDark
                                ? 'bg-[#261A11] border-[#4A3322] text-[#FAF5EB] focus-within:border-amber-500/80 focus-within:ring-2 focus-within:ring-amber-400/20'
                                : 'bg-white border-[#D6C4AD] text-[#2C180B] focus-within:border-[#8B5A2B] focus-within:ring-2 focus-within:ring-[#8B5A2B]/15 shadow-xs'
                          }`}
                        >
                          <Search
                            className={`w-4 h-4 shrink-0 z-20 ${
                              theme === 'celestial-slate' ? 'text-sky-600' : 'text-amber-500/90'
                            }`}
                          />
                          
                          {/* Continuous Running Marquee Ticker (მორბენალი სტრიქონი) when search field is empty & idle */}
                          {!globalBottomSearchQuery && !isBottomSearchFocused && (
                            <div className="absolute inset-y-0 left-9 right-32 pointer-events-none flex items-center overflow-hidden">
                              <div
                                className={`search-marquee-track text-xs font-medium select-none ${
                                  theme === 'celestial-slate'
                                    ? 'text-slate-500'
                                    : 'text-amber-200/70'
                                }`}
                              >
                                <span className="mr-8">ძიება ტექსტში, ტრაქტატში ან დაფზე (ქართულად / ებრაულად)...</span>
                                <span className="mr-8 font-serif" dir="rtl">חיפוש בטקסט, במסכת או בדף (עברית / גיאורגית)...</span>
                                <span className="mr-8">ძიება ტექსტში, ტრაქტატში ან დაფზე (ქართულად / ებრაულად)...</span>
                                <span className="mr-8 font-serif" dir="rtl">חיפוש בטקסט, במסכת או בדף (עברית / גיאורגית)...</span>
                              </div>
                            </div>
                          )}

                          <input
                            ref={bottomSearchInputRef}
                            type="text"
                            value={globalBottomSearchQuery}
                            onFocus={() => {
                              setIsBottomSearchFocused(true);
                              setHideBarsOnScroll(false);
                              setTimeout(() => {
                                bottomSearchInputRef.current?.scrollIntoView({
                                  block: 'nearest',
                                  behavior: 'smooth',
                                });
                              }, 100);
                            }}
                            onBlur={() => setIsBottomSearchFocused(false)}
                            onChange={(e) => {
                              const val = e.target.value;
                              setGlobalBottomSearchQuery(val);
                              setSearchHighlightQuery(val.trim());
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleExecuteSearch();
                              }
                            }}
                            placeholder={isBottomSearchFocused ? "ჩაწერეთ საძიებო სიტყვა..." : ""}
                            className={`flex-1 min-w-0 bg-transparent text-xs font-medium outline-none z-10 ${
                              theme === 'celestial-slate'
                                ? 'text-[#0F172A] placeholder:text-slate-400'
                                : 'text-[#FAF5EB] placeholder:text-stone-400'
                            }`}
                          />
                          {globalBottomSearchQuery && (
                            <div className="flex items-center gap-0.5 z-20 shrink-0 bg-stone-200/90 dark:bg-stone-800/90 rounded-lg p-0.5 border border-stone-300 dark:border-stone-700">
                              <button
                                type="button"
                                data-raw-btn="true"
                                data-flat-btn="true"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  window.dispatchEvent(
                                    new CustomEvent('global-talmud-bookmark-step', {
                                      detail: { dir: 'prev' },
                                    })
                                  );
                                }}
                                className="w-5 h-6 rounded flex items-center justify-center hover:bg-amber-500/25 text-stone-700 dark:text-stone-300 cursor-pointer text-[9px] font-black active:scale-95"
                                title="წინა დამთხვევაზე გადასვლა"
                              >
                                ▲
                              </button>
                              <button
                                type="button"
                                data-raw-btn="true"
                                data-flat-btn="true"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  window.dispatchEvent(
                                    new CustomEvent('global-talmud-bookmark-step', {
                                      detail: { dir: 'next' },
                                    })
                                  );
                                }}
                                className="w-5 h-6 rounded flex items-center justify-center hover:bg-amber-500/25 text-stone-700 dark:text-stone-300 cursor-pointer text-[9px] font-black active:scale-95"
                                title="შემდეგ დამთხვევაზე გადასვლა"
                              >
                                ▼
                              </button>
                            </div>
                          )}
                          {globalBottomSearchQuery && (
                            <button
                              type="button"
                              data-raw-btn="true"
                              data-flat-btn="true"
                              onClick={(e) => {
                                e.stopPropagation();
                                setGlobalBottomSearchQuery('');
                                setSearchHighlightQuery('');
                              }}
                              className={`p-1 rounded-full cursor-pointer z-20 ${
                                theme === 'celestial-slate'
                                  ? 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                                  : 'text-stone-400 hover:text-white hover:bg-white/10'
                              }`}
                              title="ძიების გასუფთავება"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <div className="z-20 shrink-0" onClick={(e) => e.stopPropagation()}>
                            <VoiceSearchMicButton
                              onTranscript={(spoken) => {
                                setGlobalBottomSearchQuery(spoken);
                                setSearchHighlightQuery(spoken.trim());
                              }}
                              size="sm"
                            />
                          </div>

                          {/* DEDICATED SEARCH EXECUTION BUTTON (ძიების გაშვება) */}
                          <button
                            type="button"
                            data-raw-btn="true"
                            data-flat-btn="true"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleExecuteSearch();
                            }}
                            className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer transition-all active:scale-95 shrink-0 z-20 ${
                              theme === 'celestial-slate'
                                ? 'bg-sky-600 hover:bg-sky-500 text-white shadow-sky-600/30'
                                : 'bg-amber-500 hover:bg-amber-400 text-stone-950'
                            }`}
                            title="ძიების გაშვება • Execute Search"
                            aria-label="ძიება"
                          >
                            <Search className="w-3.5 h-3.5 stroke-[2.5]" />
                            <span className="font-bold">ძიება</span>
                          </button>
                        </div>

                        {/* Top 5 Searched Tractates D3 Bubble Visualization (when query is empty) */}
                        {globalBottomSearchQuery.trim().length === 0 && (
                          <PopularTractatesD3Chart
                            stats={topTractates30Days}
                            theme={theme}
                            isDark={isDark}
                            onSelectTractate={(tractateId) => {
                              recordTractateSearch(tractateId);
                              setTopTractates30Days(getTopSearchedTractates30Days(5));
                              setActiveRealm('talmud');
                              setSelectedTractateId(tractateId);
                              setSelectedDafId('2a');
                              setGlobalBottomSearchQuery('');
                              setIsGlobalBottomSheetOpen(false);
                            }}
                          />
                        )}

                        {/* Instant Search Results Strip with Cascading Framer Motion Reveal */}
                        <AnimatePresence mode="wait">
                          {globalBottomSearchQuery.trim().length > 0 && (() => {
                            const qLower = globalBottomSearchQuery.trim().toLowerCase();
                            const qRaw = globalBottomSearchQuery.trim();
                            const matchedTractates = TRACTATES.filter(
                              (tr) =>
                                tr.nameKa.toLowerCase().includes(qLower) ||
                                tr.nameHe.includes(qRaw) ||
                                tr.nameEn.toLowerCase().includes(qLower)
                            ).slice(0, 5);
                            const matchedSentences = [
                              ...(dafData.mishnah || []),
                              ...(dafData.gemara || []),
                              ...(dafData.rashi || []),
                              ...(dafData.tosafot || []),
                            ]
                              .filter(
                                (s) =>
                                  (s.translationKa || '').toLowerCase().includes(qLower) ||
                                  (s.hebrewText || '').includes(qRaw)
                              )
                              .slice(0, 6);

                            return (
                              <motion.div
                                key={`bottom-search-results-${qRaw}`}
                                data-bottom-search-results="true"
                                variants={searchResultsCascadeVariants}
                                initial="hidden"
                                animate="visible"
                                exit="hidden"
                                className="bg-[#241912] border border-[#4A3322] rounded-xl p-2 max-h-40 overflow-y-auto flex flex-col gap-1"
                              >
                                {matchedTractates.map((tr) => (
                                  <motion.button
                                    key={`bottom-search-tr-${tr.id}`}
                                    variants={searchResultItemVariants}
                                    type="button"
                                    data-raw-btn="true"
                                    data-flat-btn="true"
                                    onClick={() => {
                                      recordTractateSearch(tr.id);
                                      setTopTractates30Days(getTopSearchedTractates30Days(5));
                                      setActiveRealm('talmud');
                                      setSelectedTractateId(tr.id);
                                      setSelectedDafId('2a');
                                      setGlobalBottomSearchQuery('');
                                      setIsGlobalBottomSheetOpen(false);
                                    }}
                                    className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-amber-500/20 flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer text-[#FAF5EB]"
                                  >
                                    <span className="font-bold text-[#FAF5EB] truncate">
                                      ტრაქტატი: {tr.nameKa}
                                    </span>
                                    <span dir="rtl" className="font-serif font-bold text-amber-400 shrink-0">
                                      {tr.nameHe}
                                    </span>
                                  </motion.button>
                                ))}
                                {matchedSentences.map((s) => (
                                  <motion.button
                                    key={`bottom-search-sent-${s.id}`}
                                    variants={searchResultItemVariants}
                                    type="button"
                                    data-raw-btn="true"
                                    data-flat-btn="true"
                                    onClick={() => {
                                      setHighlightedSentenceId(s.id);
                                      setIsGlobalBottomSheetOpen(false);
                                    }}
                                    className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-amber-500/20 flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer text-[#FAF5EB]"
                                  >
                                    <span className="font-semibold text-stone-200 truncate flex-1">
                                      {s.translationKa}
                                    </span>
                                    <span
                                      dir="rtl"
                                      className="font-serif text-[11px] font-bold text-amber-300 truncate max-w-[40%]"
                                    >
                                      {s.hebrewText}
                                    </span>
                                  </motion.button>
                                ))}
                                {matchedTractates.length === 0 && matchedSentences.length === 0 && (
                                  <motion.div
                                    variants={searchResultItemVariants}
                                    className="px-2.5 py-2 text-center text-[11px] text-amber-200/70"
                                  >
                                    დაფზე და ტრაქტატებში დამთხვევა ვერ მოიძებნა — დააჭირეთ „ძიებას“ AI პასუხისთვის
                                  </motion.div>
                                )}
                              </motion.div>
                            );
                          })()}
                        </AnimatePresence>
                      </motion.div>

                      {/* ROW 2: ALL SACRED REALMS ICON-ONLY BUTTONS (WRAPPED IN STAGGERED ITEM VARIANT) */}
                      <motion.div
                        variants={cascadingMenuItemVariants}
                        className="w-full"
                      >
                        <div
                          onWheel={(e) => {
                            if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                              e.currentTarget.scrollLeft += e.deltaY;
                            }
                          }}
                          className={`flex items-center gap-2 p-2 rounded-2xl border overflow-x-auto no-scrollbar touch-pan-x transition-colors ${
                            theme === 'celestial-slate'
                              ? 'bg-[#E2EDF8] border-[#BED4EB]'
                              : 'bg-[#251A13] border-[#3E2B1E]'
                          }`}
                        >
                          {[
                            { id: 'sefaria-ka' as SacredRealmId, icon: <Library className="w-4.5 h-4.5 stroke-[2.2]" />, he: 'ספריא • ספרייה', ka: 'სეფარია (ქართული)' },
                            { id: 'talmud' as SacredRealmId, icon: <Scroll className="w-4.5 h-4.5 stroke-[2.2]" />, he: 'תלמוד בבלי', ka: 'თალმუდი' },
                            { id: 'torah' as SacredRealmId, icon: <BookOpen className="w-4.5 h-4.5 stroke-[2.2]" />, he: 'חומש • תורה', ka: 'თორა (ხუმაში)' },
                            { id: 'neviim' as SacredRealmId, icon: <Compass className="w-4.5 h-4.5 stroke-[2.2]" />, he: 'נביאים', ka: 'ნევიიმ (წინასწარმეტყველნი)' },
                            { id: 'ketuvim' as SacredRealmId, icon: <BookMarked className="w-4.5 h-4.5 stroke-[2.2]" />, he: 'כתובים', ka: 'ქეთუვიმ (წმინდა წერილები)' },
                            { id: 'mishnayot' as SacredRealmId, icon: <Layers className="w-4.5 h-4.5 stroke-[2.2]" />, he: 'משניות', ka: 'მიშნაიოთ (შქვსი სედერი)' },
                            { id: 'siddur' as SacredRealmId, icon: <Flame className="w-4.5 h-4.5 stroke-[2.2]" />, he: 'סידור כוונת הלב', ka: 'სიდური (ლოცვები)' },
                            { id: 'rambam' as SacredRealmId, icon: <Crown className="w-4.5 h-4.5 stroke-[2.2]" />, he: 'משנה תורה לרמב"ם', ka: 'რამბამი' },
                            { id: 'tur' as SacredRealmId, icon: <Library className="w-4.5 h-4.5 stroke-[2.2]" />, he: 'ארבעה טורים', ka: 'არბაა ტურიმი' },
                            { id: 'shulchan-aruch' as SacredRealmId, icon: <BookKey className="w-4.5 h-4.5 stroke-[2.2]" />, he: 'שולחן ערוך', ka: 'შულხან არუხი' },
                            { id: 'mishnah-berurah' as SacredRealmId, icon: <SunMedium className="w-4.5 h-4.5 stroke-[2.2]" />, he: 'משנה ברורה', ka: 'მიშნა ბრურა' },
                            { id: 'yalkut-yosef' as SacredRealmId, icon: <Scale className="w-4.5 h-4.5 stroke-[2.2]" />, he: 'ילקוט יוסף', ka: 'იალკუტ იოსები' },
                            { id: 'daily-halakhot' as SacredRealmId, icon: <CalendarCheck className="w-4.5 h-4.5 stroke-[2.2]" />, he: 'שתי הלכות ביום', ka: 'ყოველდღიური ჰალახა' },
                            { id: 'sephardic-halakha' as SacredRealmId, icon: <Award className="w-4.5 h-4.5 stroke-[2.2]" />, he: 'הלכה ספרדית', ka: 'სეფარდული ჰალახა' },
                            { id: 'calendar' as SacredRealmId, icon: <Calendar className="w-4.5 h-4.5 stroke-[2.2]" />, he: 'לוח שנה עברי וזמנים', ka: 'ებრაული კალენდარი და ზმანიმები' },
                            { id: 'blessings' as SacredRealmId, icon: <HeartHandshake className="w-4.5 h-4.5 stroke-[2.2]" />, he: 'מאה ברכות', ka: 'ყოველდღიური კურთხევები' },
                          ].map((realmItem, rIdx) => {
                            const isActive = activeRealm === realmItem.id;
                            return (
                              <button
                                key={realmItem.id}
                                type="button"
                                data-raw-btn="true"
                                data-flat-btn="true"
                                onClick={() => {
                                  setActiveRealm(realmItem.id);
                                  setIsGlobalBottomSheetOpen(false);
                                }}
                                className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shrink-0 cursor-pointer transition-all active:scale-95 border select-none ${
                                  isActive
                                    ? 'bg-[#4F6832] text-white border-[#64843F] font-bold shadow-sm ring-1 ring-white/20'
                                    : theme === 'celestial-slate'
                                      ? 'bg-white hover:bg-slate-100 text-slate-700 border-[#BED4EB]'
                                      : 'bg-[#2E2017] hover:bg-[#3D2C20] text-stone-300 hover:text-white border-[#4A3425]'
                                }`}
                                title={`${realmItem.ka} • ${realmItem.he}`}
                                aria-label={realmItem.ka}
                              >
                                <AnimatedGlobeIconWrapper duration={5 + (rIdx % 4) * 0.4}>
                                  {realmItem.icon}
                                </AnimatedGlobeIconWrapper>
                              </button>
                            );
                          })}
                        </div>
                      </motion.div>

                      {/* ROW 3 & 4: CONTEXTUAL REALM NAVIGATION INSIDE THE SHARED CRYSTAL PANEL */}
                      {activeRealm === 'tur' ? (
                        <>
                          <motion.div
                            variants={cascadingMenuItemVariants}
                            className="grid grid-cols-2 sm:grid-cols-4 gap-2"
                          >
                            {TUR_BOOKS.map((vol) => {
                              const isActiveVol = vol.id === currentTurBook.id;
                              return (
                                <button
                                  key={vol.id}
                                  type="button"
                                  data-raw-btn="true"
                                  data-flat-btn="true"
                                  onClick={() => {
                                    setTurBookId(vol.id);
                                    setTurSiman(1);
                                  }}
                                  className={`px-3 py-2 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-0.5 active:scale-95 ${
                                    isActiveVol
                                      ? 'bg-amber-500 text-stone-950 border-amber-400 font-black shadow-sm'
                                      : theme === 'celestial-slate'
                                        ? 'bg-white hover:bg-slate-100 border-[#BED4EB] text-[#0F172A]'
                                        : isDark
                                          ? 'bg-[#281D15] hover:bg-[#33251B] border-[#4A3425] text-[#FAF5EB]'
                                          : 'bg-white hover:bg-[#F3E9D8] border-[#D6C4AD] text-[#2C180B]'
                                  }`}
                                >
                                  <span dir="rtl" className="font-serif text-sm font-black leading-tight">
                                    {vol.subGroupHe}
                                  </span>
                                  <span className="text-[11px] font-bold opacity-85 truncate">
                                    {vol.nameKa.split(' (')[0]}
                                  </span>
                                </button>
                              );
                            })}
                          </motion.div>

                          <motion.div
                            variants={cascadingMenuItemVariants}
                            className="grid grid-cols-1 sm:grid-cols-2 gap-2"
                          >
                            <SearchableSelect
                              label="ტურის ტომი (ארבעה טורים)"
                              options={turBookOptions}
                              value={currentTurBook.id}
                              onChange={(val) => {
                                setTurBookId(val);
                                setTurSiman(1);
                              }}
                              placeholder="აირჩიეთ ტური..."
                              variant="modern"
                              compact
                              theme={theme}
                              isDark={isDark}
                            />

                            <SearchableSelect
                              label="სიმანი (סימן)"
                              options={turSimanOptions}
                              value={String(turSiman)}
                              onChange={(val) => {
                                const parsed = parseInt(val, 10);
                                if (Number.isFinite(parsed) && parsed >= 1) {
                                  setTurPageDirection(parsed >= turSiman ? 1 : -1);
                                  setTurSiman(parsed);
                                  setIsGlobalBottomSheetOpen(false);
                                }
                              }}
                              placeholder="ძიება სიმანით..."
                              variant="modern"
                              compact
                              theme={theme}
                              isDark={isDark}
                            />
                          </motion.div>
                        </>
                      ) : (
                        <>
                          {/* ROW 3: CASCADING FILTER MODAL QUICK LAUNCHER (WRAPPED IN STAGGERED ITEM VARIANT + SOFT CALM PALETTE) */}
                          <motion.div
                            variants={cascadingMenuItemVariants}
                            className="w-full"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setIsGlobalBottomSheetOpen(false);
                                setIsCascadingSelectorOpen(true);
                              }}
                              className={`w-full py-2.5 px-3.5 rounded-xl border font-bold text-xs sm:text-[13px] flex items-center justify-center gap-2 cursor-pointer shadow-xs transition-all active:scale-[0.99] ${
                                theme === 'celestial-slate'
                                  ? 'bg-[#E0EFFC] hover:bg-[#D5E9FA] border-[#94B8DC] text-[#0F172A]'
                                  : 'bg-[#281D15] hover:bg-[#33251B] border-[#4A3425] text-[#FAF5EB]'
                              }`}
                            >
                              <Layers className={`w-4 h-4 shrink-0 ${theme === 'celestial-slate' ? 'text-sky-600' : 'text-[#E5B87E]'}`} />
                              <span className="truncate">კასკადური სარჩევი • 4 სვეტიანი ფილტრაცია (სედერი • ტრაქტატი • ფერეკი • მიშნა)</span>
                            </button>
                          </motion.div>

                          {/* ROW 4: 3 SYMMETRICAL MODERN FILTER SELECTORS FOR SHAS (WRAPPED IN STAGGERED ITEM VARIANT) */}
                          <motion.div
                            variants={cascadingMenuItemVariants}
                            className="grid grid-cols-1 sm:grid-cols-3 gap-2"
                          >
                            <SearchableSelect
                              label={t.sederLabel}
                              options={sederOptions}
                              value={selectedSederId}
                              onChange={(val) => {
                                setSelectedSederId(val);
                                if (val !== 'all') {
                                  const firstInSeder = TRACTATES.find((tr) => tr.sederId === val);
                                  if (firstInSeder) {
                                    setSelectedTractateId(firstInSeder.id);
                                    setSelectedDafId('2a');
                                  }
                                }
                              }}
                              placeholder={t.searchPlaceholder}
                              variant="modern"
                              compact
                              theme={theme}
                              isDark={isDark}
                            />

                            <SearchableSelect
                              label={t.tractateLabel}
                              options={tractateOptions}
                              value={selectedTractateId}
                              onChange={(val) => {
                                if (activeRealm !== 'talmud') setActiveRealm('talmud');
                                setSelectedTractateId(val);
                                setSelectedDafId('2a');
                              }}
                              placeholder={t.searchPlaceholder}
                              variant="modern"
                              compact
                              theme={theme}
                              isDark={isDark}
                            />

                            <SearchableSelect
                              label={t.dafLabel}
                              options={dafOptions}
                              value={selectedDafId}
                              onChange={(val) => {
                                if (activeRealm !== 'talmud') setActiveRealm('talmud');
                                const curIdx = dafList.indexOf(selectedDafId);
                                const nextIdx = dafList.indexOf(val);
                                setPageTurnDirection(nextIdx >= curIdx ? 1 : -1);
                                setSelectedDafId(val);
                                setIsGlobalBottomSheetOpen(false);
                              }}
                              placeholder={t.searchPlaceholder}
                              variant="modern"
                              compact
                              theme={theme}
                              isDark={isDark}
                            />
                          </motion.div>
                        </>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* FLOATING FUTURISTIC SVG-CONTOURED NAVIGATION PANEL */}
            <div
              ref={dockPanelRef}
              data-talmud-nav-shell="true"
              style={{ height: `${talmudNavGeo.H}px` }}
              onPointerDown={(e) => {
                if (e.pointerType !== 'touch') {
                  startNavSwipe(e.clientY, e.clientX, 'pointer', e.target);
                }
              }}
              onTouchStart={(e) => {
                const touch = e.touches[0];
                if (touch) startNavSwipe(touch.clientY, touch.clientX, 'touch', e.target);
              }}
              onTouchMove={(e) => {
                const touch = e.touches[0];
                if (touch) moveNavSwipe(touch.clientY, touch.clientX, 'touch');
              }}
              onTouchEnd={(e) => {
                if (navSwipeRef.current?.didSwipe && e.cancelable) {
                  e.preventDefault();
                }
                const touch = e.changedTouches[0];
                endNavSwipe(touch?.clientY, 'touch');
              }}
              onTouchCancel={() => {
                navSwipeRef.current = null;
                setNavDragOffsetY(0);
              }}
              onClickCapture={(e) => {
                if (suppressNavClickRef.current) {
                  e.preventDefault();
                  e.stopPropagation();
                  suppressNavClickRef.current = false;
                }
              }}
              className={`relative w-full max-w-[760px] mx-auto select-none touch-pan-x ${
                isDockCollapsed && !isGlobalBottomSheetOpen ? 'pointer-events-none' : 'pointer-events-auto'
              }`}
            >
              {/* Invisible bottom-edge swipe-up hit strip when collapsed */}
              {isDockCollapsed && !isGlobalBottomSheetOpen && (
                <div
                  aria-hidden="true"
                  data-talmud-collapsed-swipe-strip="true"
                  className="pointer-events-auto touch-none absolute inset-x-0 bottom-0 h-[50px] z-[5]"
                />
              )}

              {/* Sliding Dark-Navy Glassmorphism Contour Panel */}
              <div
                aria-hidden={isDockCollapsed && !isGlobalBottomSheetOpen ? 'true' : undefined}
                style={{
                  transform: `translateY(${
                    isDockCollapsed && !isGlobalBottomSheetOpen
                      ? talmudNavGeo.H + 34 + Math.round(navDragOffsetY * 1.4)
                      : navDragOffsetY
                  }px)`,
                  opacity: isDockCollapsed && !isGlobalBottomSheetOpen ? 0 : 1,
                }}
                className={`pointer-events-none absolute inset-0 ${
                  navDragOffsetY === 0 ? 'transition-all duration-300 ease-out' : ''
                }`}
              >
                {typeof CSS !== 'undefined' &&
                  typeof CSS.supports === 'function' &&
                  CSS.supports('clip-path', 'path("M 0 0")') && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        clipPath: `path('${talmudNavGeo.path}')`,
                        backdropFilter: 'blur(18px)',
                        WebkitBackdropFilter: 'blur(18px)',
                      }}
                    />
                  )}

                <svg
                  aria-hidden="true"
                  viewBox={`-16 -14 ${talmudNavGeo.W + 32} ${talmudNavGeo.H + 28}`}
                  width={talmudNavGeo.W + 32}
                  height={talmudNavGeo.H + 28}
                  className="pointer-events-none absolute overflow-visible"
                  style={{ left: -16, top: -14 }}
                >
                  <defs>
                    <linearGradient id="talmud-bnav-fill" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#091D48" stopOpacity="0.94" />
                      <stop offset="52%" stopColor="#061538" stopOpacity="0.95" />
                      <stop offset="100%" stopColor="#020819" stopOpacity="0.97" />
                    </linearGradient>
                    <radialGradient id="talmud-bnav-glow-center" cx="50%" cy="100%" r="58%">
                      <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.30" />
                      <stop offset="45%" stopColor="#1D4ED8" stopOpacity="0.15" />
                      <stop offset="100%" stopColor="#020617" stopOpacity="0" />
                    </radialGradient>
                    <linearGradient id="talmud-bnav-border" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.9" />
                      <stop offset="22%" stopColor="#38BDF8" stopOpacity="0.98" />
                      <stop offset="50%" stopColor="#67E8F9" stopOpacity="1" />
                      <stop offset="78%" stopColor="#38BDF8" stopOpacity="0.98" />
                      <stop offset="100%" stopColor="#22D3EE" stopOpacity="0.9" />
                    </linearGradient>
                    <filter id="talmud-bnav-neon" x="-15%" y="-35%" width="130%" height="170%">
                      <feGaussianBlur stdDeviation="3.4" result="blur" />
                    </filter>
                  </defs>

                  <path
                    d={talmudNavGeo.path}
                    fill="none"
                    stroke="#0EA5E9"
                    strokeOpacity="0.58"
                    strokeWidth="4.4"
                    filter="url(#talmud-bnav-neon)"
                  />
                  <path d={talmudNavGeo.path} fill="url(#talmud-bnav-fill)" />
                  <path d={talmudNavGeo.path} fill="url(#talmud-bnav-glow-center)" />
                  <path
                    d={talmudNavGeo.path}
                    fill="none"
                    stroke="url(#talmud-bnav-border)"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>

              {/* A. LEFT FLOATING CIRCULAR SPHERE — ORIGINAL AI ASSISTANT (KACUNA) */}
              <button
                type="button"
                data-raw-btn="true"
                data-flat-btn="true"
                data-kacuna-toggle="true"
                aria-label="AI ასისტენტი"
                title="AI ასისტენტი"
                onClick={() => window.dispatchEvent(new CustomEvent('talmud-toggle-kacuna'))}
                style={{
                  left: `${talmudNavGeo.cxL - talmudNavGeo.orbR}px`,
                  top: `${talmudNavGeo.orbCy - talmudNavGeo.orbR}px`,
                  width: `${talmudNavGeo.orbD}px`,
                  height: `${talmudNavGeo.orbD}px`,
                  transform: `translateY(${
                    isDockCollapsed && !isGlobalBottomSheetOpen
                      ? talmudNavGeo.orbDyCollapsed + Math.round(navDragOffsetY * 0.4)
                      : Math.round(navDragOffsetY * 0.42)
                  }px)`,
                  boxShadow:
                    '0 0 14px rgba(251, 191, 36, 0.45), 0 0 22px rgba(56, 189, 248, 0.28), inset 0 1px 2px rgba(254, 240, 138, 0.65)',
                }}
                className={`pointer-events-auto touch-none absolute z-20 rounded-full border-[1.5px] border-amber-300/95 bg-[#051029] flex items-center justify-center cursor-pointer hover:scale-105 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                  navDragOffsetY === 0 ? 'transition-all duration-300 ease-out' : ''
                }`}
              >
                <LifelikeGlassOrbKacunaAvatar speaking={false} stopped={false} sizeClass="w-full h-full" />
              </button>

              {/* B. RIGHT FLOATING CIRCULAR SPHERE — ORIGINAL BACK TO TOP ("თავში") */}
              <button
                type="button"
                data-raw-btn="true"
                data-flat-btn="true"
                aria-label="თავში დაბრუნება"
                title="თავში დაბრუნება (Return to Top)"
                onClick={handleTalmudScrollToTop}
                style={{
                  left: `${talmudNavGeo.cxR - talmudNavGeo.orbR}px`,
                  top: `${talmudNavGeo.orbCy - talmudNavGeo.orbR}px`,
                  width: `${talmudNavGeo.orbD}px`,
                  height: `${talmudNavGeo.orbD}px`,
                  transform: `translateY(${
                    isDockCollapsed && !isGlobalBottomSheetOpen
                      ? talmudNavGeo.orbDyCollapsed + Math.round(navDragOffsetY * 0.4)
                      : Math.round(navDragOffsetY * 0.42)
                  }px)`,
                }}
                className={`pointer-events-auto touch-none absolute z-20 rounded-full flex items-center justify-center cursor-pointer hover:scale-105 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 bg-[#051029] ${
                  navDragOffsetY === 0 ? 'transition-all duration-300 ease-out' : ''
                }`}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-1.5 rounded-full blur-[5px] opacity-75"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(245,158,11,0.52) 0%, rgba(56,189,248,0.34) 55%, rgba(0,0,0,0) 100%)',
                  }}
                />
                <span className="crystal-orb relative overflow-hidden z-10 w-full h-full rounded-full flex flex-col items-center justify-center">
                  <AxialRotatingSphereCanvas accentColor="#F59E0B" idx={1} />
                  <AnimatedGlobeIconWrapper duration={5}>
                    <span className="flex flex-col items-center justify-center gap-0.5">
                      <ArrowUp className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.2] shrink-0" />
                      <span className="text-[7.5px] sm:text-[8.5px] font-bold tracking-tight leading-none">
                        თავში
                      </span>
                    </span>
                  </AnimatedGlobeIconWrapper>
                </span>
              </button>

              {/* D. CENTRAL RAISED ENLARGED SEARCH SPHERE WITH ORIGINAL GOLDEN CRESCENT CRADLE */}
              <div
                data-dock-search-slot="true"
                style={{
                  top: `${talmudNavGeo.searchTop}px`,
                  width: `${talmudNavGeo.searchD}px`,
                  height: `${talmudNavGeo.searchD}px`,
                  transform: `translate(-50%, ${
                    isDockCollapsed && !isGlobalBottomSheetOpen
                      ? Math.max(0, talmudNavGeo.H - talmudNavGeo.searchD - talmudNavGeo.searchTop + 4) +
                        Math.round(navDragOffsetY * 0.35)
                      : Math.round(navDragOffsetY * 0.42)
                  }px)`,
                }}
                className={`pointer-events-none absolute left-1/2 z-30 flex items-center justify-center ${
                  navDragOffsetY === 0 ? 'transition-all duration-300 ease-out' : ''
                }`}
              >
                <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
                  <defs>
                    <clipPath id="dock-search-3d-cradle-clip" clipPathUnits="objectBoundingBox">
                      <path d="M 0.156 0.460 L 0.172 0.462 C 0.255 0.742, 0.735 0.742, 0.818 0.462 L 0.866 0.462 Q 0.873 0.464 0.872 0.474 A 0.374 0.365 0 0 1 0.118 0.474 Q 0.117 0.464 0.124 0.462 Z" />
                    </clipPath>
                  </defs>
                </svg>
                <motion.button
                  type="button"
                  data-raw-btn="true"
                  data-flat-btn="true"
                  onTouchStart={(e) => {
                    (e.currentTarget as any)._sy = e.touches[0]?.clientY ?? 0;
                    (e.currentTarget as any)._moved = false;
                  }}
                  onTouchMove={(e) => {
                    const sy = (e.currentTarget as any)._sy ?? 0;
                    if (Math.abs((e.touches[0]?.clientY ?? sy) - sy) > 10) (e.currentTarget as any)._moved = true;
                  }}
                  onClick={(e) => {
                    if ((e.currentTarget as any)._moved) {
                      (e.currentTarget as any)._moved = false;
                      return;
                    }
                    if (isDockCollapsed) {
                      setIsDockCollapsed(false);
                      return;
                    }
                    window.dispatchEvent(new CustomEvent('talmud-open-daf-search'));
                  }}
                  whileTap={{ scale: 0.92 }}
                  aria-label="ძებნა დაფზე (ზემოთ/ქვემოთ გაწევით — პანელის გაშლა/ჩაკეცვა)"
                  title="ძებნა დაფზე"
                  style={{ pointerEvents: 'auto' }}
                  className="relative w-full h-full flex items-center justify-center cursor-pointer select-none focus:outline-none drop-shadow-[0_4px_14px_rgba(14,165,233,0.42)]"
                >
                  <span className="relative block w-full aspect-[1268/1218] pointer-events-none select-none">
                    {/* Rotating 3D blue globe inside the stationary golden cradle */}
                    <span
                      className="absolute left-[15.6%] top-[7.0%] w-[67.8%] h-[70.6%] rounded-full overflow-hidden z-10 pointer-events-none"
                      style={{
                        background:
                          'radial-gradient(circle at 31% 24%, #E0F2FE 0%, #60A5FA 17%, #2563EB 44%, #1E40AF 72%, #091D4A 100%)',
                        boxShadow:
                          'inset 0 0 0 1.4px rgba(246, 211, 101, 0.92), inset 0 2px 4px rgba(255,255,255,0.55), inset 0 -6px 10px rgba(7,20,58,0.68)',
                      }}
                    >
                      <AxialRotatingSphereCanvas accentColor="#FCD34D" idx={0} />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-full"
                        style={{
                          background:
                            'radial-gradient(ellipse at 28% 22%, rgba(255,255,255,0.62) 0%, rgba(255,255,255,0.16) 24%, transparent 54%), radial-gradient(ellipse at 65% 86%, rgba(251,191,36,0.22) 0%, transparent 45%)',
                        }}
                      />
                      <svg
                        viewBox="0 0 40 40"
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 m-auto w-[58%] h-[58%] drop-shadow-[0_1.5px_2.5px_rgba(0,0,0,0.65)]"
                      >
                        <defs>
                          <linearGradient id="dock-search-3d-loupe-gold" x1="15%" y1="10%" x2="85%" y2="90%">
                            <stop offset="0%" stopColor="#FFFBEB" />
                            <stop offset="28%" stopColor="#FDE047" />
                            <stop offset="68%" stopColor="#D97706" />
                            <stop offset="100%" stopColor="#92400E" />
                          </linearGradient>
                        </defs>
                        <circle
                          cx="21.5"
                          cy="17.5"
                          r="8.8"
                          fill="none"
                          stroke="url(#dock-search-3d-loupe-gold)"
                          strokeWidth="3.6"
                        />
                        <circle
                          cx="21.5"
                          cy="17.5"
                          r="8.8"
                          fill="none"
                          stroke="rgba(255,255,255,0.55)"
                          strokeWidth="0.9"
                        />
                        <line
                          x1="15.1"
                          y1="23.9"
                          x2="8.8"
                          y2="30.2"
                          stroke="url(#dock-search-3d-loupe-gold)"
                          strokeWidth="4.0"
                          strokeLinecap="round"
                        />
                      </svg>
                    </span>
                    {/* Stationary uploaded golden half-sphere cradle */}
                    <img
                      src="/assets/aistudio/Screenshot_2026-11-16-15-32-33-867_com.android.chrome-edit_6e09314e.jpg"
                      alt="ძებნა დაფზე"
                      draggable={false}
                      style={{ clipPath: 'url(#dock-search-3d-cradle-clip)' }}
                      className="relative z-20 w-full h-full object-fill pointer-events-none select-none"
                    />
                  </span>
                </motion.button>
              </div>

              {/* C-LEFT: PREVIOUS PAGE SPHERE (Remains docked directly below Kacuna when collapsed) */}
              <div
                data-dock-prev-slot="true"
                style={{
                  position: 'absolute',
                  left: `${talmudNavGeo.barInset}px`,
                  top: `${talmudNavGeo.pageTopExpanded}px`,
                  width: `${talmudNavGeo.socketD}px`,
                  height: `${talmudNavGeo.socketD}px`,
                  transform: `translate(${
                    isDockCollapsed && !isGlobalBottomSheetOpen ? talmudNavGeo.pageDxLeftCollapsed : 0
                  }px, ${
                    isDockCollapsed && !isGlobalBottomSheetOpen
                      ? talmudNavGeo.pageDyCollapsed + Math.round(navDragOffsetY * 0.4)
                      : Math.round(navDragOffsetY * 0.42)
                  }px)`,
                }}
                className={`pointer-events-auto touch-none z-20 flex items-center justify-center ${
                  navDragOffsetY === 0 ? 'transition-all duration-300 ease-out' : ''
                }`}
              >
                <div className="crystal-sphere-socket shrink-0">
                  <button
                    type="button"
                    data-raw-btn="true"
                    style={{ width: `${talmudNavGeo.pageD}px`, height: `${talmudNavGeo.pageD}px` }}
                    onClick={() => {
                      lastBottomNavClickRef.current = Date.now();
                      setHideBarsOnScroll(false);
                      if (activeRealm === 'talmud') {
                        handlePrevAmud(true);
                      } else if (activeRealm === 'tur') {
                        handlePrevTurSiman(true);
                      } else {
                        playBookPageTurnSound();
                        window.dispatchEvent(new CustomEvent('global-page-prev'));
                        window.dispatchEvent(
                          new CustomEvent('sacred-daf-step', { detail: { dir: 'prev' } })
                        );
                      }
                    }}
                    className="crystal-orb relative overflow-hidden rounded-full flex items-center justify-center shrink-0 hover:scale-105 active:scale-95 transition-transform cursor-pointer focus:outline-none touch-none"
                    title={activeRealm === 'tur' ? 'წინა სიმანზე გადაფურცვლა' : 'წინა დაფზე გადაფურცვლა'}
                    aria-label={activeRealm === 'tur' ? 'წინა სიმანი' : 'წინა დაფი'}
                  >
                    <AxialRotatingSphereCanvas accentColor="#F59E0B" idx={2} />
                    <AnimatedGlobeIconWrapper duration={5}>
                      <ArrowRight className="w-4 h-4 stroke-[2.25] shrink-0" />
                    </AnimatedGlobeIconWrapper>
                  </button>
                </div>
              </div>

              {/* C-RIGHT: NEXT PAGE SPHERE (Remains docked directly below თავში when collapsed) */}
              <div
                data-dock-next-slot="true"
                style={{
                  position: 'absolute',
                  right: `${talmudNavGeo.barInset}px`,
                  top: `${talmudNavGeo.pageTopExpanded}px`,
                  width: `${talmudNavGeo.socketD}px`,
                  height: `${talmudNavGeo.socketD}px`,
                  transform: `translate(${
                    isDockCollapsed && !isGlobalBottomSheetOpen ? talmudNavGeo.pageDxRightCollapsed : 0
                  }px, ${
                    isDockCollapsed && !isGlobalBottomSheetOpen
                      ? talmudNavGeo.pageDyCollapsed + Math.round(navDragOffsetY * 0.4)
                      : Math.round(navDragOffsetY * 0.42)
                  }px)`,
                }}
                className={`pointer-events-auto touch-none z-20 flex items-center justify-center ${
                  navDragOffsetY === 0 ? 'transition-all duration-300 ease-out' : ''
                }`}
              >
                <div className="crystal-sphere-socket shrink-0">
                  <button
                    type="button"
                    data-raw-btn="true"
                    style={{ width: `${talmudNavGeo.pageD}px`, height: `${talmudNavGeo.pageD}px` }}
                    onClick={() => {
                      lastBottomNavClickRef.current = Date.now();
                      setHideBarsOnScroll(false);
                      if (activeRealm === 'talmud') {
                        handleNextAmud(true);
                      } else if (activeRealm === 'tur') {
                        handleNextTurSiman(true);
                      } else {
                        playBookPageTurnSound();
                        window.dispatchEvent(new CustomEvent('global-page-next'));
                        window.dispatchEvent(
                          new CustomEvent('sacred-daf-step', { detail: { dir: 'next' } })
                        );
                      }
                    }}
                    className="crystal-orb relative overflow-hidden rounded-full flex items-center justify-center shrink-0 hover:scale-105 active:scale-95 transition-transform cursor-pointer focus:outline-none touch-none"
                    title={activeRealm === 'tur' ? 'შემდეგ სიმანზე გადაფურცვლა' : 'შემდეგ დაფზე გადაფურცვლა'}
                    aria-label={activeRealm === 'tur' ? 'შემდეგი სიმანი' : 'შემდეგი დაფი'}
                  >
                    <AxialRotatingSphereCanvas accentColor="#F59E0B" idx={3} />
                    <AnimatedGlobeIconWrapper duration={5}>
                      <ArrowLeft className="w-4 h-4 stroke-[2.25] shrink-0" />
                    </AnimatedGlobeIconWrapper>
                  </button>
                </div>
              </div>

              {/* MAIN INTERIOR NAVIGATION ROW: LEFT SPACER | HORIZONTAL GROOVE (მიშნა + TRACTATE/DAF + ALL GROOVE BUTTONS) | RIGHT SPACER */}
              <div
                aria-hidden={isDockCollapsed && !isGlobalBottomSheetOpen ? 'true' : undefined}
                data-crystal-bar="true"
                style={{
                  left: `${talmudNavGeo.barInset}px`,
                  right: `${talmudNavGeo.barInset}px`,
                  top: `${talmudNavGeo.topY + 14}px`,
                  bottom: '6px',
                  transform: `translateY(${
                    isDockCollapsed && !isGlobalBottomSheetOpen ? talmudNavGeo.H + 34 : navDragOffsetY
                  }px)`,
                  opacity: isDockCollapsed && !isGlobalBottomSheetOpen ? 0 : 1,
                }}
                className={`absolute z-10 flex items-center justify-between gap-1.5 sm:gap-3 ${
                  navDragOffsetY === 0 ? 'transition-all duration-300 ease-out' : ''
                } ${
                  isDockCollapsed && !isGlobalBottomSheetOpen ? 'pointer-events-none' : 'pointer-events-auto'
                }`}
              >
                {/* LEFT SPACER PRESERVING GROOVE WIDTH FOR PREVIOUS PAGE SPHERE */}
                <div
                  aria-hidden="true"
                  style={{ width: `${talmudNavGeo.socketD}px`, height: `${talmudNavGeo.socketD}px` }}
                  className="shrink-0 pointer-events-none"
                />

                {/* SCROLLABLE RECESSED GROOVE: PRIMARY SYMMETRICAL PILLS + ALL PRESERVED DAF GROOVE CONTROLS */}
                <div className="flex-1 min-w-0 rounded-full p-[2.5px] bg-gradient-to-b from-[#030B1E]/92 to-[#0C2554]/58 border border-sky-400/20 shadow-[inset_0_2px_6px_rgba(0,0,0,0.88)] overflow-hidden">
                  <div
                    data-talmud-groove-scroll="true"
                    onWheel={(e) => {
                      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                        e.currentTarget.scrollLeft += e.deltaY;
                      }
                    }}
                    className="w-full flex items-center gap-2.5 min-[400px]:gap-3.5 sm:gap-5 overflow-x-auto no-scrollbar flex-nowrap whitespace-nowrap touch-pan-x scroll-smooth rounded-full"
                  >
                    {/* LEFT PRIMARY CONTENT BUTTON: მიშნა (משנה) / სარჩევი */}
                    {activeRealm === 'talmud' ? (
                      <button
                        type="button"
                        data-raw-btn="true"
                        data-flat-btn="true"
                        tabIndex={isDockCollapsed && !isGlobalBottomSheetOpen ? -1 : 0}
                        onClick={() => setIsMishnahMapOpen(true)}
                        style={{
                          background:
                            'linear-gradient(180deg, rgba(58, 40, 20, 0.92) 0%, rgba(34, 22, 10, 0.96) 55%, rgba(22, 14, 6, 0.98) 100%)',
                          boxShadow:
                            'inset 0 1px 1.5px rgba(254, 240, 138, 0.28), inset 0 -3px 6px rgba(0, 0, 0, 0.65), 0 2px 8px rgba(0, 0, 0, 0.45)',
                        }}
                        className="w-[calc(50%-5px)] min-[400px]:w-[calc(50%-7px)] sm:w-[calc(50%-10px)] shrink-0 h-[35px] sm:h-[40px] rounded-full border border-[#D4A44A]/85 px-1.5 sm:px-3 flex items-center justify-start gap-1.5 sm:gap-2.5 cursor-pointer hover:brightness-110 active:scale-[0.98] transition-all focus:outline-none focus-visible:ring-1 focus-visible:ring-amber-300"
                        title="მიმდინარე ტრაქტატის მიშნები"
                        aria-label="მიშნა"
                      >
                        <span
                          aria-hidden="true"
                          style={{
                            background:
                              'radial-gradient(circle at 32% 28%, rgba(255,255,255,0.65) 0%, rgba(125,211,252,0.22) 32%, rgba(16,42,86,0.88) 76%, rgba(6,18,44,0.98) 100%)',
                            boxShadow:
                              '0 2px 6px rgba(0,0,0,0.55), inset 0 1px 2px rgba(255,255,255,0.65)',
                          }}
                          className="crystal-orb relative overflow-hidden w-[25px] h-[25px] sm:w-[29px] sm:h-[29px] rounded-full shrink-0 flex items-center justify-center border border-sky-300/45"
                        >
                          <AxialRotatingSphereCanvas accentColor="#FCD34D" idx={4} />
                          <AnimatedGlobeIconWrapper duration={5.5}>
                            <ScrollText className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FCD34D] shrink-0" />
                          </AnimatedGlobeIconWrapper>
                        </span>
                        <span className="flex-1 min-w-0 flex items-baseline justify-center gap-1 sm:gap-1.5 overflow-hidden">
                          <span className="text-[11px] sm:text-[13px] font-bold text-[#F8FAFC] leading-none whitespace-nowrap">
                            მიშნა
                          </span>
                          <span
                            className="font-serif text-[10px] sm:text-[11.5px] font-bold text-[#FCD34D] leading-none whitespace-nowrap"
                            dir="rtl"
                          >
                            משנה
                          </span>
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        data-raw-btn="true"
                        data-flat-btn="true"
                        tabIndex={isDockCollapsed && !isGlobalBottomSheetOpen ? -1 : 0}
                        onClick={() => setIsGlobalBottomSheetOpen((v) => !v)}
                        style={{
                          background:
                            'linear-gradient(180deg, rgba(58, 40, 20, 0.92) 0%, rgba(34, 22, 10, 0.96) 55%, rgba(22, 14, 6, 0.98) 100%)',
                          boxShadow:
                            'inset 0 1px 1.5px rgba(254, 240, 138, 0.28), inset 0 -3px 6px rgba(0, 0, 0, 0.65), 0 2px 8px rgba(0, 0, 0, 0.45)',
                        }}
                        className="w-[calc(50%-5px)] min-[400px]:w-[calc(50%-7px)] sm:w-[calc(50%-10px)] shrink-0 h-[35px] sm:h-[40px] rounded-full border border-[#D4A44A]/85 px-1.5 sm:px-3 flex items-center justify-start gap-1.5 sm:gap-2.5 cursor-pointer hover:brightness-110 active:scale-[0.98] transition-all focus:outline-none focus-visible:ring-1 focus-visible:ring-amber-300"
                        title="ინსტრუმენტებისა და წიგნების პანელი"
                        aria-label="პანელი"
                      >
                        <span
                          aria-hidden="true"
                          style={{
                            background:
                              'radial-gradient(circle at 32% 28%, rgba(255,255,255,0.65) 0%, rgba(125,211,252,0.22) 32%, rgba(16,42,86,0.88) 76%, rgba(6,18,44,0.98) 100%)',
                            boxShadow:
                              '0 2px 6px rgba(0,0,0,0.55), inset 0 1px 2px rgba(255,255,255,0.65)',
                          }}
                          className="crystal-orb relative overflow-hidden w-[25px] h-[25px] sm:w-[29px] sm:h-[29px] rounded-full shrink-0 flex items-center justify-center border border-sky-300/45"
                        >
                          <AxialRotatingSphereCanvas accentColor="#FCD34D" idx={4} />
                          <AnimatedGlobeIconWrapper duration={5.5}>
                            <ScrollText className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FCD34D] shrink-0" />
                          </AnimatedGlobeIconWrapper>
                        </span>
                        <span className="flex-1 min-w-0 text-center text-[11px] sm:text-[13px] font-bold text-[#F8FAFC] leading-none truncate">
                          სარჩევი
                        </span>
                      </button>
                    )}

                    {/* RIGHT PRIMARY CONTENT BUTTON: CURRENT TRACTATE + DAF / BOOK */}
                    <button
                      type="button"
                      data-raw-btn="true"
                      data-flat-btn="true"
                      tabIndex={isDockCollapsed && !isGlobalBottomSheetOpen ? -1 : 0}
                      onClick={() => {
                        if (activeRealm === 'talmud') {
                          setIsCascadingSelectorOpen(true);
                        } else {
                          setIsGlobalBottomSheetOpen((v) => !v);
                        }
                      }}
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(58, 40, 20, 0.92) 0%, rgba(34, 22, 10, 0.96) 55%, rgba(22, 14, 6, 0.98) 100%)',
                        boxShadow:
                          'inset 0 1px 1.5px rgba(254, 240, 138, 0.28), inset 0 -3px 6px rgba(0, 0, 0, 0.65), 0 2px 8px rgba(0, 0, 0, 0.45)',
                      }}
                      className="w-[calc(50%-5px)] min-[400px]:w-[calc(50%-7px)] sm:w-[calc(50%-10px)] shrink-0 h-[35px] sm:h-[40px] rounded-full border border-[#D4A44A]/85 px-1.5 sm:px-3 flex items-center justify-start gap-1.5 sm:gap-2.5 cursor-pointer hover:brightness-110 active:scale-[0.98] transition-all focus:outline-none focus-visible:ring-1 focus-visible:ring-amber-300"
                      title={
                        activeRealm === 'tur'
                          ? 'არბაა ტურიმის ტომისა და სიმანის არჩევა'
                          : activeRealm === 'talmud'
                            ? 'კასკადური სარჩევი • 4 სვეტიანი არჩევა (სედერი • ტრაქტატი • ფერეკი • მიშნა)'
                            : 'წიგნისა და თავის არჩევა'
                      }
                    >
                      <span
                        aria-hidden="true"
                        style={{
                          background:
                            'radial-gradient(circle at 32% 28%, rgba(255,255,255,0.65) 0%, rgba(125,211,252,0.22) 32%, rgba(16,42,86,0.88) 76%, rgba(6,18,44,0.98) 100%)',
                          boxShadow:
                            '0 2px 6px rgba(0,0,0,0.55), inset 0 1px 2px rgba(255,255,255,0.65)',
                        }}
                        className="crystal-orb relative overflow-hidden w-[25px] h-[25px] sm:w-[29px] sm:h-[29px] rounded-full shrink-0 flex items-center justify-center border border-sky-300/45"
                      >
                        <AxialRotatingSphereCanvas accentColor="#FCD34D" idx={5} />
                        <AnimatedGlobeIconWrapper duration={5.8}>
                          <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FCD34D] shrink-0" />
                        </AnimatedGlobeIconWrapper>
                      </span>
                      <span className="flex-1 min-w-0 text-center text-[11px] sm:text-[13px] font-bold text-[#F8FAFC] leading-none truncate">
                        {activeRealm === 'talmud'
                          ? `${currentTractate.nameKa.split(' (')[0]} ${selectedDafId}`
                          : activeRealm === 'tur'
                            ? `ტური • ${currentTurBook.subGroupHe} ${turSiman}`
                            : SACRED_REALMS.find((r) => r.id === activeRealm)?.titleKa || 'თალმუდი'}
                      </span>
                    </button>

                    {/* ALL GROOVE DAF CONTROL BUTTONS (Rotating sphere crystal-orb effect on every icon) */}
                    <div className="flex items-center gap-1.5 pr-1.5 shrink-0">
                      <span aria-hidden="true" className="w-px h-5 bg-cyan-400/25 mx-0.5 shrink-0" />

                      {/* Toggle Daf / Siman Completed */}
                      {(() => {
                        const completionKey =
                          activeRealm === 'tur'
                            ? `${currentTurBook.id}:${turSiman}`
                            : `${currentTractate.id}:${selectedDafId}`;
                        const isDone = completedDapim.includes(completionKey);
                        return (
                          <button
                            type="button"
                            data-raw-btn="true"
                            data-flat-btn="true"
                            tabIndex={isDockCollapsed && !isGlobalBottomSheetOpen ? -1 : 0}
                            onClick={() => handleToggleDafComplete(completionKey)}
                            className={`crystal-orb relative overflow-hidden w-[34px] h-[34px] sm:w-[38px] sm:h-[38px] rounded-full border flex items-center justify-center cursor-pointer transition-all shrink-0 shadow-xs active:scale-95 ${
                              isDone
                                ? 'ring-2 ring-emerald-400/80 text-emerald-200 font-bold'
                                : 'text-sky-100'
                            }`}
                            title={
                              isDone
                                ? activeRealm === 'tur'
                                  ? 'სიმანი შესწავლილია ✓'
                                  : 'დაფი შესწავლილია ✓'
                                : activeRealm === 'tur'
                                  ? 'მონიშნე სიმანი შესწავლილად (Completed)'
                                  : 'მონიშნე დაფი შესწავლილად (Completed)'
                            }
                            aria-label="მონიშნე შესწავლილად"
                          >
                            <AxialRotatingSphereCanvas accentColor={isDone ? '#34D399' : '#F59E0B'} idx={6} />
                            <AnimatedGlobeIconWrapper duration={5.2}>
                              <CheckCircle2 className="w-4 h-4 shrink-0" />
                            </AnimatedGlobeIconWrapper>
                          </button>
                        );
                      })()}

                      {/* Bookmark / Jump to Stopped Line */}
                      <button
                        type="button"
                        data-raw-btn="true"
                        data-flat-btn="true"
                        tabIndex={isDockCollapsed && !isGlobalBottomSheetOpen ? -1 : 0}
                        onClick={() => {
                          window.dispatchEvent(
                            new CustomEvent('global-talmud-bookmark-step', {
                              detail: { dir: 'jump' },
                            })
                          );
                        }}
                        className="crystal-orb relative overflow-hidden w-[34px] h-[34px] sm:w-[38px] sm:h-[38px] rounded-full flex items-center justify-center cursor-pointer transition-all shrink-0 shadow-xs active:scale-95"
                        title="სანიშნე — ბოლოს შეჩერებულ სტრიქონზე გადასვლა (Bookmark Jump)"
                        aria-label="სანიშნე"
                      >
                        <AxialRotatingSphereCanvas accentColor="#F59E0B" idx={7} />
                        <AnimatedGlobeIconWrapper duration={5.6}>
                          <Bookmark className="w-4 h-4 shrink-0" />
                        </AnimatedGlobeIconWrapper>
                      </button>

                      {/* Stopped Line Stepper */}
                      <div className="flex items-center gap-0.5 rounded-full border border-amber-400/35 bg-[#07183B]/90 px-1 h-[34px] sm:h-[38px] shrink-0 shadow-xs">
                        <button
                          type="button"
                          data-raw-btn="true"
                          data-flat-btn="true"
                          tabIndex={isDockCollapsed && !isGlobalBottomSheetOpen ? -1 : 0}
                          onClick={() => {
                            window.dispatchEvent(
                              new CustomEvent('global-talmud-bookmark-step', {
                                detail: { dir: 'prev' },
                              })
                            );
                          }}
                          className="crystal-orb relative overflow-hidden w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center cursor-pointer transition-transform active:scale-95"
                          title="წინა სტრიქონზე გადასვლა"
                          aria-label="წინა სტრიქონი"
                        >
                          <AxialRotatingSphereCanvas accentColor="#F59E0B" idx={8} />
                          <AnimatedGlobeIconWrapper duration={5}>
                            <ChevronUp className="w-3.5 h-3.5 stroke-[2.5]" />
                          </AnimatedGlobeIconWrapper>
                        </button>
                        <div className="w-[1px] h-3.5 bg-sky-400/25" />
                        <button
                          type="button"
                          data-raw-btn="true"
                          data-flat-btn="true"
                          tabIndex={isDockCollapsed && !isGlobalBottomSheetOpen ? -1 : 0}
                          onClick={() => {
                            window.dispatchEvent(
                              new CustomEvent('global-talmud-bookmark-step', {
                                detail: { dir: 'next' },
                              })
                            );
                          }}
                          className="crystal-orb relative overflow-hidden w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center cursor-pointer transition-transform active:scale-95"
                          title="შემდეგ სტრიქონზე გადასვლა"
                          aria-label="შემდეგი სტრიქონი"
                        >
                          <AxialRotatingSphereCanvas accentColor="#F59E0B" idx={9} />
                          <AnimatedGlobeIconWrapper duration={5}>
                            <ChevronDown className="w-3.5 h-3.5 stroke-[2.5]" />
                          </AnimatedGlobeIconWrapper>
                        </button>
                      </div>

                      {/* Line Translation Mode Toggle */}
                      <button
                        type="button"
                        data-raw-btn="true"
                        data-flat-btn="true"
                        tabIndex={isDockCollapsed && !isGlobalBottomSheetOpen ? -1 : 0}
                        onClick={() => {
                          window.dispatchEvent(new CustomEvent('talmud-toggle-line-translate'));
                        }}
                        className="crystal-orb relative overflow-hidden w-[34px] h-[34px] sm:w-[38px] sm:h-[38px] rounded-full flex items-center justify-center cursor-pointer transition-all shrink-0 shadow-xs active:scale-95"
                        title="სტრიქონის ავტო-თარგმანი / ახსნა (ქართულად)"
                        aria-label="ხაზის თარგმანი"
                      >
                        <AxialRotatingSphereCanvas accentColor="#F59E0B" idx={10} />
                        <AnimatedGlobeIconWrapper duration={5.8}>
                          <Languages className="w-4 h-4 shrink-0" />
                        </AnimatedGlobeIconWrapper>
                      </button>

                      {/* Interactive Zoom Controls */}
                      <div className="flex items-center gap-0.5 rounded-full border border-amber-400/35 bg-[#07183B]/95 px-1 h-[34px] sm:h-[38px] shrink-0 shadow-xs">
                        <button
                          type="button"
                          data-raw-btn="true"
                          data-flat-btn="true"
                          tabIndex={isDockCollapsed && !isGlobalBottomSheetOpen ? -1 : 0}
                          onClick={handleStepZoomOut}
                          className="crystal-orb relative overflow-hidden w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center cursor-pointer transition-transform active:scale-95"
                          title="ზუმის დაპატარავება (-15%)"
                          aria-label="დაპატარავება"
                        >
                          <AxialRotatingSphereCanvas accentColor="#F59E0B" idx={11} />
                          <AnimatedGlobeIconWrapper duration={5.4}>
                            <ZoomOut className="w-3.5 h-3.5 stroke-[2.2]" />
                          </AnimatedGlobeIconWrapper>
                        </button>
                        <button
                          type="button"
                          data-raw-btn="true"
                          data-flat-btn="true"
                          tabIndex={isDockCollapsed && !isGlobalBottomSheetOpen ? -1 : 0}
                          onClick={handleResetZoomScale}
                          className="px-1.5 h-6 sm:h-7 rounded-full hover:bg-amber-500/20 text-amber-200 flex items-center gap-1 justify-center cursor-pointer text-[11px] font-black font-mono tracking-tight transition-colors group active:scale-95"
                          title="საწყის ზომაზე დაბრუნება (100%)"
                          aria-label="100% ზომა"
                        >
                          <span>{Math.round(liveTalmudZoomScale * 100)}%</span>
                          {Math.round(liveTalmudZoomScale * 100) !== 100 && (
                            <AnimatedGlobeIconWrapper duration={4.5}>
                              <RotateCcw className="w-2.5 h-2.5 opacity-80 text-amber-300" />
                            </AnimatedGlobeIconWrapper>
                          )}
                        </button>
                        <button
                          type="button"
                          data-raw-btn="true"
                          data-flat-btn="true"
                          tabIndex={isDockCollapsed && !isGlobalBottomSheetOpen ? -1 : 0}
                          onClick={handleStepZoomIn}
                          className="crystal-orb relative overflow-hidden w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center cursor-pointer transition-transform active:scale-95"
                          title="ზუმის გადიდება (+15%)"
                          aria-label="გადიდება"
                        >
                          <AxialRotatingSphereCanvas accentColor="#F59E0B" idx={12} />
                          <AnimatedGlobeIconWrapper duration={5.4}>
                            <ZoomIn className="w-3.5 h-3.5 stroke-[2.2]" />
                          </AnimatedGlobeIconWrapper>
                        </button>
                      </div>

                      {/* Expand Daf to Full Screen */}
                      <button
                        type="button"
                        data-raw-btn="true"
                        data-flat-btn="true"
                        tabIndex={isDockCollapsed && !isGlobalBottomSheetOpen ? -1 : 0}
                        onClick={handleToggleDafFullscreen}
                        className={`crystal-orb relative overflow-hidden w-[34px] h-[34px] sm:w-[38px] sm:h-[38px] rounded-full flex items-center justify-center cursor-pointer transition-all shrink-0 shadow-xs active:scale-95 ${
                          isDafMobileFullscreen ? 'ring-2 ring-amber-300/80' : ''
                        }`}
                        title={
                          isDafMobileFullscreen
                            ? 'მთლიანი ეკრანიდან გამოსვლა'
                            : 'დაფის გაშლა მთლიან ეკრანზე (Fullscreen)'
                        }
                        aria-label="მთლიან ეკრანზე გაშლა"
                      >
                        <AxialRotatingSphereCanvas accentColor="#F59E0B" idx={13} />
                        <AnimatedGlobeIconWrapper duration={5.6}>
                          {isDafMobileFullscreen ? (
                            <Minimize2 className="w-4 h-4 stroke-[2.25] shrink-0" />
                          ) : (
                            <Maximize2 className="w-4 h-4 stroke-[2.25] shrink-0" />
                          )}
                        </AnimatedGlobeIconWrapper>
                      </button>

                      {/* Active-Field Collapse / Expand */}
                      {globalFocusedPane && (
                        <>
                          <button
                            type="button"
                            data-raw-btn="true"
                            data-flat-btn="true"
                            tabIndex={isDockCollapsed && !isGlobalBottomSheetOpen ? -1 : 0}
                            onClick={() =>
                              window.dispatchEvent(
                                new CustomEvent('global-daf-pane-action', {
                                  detail: { paneId: globalFocusedPane.paneId, action: 'minimize' },
                                })
                              )
                            }
                            className={`crystal-orb relative overflow-hidden w-[34px] h-[34px] sm:w-[38px] sm:h-[38px] rounded-full flex items-center justify-center cursor-pointer transition-all shrink-0 active:scale-95 ${
                              globalFocusedPane.isMinimized ? 'ring-2 ring-amber-300/80' : ''
                            }`}
                            title={
                              globalFocusedPane.isMinimized
                                ? `${globalFocusedPane.titleKa} — ჩაკეცილი ველის აღდგენა`
                                : `${globalFocusedPane.titleKa} — ამ ველის ჩაკეცვა (Minimize)`
                            }
                            aria-label="ველის ჩაკეცვა"
                          >
                            <AxialRotatingSphereCanvas accentColor="#F59E0B" idx={14} />
                            <AnimatedGlobeIconWrapper duration={5.2}>
                              <Minus className="w-4 h-4 stroke-[2.5]" />
                            </AnimatedGlobeIconWrapper>
                            <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-amber-400 z-20" />
                          </button>
                          <button
                            type="button"
                            data-raw-btn="true"
                            data-flat-btn="true"
                            tabIndex={isDockCollapsed && !isGlobalBottomSheetOpen ? -1 : 0}
                            onClick={() =>
                              window.dispatchEvent(
                                new CustomEvent('global-daf-pane-action', {
                                  detail: { paneId: globalFocusedPane.paneId, action: 'maximize' },
                                })
                              )
                            }
                            className="crystal-orb relative overflow-hidden w-[34px] h-[34px] sm:w-[38px] sm:h-[38px] rounded-full flex items-center justify-center cursor-pointer transition-all shrink-0 shadow-xs active:scale-95"
                            title={`${globalFocusedPane.titleKa} — ამ ველის გაშლა (Expand)`}
                            aria-label="ველის გაშლა"
                          >
                            <AxialRotatingSphereCanvas accentColor="#F59E0B" idx={15} />
                            <AnimatedGlobeIconWrapper duration={5.2}>
                              <Square className="w-3.5 h-3.5 stroke-[2.2]" />
                            </AnimatedGlobeIconWrapper>
                            <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-amber-400 z-20" />
                          </button>
                        </>
                      )}

                      {/* Fast Voice Search */}
                      <button
                        type="button"
                        data-raw-btn="true"
                        data-flat-btn="true"
                        tabIndex={isDockCollapsed && !isGlobalBottomSheetOpen ? -1 : 0}
                        onClick={handleToggleRealtimeVoiceSearch}
                        className={`crystal-orb relative overflow-hidden w-[34px] h-[34px] sm:w-[38px] sm:h-[38px] rounded-full flex items-center justify-center cursor-pointer transition-all shrink-0 shadow-xs active:scale-95 ${
                          isRealtimeVoiceActive ? 'ring-2 ring-rose-400/90 animate-pulse' : ''
                        }`}
                        title={
                          isRealtimeVoiceActive
                            ? 'ქართული ხმოვანი ჩაწერის შეჩერება (Ctrl+Shift+S)'
                            : 'ქართული ხმოვანი ძიება დაფზე (Ctrl+Shift+S)'
                        }
                        aria-label="ქართული ხმოვანი ძიება"
                      >
                        <AxialRotatingSphereCanvas accentColor={isRealtimeVoiceActive ? '#FB7185' : '#F59E0B'} idx={16} />
                        <AnimatedGlobeIconWrapper duration={5}>
                          <Mic className="w-4 h-4 shrink-0" />
                        </AnimatedGlobeIconWrapper>
                      </button>

                      {/* AI Analysis */}
                      <button
                        type="button"
                        data-raw-btn="true"
                        data-flat-btn="true"
                        tabIndex={isDockCollapsed && !isGlobalBottomSheetOpen ? -1 : 0}
                        onClick={() => setVoiceAiModalState({ isOpen: true, initialTab: 'ai' })}
                        className="crystal-orb relative overflow-hidden w-[34px] h-[34px] sm:w-[38px] sm:h-[38px] rounded-full flex items-center justify-center cursor-pointer transition-all shrink-0 shadow-xs active:scale-95"
                        title="AI ანალიზი და ჭკვიანი ძიება"
                        aria-label="AI ანალიზი"
                      >
                        <AxialRotatingSphereCanvas accentColor="#F59E0B" idx={17} />
                        <AnimatedGlobeIconWrapper duration={5.5}>
                          <Sparkles className="w-4 h-4 shrink-0" />
                        </AnimatedGlobeIconWrapper>
                      </button>

                      {/* Shas Search */}
                      <button
                        type="button"
                        data-raw-btn="true"
                        data-flat-btn="true"
                        tabIndex={isDockCollapsed && !isGlobalBottomSheetOpen ? -1 : 0}
                        onClick={() => window.dispatchEvent(new CustomEvent('talmud-open-shas-search'))}
                        className="crystal-orb relative overflow-hidden w-[34px] h-[34px] sm:w-[38px] sm:h-[38px] rounded-full flex items-center justify-center cursor-pointer transition-all shrink-0 shadow-xs active:scale-95"
                        title="მთელ შასში ძიება — მიშნა, გემარა, რაში, თოსაფოთი (Ctrl+Shift+F)"
                        aria-label="მთელ შასში ძიება"
                      >
                        <AxialRotatingSphereCanvas accentColor="#F59E0B" idx={18} />
                        <AnimatedGlobeIconWrapper duration={5.7}>
                          <Search className="w-4 h-4 shrink-0" />
                        </AnimatedGlobeIconWrapper>
                      </button>

                      {activeRealm === 'talmud' && (
                        <>
                          <button
                            type="button"
                            data-raw-btn="true"
                            data-flat-btn="true"
                            tabIndex={isDockCollapsed && !isGlobalBottomSheetOpen ? -1 : 0}
                            aria-pressed={isAudioSyncOpen}
                            onClick={() => window.dispatchEvent(new CustomEvent('talmud-toggle-audio-sync'))}
                            className={`h-[34px] sm:h-[38px] pl-1 pr-2.5 rounded-full border flex items-center justify-center gap-1.5 cursor-pointer transition-all shrink-0 shadow-xs active:scale-95 ${
                              isAudioSyncOpen
                                ? 'bg-amber-500/95 text-stone-950 font-black border-amber-300 ring-1 ring-amber-300/60'
                                : 'bg-[#0B224B]/90 hover:bg-[#13336A] text-sky-100 border-sky-400/35'
                            }`}
                            title="აუდიო სინქი — აუდიო გაკვეთილის სინქრონიზაცია დაფის ტექსტთან"
                            aria-label="აუდიო სინქი"
                          >
                            <span
                              aria-hidden="true"
                              className="crystal-orb relative overflow-hidden w-6 h-6 sm:w-[26px] sm:h-[26px] rounded-full inline-flex items-center justify-center shrink-0"
                            >
                              <AxialRotatingSphereCanvas accentColor="#F59E0B" idx={19} />
                              <AnimatedGlobeIconWrapper duration={5.4}>
                                <Headphones className="w-3.5 h-3.5 shrink-0" />
                              </AnimatedGlobeIconWrapper>
                            </span>
                            <span className="text-[11px] font-bold whitespace-nowrap">აუდიო სინქი</span>
                          </button>

                          <button
                            type="button"
                            data-raw-btn="true"
                            data-flat-btn="true"
                            tabIndex={isDockCollapsed && !isGlobalBottomSheetOpen ? -1 : 0}
                            aria-pressed={isGazeHudOpen}
                            onClick={() => window.dispatchEvent(new CustomEvent('talmud-toggle-gaze-hud'))}
                            className={`h-[34px] sm:h-[38px] pl-1 pr-2.5 rounded-full border flex items-center justify-center gap-1.5 cursor-pointer transition-all shrink-0 shadow-xs active:scale-95 ${
                              isGazeHudOpen
                                ? 'bg-amber-500/95 text-stone-950 font-black border-amber-300 ring-1 ring-amber-300/60'
                                : 'bg-[#0B224B]/90 hover:bg-[#13336A] text-sky-100 border-sky-400/35'
                            }`}
                            title="თვალით ნავიგაცია — თვალის მოძრაობით ინტერაქცია"
                            aria-label="თვალით ნავიგაცია"
                          >
                            <span
                              aria-hidden="true"
                              className="crystal-orb relative overflow-hidden w-6 h-6 sm:w-[26px] sm:h-[26px] rounded-full inline-flex items-center justify-center shrink-0"
                            >
                              <AxialRotatingSphereCanvas accentColor="#F59E0B" idx={20} />
                              <AnimatedGlobeIconWrapper duration={5.6}>
                                <Eye className="w-3.5 h-3.5 shrink-0" />
                              </AnimatedGlobeIconWrapper>
                            </span>
                            <span className="text-[11px] font-bold whitespace-nowrap">თვალით ნავიგაცია</span>
                          </button>

                          <button
                            type="button"
                            data-raw-btn="true"
                            data-flat-btn="true"
                            tabIndex={isDockCollapsed && !isGlobalBottomSheetOpen ? -1 : 0}
                            role="switch"
                            aria-checked={Boolean(settings.enableDhInteractionDimming)}
                            onClick={() => handleToggleSettingFlag('enableDhInteractionDimming')}
                            className={`h-[34px] sm:h-[38px] pl-1 pr-2.5 rounded-full border flex items-center justify-center gap-1.5 cursor-pointer transition-all shrink-0 shadow-xs active:scale-95 ${
                              settings.enableDhInteractionDimming
                                ? 'bg-amber-500/95 text-stone-950 font-black border-amber-300 ring-1 ring-amber-300/60'
                                : 'bg-[#0B224B]/90 hover:bg-[#13336A] text-sky-100 border-sky-400/35'
                            }`}
                            title="რაშისა და თოსაფოთის დიბურ ჰამათხილის ინტერაქცია"
                            aria-label="დიბურ ჰამათხილის ინტერაქცია"
                          >
                            <span
                              aria-hidden="true"
                              className="crystal-orb relative overflow-hidden w-6 h-6 sm:w-[26px] sm:h-[26px] rounded-full inline-flex items-center justify-center shrink-0"
                            >
                              <AxialRotatingSphereCanvas accentColor="#F59E0B" idx={21} />
                              <AnimatedGlobeIconWrapper duration={5.8}>
                                <Eye className="w-3.5 h-3.5 shrink-0" />
                              </AnimatedGlobeIconWrapper>
                            </span>
                            <span className="text-[11px] font-bold whitespace-nowrap">დიბურ ჰამათხილი</span>
                          </button>

                          <button
                            type="button"
                            data-raw-btn="true"
                            data-flat-btn="true"
                            tabIndex={isDockCollapsed && !isGlobalBottomSheetOpen ? -1 : 0}
                            role="switch"
                            aria-checked={Boolean(settings.enableInPlaceCommentaryPopup)}
                            onClick={() => handleToggleSettingFlag('enableInPlaceCommentaryPopup')}
                            className={`h-[34px] sm:h-[38px] pl-1 pr-2.5 rounded-full border flex items-center justify-center gap-1.5 cursor-pointer transition-all shrink-0 shadow-xs active:scale-95 ${
                              settings.enableInPlaceCommentaryPopup
                                ? 'bg-sky-500 text-white font-black border-cyan-300 ring-1 ring-cyan-300/60'
                                : 'bg-[#0B224B]/90 hover:bg-[#13336A] text-sky-100 border-sky-400/35'
                            }`}
                            title="კომენტარის ადგილზე ფანჯარა (გადასვლის გარეშე რაში/თოსაფოთი/ნიშნულები)"
                            aria-label="ადგილზე ფანჯარა"
                          >
                            <span
                              aria-hidden="true"
                              className="crystal-orb relative overflow-hidden w-6 h-6 sm:w-[26px] sm:h-[26px] rounded-full inline-flex items-center justify-center shrink-0"
                            >
                              <AxialRotatingSphereCanvas accentColor="#38BDF8" idx={22} />
                              <AnimatedGlobeIconWrapper duration={6}>
                                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                              </AnimatedGlobeIconWrapper>
                            </span>
                            <span className="text-[11px] font-bold whitespace-nowrap">ადგილზე ფანჯარა</span>
                          </button>
                        </>
                      )}

                      {/* Expandable Bottom Drawer / Realms Trigger */}
                      <button
                        type="button"
                        data-raw-btn="true"
                        data-flat-btn="true"
                        tabIndex={isDockCollapsed && !isGlobalBottomSheetOpen ? -1 : 0}
                        aria-expanded={isGlobalBottomSheetOpen}
                        onClick={() => setIsGlobalBottomSheetOpen((v) => !v)}
                        className={`h-[34px] sm:h-[38px] pl-1 pr-2.5 rounded-full border flex items-center justify-center gap-1.5 cursor-pointer transition-all shrink-0 shadow-xs active:scale-95 ${
                          isGlobalBottomSheetOpen
                            ? 'bg-cyan-500 text-slate-950 font-black border-cyan-300'
                            : 'bg-[#0B224B]/90 hover:bg-[#13336A] text-cyan-200 border-cyan-400/40'
                        }`}
                        title="სრული პანელი — ძიება, სეფარია და წმინდა წიგნები"
                        aria-label="სრული პანელი"
                      >
                        <span
                          aria-hidden="true"
                          className="crystal-orb relative overflow-hidden w-6 h-6 sm:w-[26px] sm:h-[26px] rounded-full inline-flex items-center justify-center shrink-0"
                        >
                          <AxialRotatingSphereCanvas accentColor="#22D3EE" idx={23} />
                          <AnimatedGlobeIconWrapper duration={5.5}>
                            <Layers className="w-3.5 h-3.5 shrink-0" />
                          </AnimatedGlobeIconWrapper>
                        </span>
                        <span className="text-[11px] font-bold whitespace-nowrap">მეტი</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* RIGHT SPACER PRESERVING GROOVE WIDTH FOR NEXT PAGE SPHERE */}
                <div
                  aria-hidden="true"
                  style={{ width: `${talmudNavGeo.socketD}px`, height: `${talmudNavGeo.socketD}px` }}
                  className="shrink-0 pointer-events-none"
                />
              </div>
            </div>
          </motion.nav>
        </>
      )}

      {/* FLOATING 3D CRYSTAL-TROUGH COPY / EXPLAIN WINDOW (Viewport-clamped with dynamic above/below flip) */}
      <AnimatePresence>
        {selectedTarget &&
          wordExplainStage === 'marked' &&
          !hasPdfSelectionCapsule &&
          (() => {
            const floatW = Math.min(324, Math.max(240, floatingViewportSize.w - 24));
            const floatH = 92;
            const pos = clampFloatingWindowToViewport({
              anchorRect: selectedTarget.rect,
              windowWidth: floatW,
              windowHeight: floatH,
              viewportW: floatingViewportSize.w,
              viewportH: floatingViewportSize.h,
            });
            return (
              <motion.div
                key="floating-copy-explain-crystal"
                data-floating-copy-explain="true"
                initial={{
                  opacity: 0,
                  scale: 0.94,
                  y: pos.placement === 'above' ? 8 : -8,
                }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{
                  opacity: 0,
                  scale: 0.95,
                  y: pos.placement === 'above' ? 6 : -6,
                }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  position: 'fixed',
                  left: `${pos.left}px`,
                  top: `${pos.top}px`,
                  width: `${floatW}px`,
                  zIndex: 318,
                  maxWidth: 'calc(100vw - 24px)',
                }}
                className="pointer-events-auto crystal-selection-capsule px-2.5 pt-2 pb-2 select-none"
                onClick={(e) => e.stopPropagation()}
              >
                <span
                  aria-hidden="true"
                  data-placement={pos.placement}
                  style={{
                    left: `${pos.arrowLeft}px`,
                    ...(pos.placement === 'above' ? { bottom: '-6px' } : { top: '-6px' }),
                  }}
                  className="crystal-selection-caret"
                />

                <div className="px-1.5 pb-1.5 flex items-center justify-between gap-2 min-w-0">
                  <div
                    className="flex-1 min-w-0 overflow-hidden text-ellipsis whitespace-nowrap"
                    dir="rtl"
                  >
                    <span className="crystal-selection-meta-he text-[14px] font-bold text-amber-800 dark:text-amber-200">
                      {selectedTarget.word}
                    </span>
                  </div>
                  <span className="shrink-0 text-[10.5px] font-extrabold opacity-75 whitespace-nowrap">
                    {selectedTarget.sentence.source === 'rashi'
                      ? 'რაში'
                      : selectedTarget.sentence.source === 'tosafot'
                        ? 'თოსაფოთი'
                        : selectedTarget.sentence.source === 'mishnah'
                          ? 'მიშნა'
                          : 'მონიშნული'}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 min-w-0">
                  <div className="crystal-selection-trough flex-1 min-w-0 flex items-center gap-1.5">
                    <button
                      type="button"
                      data-raw-btn="true"
                      onClick={(e) => {
                        e.stopPropagation();
                        const text = (selectedTarget.word || '').trim();
                        if (text && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
                          navigator.clipboard.writeText(text).catch(() => {});
                        }
                        setCopiedFloatingSelection(true);
                        window.setTimeout(() => setCopiedFloatingSelection(false), 1600);
                      }}
                      className="crystal-selection-action-pill flex-1 justify-center cursor-pointer"
                      title="მონიშნული ტექსტის კოპირება"
                    >
                      <span
                        className="crystal-selection-orb-badge"
                        data-tone={copiedFloatingSelection ? 'emerald' : 'amber'}
                      >
                        {copiedFloatingSelection ? (
                          <Check className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 shrink-0" />
                        )}
                      </span>
                      <span>{copiedFloatingSelection ? 'დაკოპირდა' : 'კოპირება'}</span>
                    </button>

                    <button
                      type="button"
                      data-raw-btn="true"
                      onClick={(e) => {
                        e.stopPropagation();
                        setWordExplainStage('note');
                      }}
                      className="crystal-selection-action-pill flex-1 justify-center cursor-pointer"
                      title="სიტყვისა და კონტექსტის ახსნა"
                    >
                      <span className="crystal-selection-orb-badge" data-tone="sky">
                        <BookOpen className="w-3.5 h-3.5 shrink-0" />
                      </span>
                      <span>ახსნა</span>
                    </button>
                  </div>

                  <div className="crystal-selection-close-socket">
                    <button
                      type="button"
                      data-raw-btn="true"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedTarget(null);
                        setWordExplainStage('none');
                      }}
                      title="დახურვა"
                      className="crystal-selection-close-btn cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })()}
      </AnimatePresence>

      {/* WORD & SENTENCE INTERACTIVE POPOVER (Stage 2: Compact Note Window -> Stage 3: Deep Explanation Screen) */}
      <AnimatePresence>
        {selectedTarget && (wordExplainStage === 'note' || wordExplainStage === 'deep') && (
          <WordSentencePopover
            key={`word-sentence-popover-${wordExplainStage}`}
            target={selectedTarget}
            analysis={analysisResult}
            loading={analysisLoading}
            activeMode={activeMode}
            onSelectMode={handleSelectMode}
            onSelectWord={(word, sentence, rect) =>
              handleSelectWordOrSentence(word, sentence, rect, activeMode)
            }
            onClose={() => {
              setSelectedTarget(null);
              setWordExplainStage('none');
            }}
            onAddNote={handleAddNote}
            allCommentaries={dafData.allCommentaries}
            isDark={isDark}
            uiLang={uiLang}
            stage={wordExplainStage === 'note' ? 'note' : 'deep'}
            onOpenDeepStudy={(mode) => {
              if (mode) handleSelectMode(mode);
              setWordExplainStage('deep');
            }}
            onBackToNote={() => setWordExplainStage('note')}
          />
        )}
      </AnimatePresence>

      {/* SETTINGS MODAL (Font Size + Recently Viewed + 7 Languages + 4 Themes + Nikud) */}
      <SettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        dafFontSizeScale={dafFontSizeScale}
        onChangeDafFontSizeScale={handleChangeDafFontSizeScale}
        showAboveDaf={showAboveDaf}
        onToggleAboveDaf={(val) => setShowAboveDaf(val)}
        showBelowDaf={showBelowDaf}
        onToggleBelowDaf={(val) => setShowBelowDaf(val)}
        theme={theme}
        onToggleTheme={cycleNextTheme}
        onSelectTheme={(nextTheme) => setTheme(nextTheme)}
        isDark={isDark}
        recentlyViewedDapim={recentlyViewedDapim}
        onSelectRecentDaf={(tractateId, dafId) => {
          handleNavigateFromVoiceOrAi(tractateId, dafId);
        }}
      />

      {/* EXPORT PROJECT & DOWNLOADS MODAL */}
      <ExportProjectModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        isDark={isDark}
      />

      {/* VOICE & AI NAVIGATION MODAL */}
      <VoiceAndAiNavModal
        isOpen={voiceAiModalState.isOpen}
        initialTab={voiceAiModalState.initialTab}
        onClose={() => setVoiceAiModalState((prev) => ({ ...prev, isOpen: false }))}
        onNavigateToDaf={handleNavigateFromVoiceOrAi}
        onNavigateFromShas={handleNavigateFromShasSearch}
        onNavigateToRealm={(realmId, bookId, chapter, highlightQuery) => {
          setSearchHighlightQuery(highlightQuery ? highlightQuery.trim() : '');
          handleNavigateRealmOrTalmud(realmId as SacredRealmId, bookId, chapter);
        }}
        onPrevAmud={() => handlePrevAmud(true)}
        onNextAmud={() => handleNextAmud(true)}
        currentDafData={dafData}
        isDark={isDark}
      />

      {/* FULL OFFLINE TRACTATE PACK DOWNLOADER & WORKBOX CACHE MODAL */}
      <AnimatePresence>
        {isOfflineLibraryModalOpen && (
          <motion.div
            key="offline-library-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: 'easeInOut' }}
            onClick={() => setIsOfflineLibraryModalOpen(false)}
            className="fixed inset-0 z-[140] bg-black/70 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
          >
            <motion.div
              key="offline-library-modal-content"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-3xl border-2 p-4 sm:p-6 shadow-2xl ${
                isDark
                  ? 'bg-[#1D140E] border-[#C49A6C]/55 text-[#FAF5EB]'
                  : 'bg-[#EDE0C8] border-[#6B4226] text-[#21150B]'
              }`}
            >
              <div className="flex items-center justify-between gap-3 pb-3 mb-4 border-b border-[#8C6239]/35">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-[#6B4226] text-[#FAF5EB] border border-[#C49A6C]/60">
                    <HardDrive className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold font-serif-ka">
                      სრული ოფლაინ ბიბლიოთეკა • Full Offline Tractate Pack Downloader
                    </h3>
                    <p className="text-[11px] opacity-80">
                      Workbox Service Worker + IndexedDB • წაიკითხეთ ნანახი და ჩამოტვირთული დაფები ინტერნეტის გარეშე
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsOfflineLibraryModalOpen(false)}
                  className="p-2 rounded-xl border border-[#C49A6C]/40 hover:bg-[#6B4226]/30 transition-colors cursor-pointer"
                  title="დახურვა"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <OfflineLibraryPanel
                currentDafData={dafData}
                isDark={isDark}
                onNavigateToDaf={(tractateId, dafId) => {
                  handleNavigateFromVoiceOrAi(tractateId, dafId);
                  setIsOfflineLibraryModalOpen(false);
                }}
                onCloseModal={() => setIsOfflineLibraryModalOpen(false)}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <MishnahMapModal
        open={isMishnahMapOpen}
        onClose={() => setIsMishnahMapOpen(false)}
        onOpenGuide={() => { setIsMishnahMapOpen(false); setIsMishnahGuideOpen(true); }}
        data={mishnahChapter}
        tractateNameKa={currentTractate.nameKa}
        dafId={selectedDafId}
        mishnahPct={mishnahPct}
      />
      <MishnahGuideModal
        open={isMishnahGuideOpen}
        onClose={() => setIsMishnahGuideOpen(false)}
        data={mishnahChapter}
        tractateNameKa={currentTractate.nameKa}
        tractateNameHe={currentTractate.nameHe}
        dafId={selectedDafId}
      />

      {/* 4-COLUMN CASCADING MISHNAH & TALMUD SELECTOR MODAL (EXACT SPEC MATCH) */}
      <CascadingTalmudMishnahSelectorModal
        isOpen={isCascadingSelectorOpen}
        onClose={() => setIsCascadingSelectorOpen(false)}
        initialSederId={currentTractate?.sederId || 'moed'}
        initialTractateId={dafData?.tractateId || selectedTractateId}
        initialDafId={dafData?.dafId || selectedDafId}
        initialChapter={1}
        initialMishnah={1}
        isDark={isDark}
        theme={theme}
        recentlyViewedDapim={recentlyViewedDapim}
        onClearHistory={() => {
          setRecentlyViewedDapim([]);
          localStorage.removeItem('talmud_recently_viewed_v1');
        }}
        onSelectDaf={(trId, dafId) => {
          if (activeRealm !== 'talmud') setActiveRealm('talmud');
          setSelectedTractateId(trId);
          setSelectedDafId(dafId);
        }}
        onSelectMishnah={(trId, chapter, mishnah) => {
          if (activeRealm !== 'talmud') setActiveRealm('talmud');
          setSelectedTractateId(trId);
          const tr = TRACTATES.find((t) => t.id === trId);
          const totalCh = tr?.chapters || 5;
          const lastD = tr?.lastDaf || 64;
          const targetDafNum = Math.min(
            lastD,
            Math.max(2, Math.round((chapter / totalCh) * (lastD - 2) + 2))
          );
          setSelectedDafId(`${targetDafNum}a`);
          setHighlightedSentenceId(`${trId}-init-m1`);
        }}
      />

      {/* CRYSTAL MOUSE JOYSTICK & SMART LINE/SCREEN CONTROLLER */}
      <CrystalMouseJoystick
        isDark={isDark}
        onPrevDaf={() => {
          if (activeRealm === 'talmud') {
            handlePrevAmud(true);
          } else {
            window.dispatchEvent(new CustomEvent('global-page-prev'));
          }
        }}
        onNextDaf={() => {
          if (activeRealm === 'talmud') {
            handleNextAmud(true);
          } else {
            window.dispatchEvent(new CustomEvent('global-page-next'));
          }
        }}
        onAdjustFontScale={(delta) =>
          setDafFontSizeScale((prev) => Math.max(70, Math.min(160, prev + delta)))
        }
        externalOpen={isJoystickOpen}
        onToggleExternalOpen={() => setIsJoystickOpen((v) => !v)}
      />

      {/* SUBTLE CELEBRATORY CONFETTI ANIMATION WHEN A DAF IS MARKED COMPLETED */}
      <DafCompletionConfetti />

      {/* FULL SHAS-WIDE TEXT SEARCH MODAL (MISHNAH · GEMARA · RASHI · TOSAFOT) */}
      <ShasSearchModal
        currentDafData={dafData}
        isDark={isDark}
        onJumpToResult={handleNavigateFromShasSearch}
      />
    </div>
  );
}

export default App;
