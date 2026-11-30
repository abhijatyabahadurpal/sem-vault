import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type ThemeId = 'emerald' | 'ocean' | 'sunset' | 'rose' | 'forest' | 'slate';
export type Appearance = { theme: ThemeId; dark: boolean; glass: boolean };

const THEMES: { id: ThemeId; name: string; swatch: string; accent: string }[] = [
  { id: 'emerald', name: 'Emerald', swatch: '#16a85f', accent: '#0ea5e9' },
  { id: 'ocean', name: 'Ocean', swatch: '#0ea5e9', accent: '#6366f1' },
  { id: 'sunset', name: 'Sunset', swatch: '#f97316', accent: '#f43f5e' },
  { id: 'rose', name: 'Rose', swatch: '#f43f5e', accent: '#8b5cf6' },
  { id: 'forest', name: 'Forest', swatch: '#84cc16', accent: '#14b8a6' },
  { id: 'slate', name: 'Slate', swatch: '#64748b', accent: '#38bdf8' },
];

type AppearanceContextValue = Appearance & {
  themes: typeof THEMES;
  setTheme: (id: ThemeId) => void;
  toggleDark: () => void;
  setDark: (value: boolean) => void;
  toggleGlass: () => void;
};

const AppearanceContext = createContext<AppearanceContextValue | null>(null);

const STORAGE_KEY = 'semvault-appearance';

function readStored(): Partial<Appearance> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Partial<Appearance>) : {};
  } catch {
    return {};
  }
}

function applyToDocument({ theme, dark, glass }: Appearance) {
  document.documentElement.setAttribute('data-theme', theme);
  document.documentElement.classList.toggle('dark', dark);
  document.documentElement.classList.toggle('glass-off', !glass);
}

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const stored = useMemo(readStored, []);
  const [theme, setThemeState] = useState<ThemeId>(stored.theme ?? 'emerald');
  const [dark, setDark] = useState<boolean>(stored.dark ?? false);
  const [glass, setGlass] = useState<boolean>(stored.glass ?? true);

  const appearance = useMemo(() => ({ theme, dark, glass }), [theme, dark, glass]);

  useEffect(() => {
    applyToDocument(appearance);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(appearance));
    } catch {
      /* ignore quota */
    }
  }, [appearance]);

  const setTheme = useCallback((id: ThemeId) => setThemeState(id), []);
  const toggleDark = useCallback(() => setDark((v) => !v), []);
  const toggleGlass = useCallback(() => setGlass((v) => !v), []);

  const value = useMemo<AppearanceContextValue>(
    () => ({ ...appearance, themes: THEMES, setTheme, toggleDark, setDark, toggleGlass }),
    [appearance, setTheme, toggleDark, toggleGlass],
  );

  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>;
}

export function useAppearance() {
  const ctx = useContext(AppearanceContext);
  if (!ctx) throw new Error('useAppearance must be used inside AppearanceProvider');
  return ctx;
}
