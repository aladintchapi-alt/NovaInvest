import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Globe } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { translate } from '../i18n/translations.js';
import { LANGUAGE_STORAGE_KEY, LanguageContext } from './languageContext.js';

export function LanguageProvider({ children }) {
  const prefersReducedMotion = useReducedMotion();
  const [lang, setLang] = useState(() => {
    try {
      const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
      return saved === 'en' ? 'en' : 'fr';
    } catch {
      return 'fr';
    }
  });
  const [switchingTarget, setSwitchingTarget] = useState(null);
  const swapTimerRef = useRef(null);
  const finishTimerRef = useRef(null);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    return () => {
      if (swapTimerRef.current) clearTimeout(swapTimerRef.current);
      if (finishTimerRef.current) clearTimeout(finishTimerRef.current);
    };
  }, []);

  const setLanguage = useCallback(
    (nextLang) => {
      const target = nextLang === 'en' ? 'en' : 'fr';
      if (target === lang || switchingTarget) return;

      const persist = () => {
        setLang(target);
        try {
          localStorage.setItem(LANGUAGE_STORAGE_KEY, target);
        } catch {
          // Ignore storage quota errors
        }
      };

      if (prefersReducedMotion) {
        persist();
        return;
      }

      if (swapTimerRef.current) clearTimeout(swapTimerRef.current);
      if (finishTimerRef.current) clearTimeout(finishTimerRef.current);

      setSwitchingTarget(target);
      swapTimerRef.current = setTimeout(() => {
        persist();
      }, 135);
      finishTimerRef.current = setTimeout(() => {
        setSwitchingTarget(null);
      }, 360);
    },
    [lang, prefersReducedMotion, switchingTarget],
  );

  const toggleLanguage = useCallback(() => {
    setLanguage(lang === 'fr' ? 'en' : 'fr');
  }, [lang, setLanguage]);

  const t = useCallback((key, vars) => translate(lang, key, vars), [lang]);

  const value = useMemo(
    () => ({
      lang,
      isFrench: lang === 'fr',
      isEnglish: lang === 'en',
      isSwitching: Boolean(switchingTarget),
      setLanguage,
      toggleLanguage,
      t,
    }),
    [lang, switchingTarget, setLanguage, toggleLanguage, t],
  );

  const targetLabel = switchingTarget === 'en' ? 'English' : 'Français';

  return (
    <LanguageContext.Provider value={value}>
      {children}

      {/* Ultra-fast, 60fps language switch overlay */}
      <AnimatePresence>
        {switchingTarget && (
          <motion.div
            key="lang-switch-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none fixed inset-0 z-[100] flex items-center justify-center bg-[var(--bg-canvas)]/65 backdrop-blur-md"
            aria-live="polite"
            aria-busy="true"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -6 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-7 py-6 shadow-2xl flex flex-col items-center gap-3 min-w-[210px]"
            >
              <div className="relative h-14 w-14 flex items-center justify-center">
                <motion.span
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 0.75, ease: 'linear' }}
                  className="absolute inset-0 rounded-full border-[2.5px] border-transparent border-t-emerald-500 border-r-blue-500"
                />
                <div className="h-10 w-10 rounded-full bg-gradient-to-br from-emerald-500/15 to-blue-500/15 border border-[var(--border-subtle)] flex items-center justify-center text-[var(--brand-primary)]">
                  <Globe className="h-5 w-5" />
                </div>
              </div>

              <div className="text-center">
                <p className="font-display text-sm font-bold text-[var(--text-primary)]">
                  {targetLabel}
                </p>
                <p className="text-[11px] font-medium text-[var(--text-secondary)]">
                  {translate(switchingTarget, 'common.switchingTo', { lang: targetLabel })}
                </p>
              </div>

              <div className="h-1 w-28 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                  style={{ transformOrigin: '0% 50%' }}
                  className="h-full w-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-500 to-blue-600"
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </LanguageContext.Provider>
  );
}
