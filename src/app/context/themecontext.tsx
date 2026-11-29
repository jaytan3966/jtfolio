'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';

type ThemeContextType = {
  isDarkMode: boolean;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const STORAGE_KEY = 'theme';

/*
 * The inline script in layout.tsx sets <html data-theme> before first paint.
 * This provider only mirrors that attribute into React state and writes it
 * back (plus localStorage) when the visitor toggles.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [isDarkMode, setIsDarkMode] = useState(true);

  useEffect(() => {
    setIsDarkMode(document.documentElement.dataset.theme !== 'light');
  }, []);

  const toggleTheme = useCallback(() => {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    const apply = () => {
      document.documentElement.dataset.theme = next;
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // storage can be unavailable (private mode); the toggle still works for this visit
      }
      // Flushed synchronously so the "after" snapshot already has the new theme.
      flushSync(() => setIsDarkMode(next === 'dark'));
    };

    // Crossfade the whole page where the browser supports View Transitions,
    // unless the visitor prefers reduced motion.
    type Transition = { ready: Promise<void>; finished: Promise<void> };
    const doc = document as Document & { startViewTransition?: (cb: () => void) => Transition };
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (doc.startViewTransition && !reduce) {
      const t = doc.startViewTransition(apply);
      // Toggling again mid-fade skips the first fade (the theme still applies);
      // that rejection is expected, so don't let it surface as an error.
      t.ready.catch(() => {});
      t.finished.catch(() => {});
    } else {
      apply();
    }
  }, []);

  return (
    <ThemeContext.Provider value={{ isDarkMode, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
