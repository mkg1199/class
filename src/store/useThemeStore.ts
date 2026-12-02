import { create } from 'zustand';

export interface AppTheme {
  id: string;
  name: string;
  primary: string;
  primaryDark: string;
  accent: string;
  accentText: string;
  bg: string;
}

export const APP_THEMES: AppTheme[] = [
  {
    id: 'navy_gold',
    name: 'Oxford Navy & Gold',
    primary: '#14213D',
    primaryDark: '#0A1220',
    accent: '#C88A35',
    accentText: '#E0A96D',
    bg: '#F8F7F4'
  },
  {
    id: 'royal_blue',
    name: 'Royal Blue',
    primary: '#1E3A8A',
    primaryDark: '#172554',
    accent: '#2855E8',
    accentText: '#93C5FD',
    bg: '#F5F7FB'
  },
  {
    id: 'emerald_green',
    name: 'Emerald Green',
    primary: '#064E3B',
    primaryDark: '#022C22',
    accent: '#16A36A',
    accentText: '#6EE7B7',
    bg: '#F4FBF7'
  },
  {
    id: 'teal_ocean',
    name: 'Teal Ocean',
    primary: '#134E4A',
    primaryDark: '#042F2E',
    accent: '#0D9488',
    accentText: '#5EEAD4',
    bg: '#F3FAF9'
  },
  {
    id: 'royal_purple',
    name: 'Plum & Violet',
    primary: '#4C1D95',
    primaryDark: '#2E1065',
    accent: '#7C3AED',
    accentText: '#C4B5FD',
    bg: '#F8F6FC'
  },
  {
    id: 'charcoal_amber',
    name: 'Charcoal & Amber',
    primary: '#1F2937',
    primaryDark: '#111827',
    accent: '#D97706',
    accentText: '#FCD34D',
    bg: '#F9FAFB'
  }
];

const LS_THEME_KEY = 'webrajya_theme_id';

export function applyThemeToDom(theme: AppTheme) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.style.setProperty('--theme-primary', theme.primary);
  root.style.setProperty('--theme-primary-dark', theme.primaryDark);
  root.style.setProperty('--theme-accent', theme.accent);
  root.style.setProperty('--theme-accent-text', theme.accentText);
  root.style.setProperty('--theme-bg', theme.bg);
}

function getInitialTheme(): AppTheme {
  if (typeof window !== 'undefined') {
    const savedId = localStorage.getItem(LS_THEME_KEY);
    const found = APP_THEMES.find((t) => t.id === savedId);
    if (found) {
      applyThemeToDom(found);
      return found;
    }
  }
  applyThemeToDom(APP_THEMES[0]);
  return APP_THEMES[0];
}

interface ThemeState {
  theme: AppTheme;
  setTheme: (id: string) => void;
}

export const useThemeStore = create<ThemeState>((set) => ({
  theme: getInitialTheme(),
  setTheme: (id) => {
    const found = APP_THEMES.find((t) => t.id === id) || APP_THEMES[0];
    if (typeof window !== 'undefined') {
      localStorage.setItem(LS_THEME_KEY, found.id);
    }
    applyThemeToDom(found);
    set({ theme: found });
  }
}));
