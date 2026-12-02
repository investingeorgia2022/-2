// @ts-nocheck
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { BookOpen, X } from 'lucide-react';
import type { DafPageData } from '../types/talmud';
import type { ShasJumpOptions, ShasSearchResultItem } from '../types/shasSearch';
import { ShasSearchWorkspace } from './ShasSearchWorkspace';

export interface ShasSearchModalProps {
  currentDafData?: DafPageData | null;
  isDark: boolean;
  onJumpToResult: (item: ShasSearchResultItem, options?: ShasJumpOptions) => void;
}

export const ShasSearchModal: React.FC<ShasSearchModalProps> = ({
  currentDafData,
  isDark,
  onJumpToResult,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [initialQuery, setInitialQuery] = useState('');
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const onOpenEvent = (e: Event) => {
      const detail = (e as CustomEvent<{ query?: string }>).detail;
      if (detail?.query && typeof detail.query === 'string') {
        setInitialQuery(detail.query);
      }
      setIsOpen(true);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      } else if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };

    window.addEventListener('talmud-open-shas-search', onOpenEvent);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('talmud-open-shas-search', onOpenEvent);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="shas-search-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.16, ease: 'easeOut' }}
          onClick={() => setIsOpen(false)}
          className={`${
            isDark ? 'dark ' : ''
          }fixed inset-0 z-[430] flex items-end sm:items-center justify-center bg-black/65 p-0 sm:p-4 backdrop-blur-xs`}
        >
          <motion.div
            key="shas-search-modal-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="მთელ შასში ტექსტის ძიება"
            data-crystal-shas-search="true"
            data-crystal-dark={isDark ? 'true' : 'false'}
            initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 14, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.99 }}
            transition={{ duration: reduceMotion ? 0 : 0.18, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="crystal-window-shell w-full max-w-5xl h-[92dvh] max-h-[92dvh] sm:h-auto sm:max-h-[88dvh] rounded-t-[26px] sm:rounded-[28px] flex flex-col overflow-hidden"
          >
            <header className="crystal-window-header shrink-0 px-3 sm:px-5 pt-1.5 sm:pt-3 pb-2.5">
              <div
                aria-hidden="true"
                className={`sm:hidden w-8 h-1 rounded-full mx-auto mb-1.5 ${
                  isDark ? 'bg-sky-200/35' : 'bg-[#0F294A]/20'
                }`}
              />
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="crystal-corner-orb w-9 h-9 shrink-0"
                    data-tone={isDark ? 'amber' : 'sky'}
                    aria-hidden="true"
                  >
                    <BookOpen className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <h2
                      className={`truncate text-sm sm:text-base font-black tracking-tight ${
                        isDark ? 'text-slate-100' : 'text-[#0F294A]'
                      }`}
                    >
                      მთელ შასში ძიება
                      <span className="hidden sm:inline opacity-75 font-serif font-bold">
                        {' '}
                        · חיפוש בכל הש״ס
                      </span>
                    </h2>
                    <p
                      className={`truncate text-[11px] font-medium ${
                        isDark ? 'text-sky-200/75' : 'text-[#0F294A]/70'
                      }`}
                    >
                      37 ტრაქტატი · 2,711 დაფი · მიშნა, გემარა, რაში, თოსაფოთი
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  data-raw-btn="true"
                  data-tone="rose"
                  aria-label="დახურვა"
                  onClick={() => setIsOpen(false)}
                  className="crystal-corner-orb w-9 h-9 shrink-0 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </header>

            <div className="flex-1 min-h-0 flex flex-col overflow-hidden p-3 sm:p-5">
              <ShasSearchWorkspace
                currentDafData={currentDafData}
                isDark={isDark}
                initialQuery={initialQuery}
                pinnedSearchBar
                onJumpToResult={(item, opts) => {
                  setIsOpen(false);
                  onJumpToResult(item, opts);
                }}
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
