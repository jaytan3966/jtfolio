'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';

/** Dark and Light are the site's own; the rest recolor the page in a company's palette. */
export const THEMES = ['dark', 'light', 'stripe', 'visa', 'unwrap'] as const;
export type Theme = (typeof THEMES)[number];

export const THEME_LABELS: Record<Theme, string> = {
  dark: 'Dark',
  light: 'Light',
  stripe: 'Stripe',
  visa: 'Visa',
  unwrap: 'Unwrap',
};

const STORAGE_KEY = 'theme';

export function isTheme(value: unknown): value is Theme {
  return typeof value === 'string' && (THEMES as readonly string[]).includes(value);
}

type ThemeContextType = {
  theme: Theme;
  setTheme: (next: Theme) => void;
  /** True for modes with dark surfaces (Dark and Visa). */
  isDarkMode: boolean;
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

/*
 * The inline script in layout.tsx sets <html data-theme> before first paint.
 * This provider mirrors that attribute into React state and writes it back
 * (plus localStorage) when the visitor picks a theme.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>('dark');

  useEffect(() => {
    const current = document.documentElement.dataset.theme;
    if (isTheme(current)) setThemeState(current);
  }, []);

  const setTheme = useCallback((next: Theme) => {
    if (document.documentElement.dataset.theme === next) return;
    const apply = () => {
      document.documentElement.dataset.theme = next;
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // storage can be unavailable (private mode); the choice still applies for this visit
      }
      // Flushed synchronously so the "after" snapshot already has the new theme.
      flushSync(() => setThemeState(next));
    };

    // Crossfade the whole page where the browser supports View Transitions,
    // unless the visitor prefers reduced motion.
    type Transition = { ready: Promise<void>; finished: Promise<void> };
    const doc = document as Document & { startViewTransition?: (cb: () => void) => Transition };
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (doc.startViewTransition && !reduce) {
      const t = doc.startViewTransition(apply);
      // Switching again mid-fade skips the first fade (the theme still applies);
      // that rejection is expected, so don't let it surface as an error.
      t.ready.catch(() => {});
      t.finished.catch(() => {});
    } else {
      apply();
    }
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, isDarkMode: theme === 'dark' || theme === 'visa' }}>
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
