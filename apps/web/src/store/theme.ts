import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ThemeMode = 'light' | 'dark' | 'system';

interface ThemeState {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
}

export const useTheme = create<ThemeState>()(
  persist(
    (set) => ({
      mode: 'system',
      setMode: (mode) => set({ mode }),
    }),
    { name: 'sportklub.theme' },
  ),
);

const media = () => window.matchMedia('(prefers-color-scheme: dark)');

function resolve(mode: ThemeMode): 'light' | 'dark' {
  return mode === 'system' ? (media().matches ? 'dark' : 'light') : mode;
}

/** Mavzuni <html> ga qo'llaydi va tizim sozlamasi o'zgarishini kuzatadi. Haqiqiy (resolved) mavzuni qaytaradi. */
export function useApplyTheme(): 'light' | 'dark' {
  const mode = useTheme((s) => s.mode);
  const [resolved, setResolved] = useState(() => resolve(mode));

  useEffect(() => {
    const apply = () => {
      const r = resolve(mode);
      document.documentElement.classList.toggle('dark', r === 'dark');
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', r === 'dark' ? '#080c13' : '#f3f5f9');
      setResolved(r);
    };
    apply();
    if (mode !== 'system') return;
    const m = media();
    m.addEventListener('change', apply);
    return () => m.removeEventListener('change', apply);
  }, [mode]);

  return resolved;
}

/** Diagrammalar uchun: hozirgi mavzu qorong'imi */
export function useIsDark(): boolean {
  const mode = useTheme((s) => s.mode);
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  useEffect(() => {
    const obs = new MutationObserver(() => setDark(document.documentElement.classList.contains('dark')));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    setDark(document.documentElement.classList.contains('dark'));
    return () => obs.disconnect();
  }, [mode]);
  return dark;
}
