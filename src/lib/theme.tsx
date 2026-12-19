import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useNativeSystemBars } from '../hooks/useNativeSystemBars'
import { isNativeApp } from './platform'

export type ThemeMode = 'light' | 'dark' | 'system'
export type Density = 'compact' | 'comfortable' | 'spacious'
export type TextScale = 'sm' | 'md' | 'lg'
export type MotionPref = 'full' | 'reduced'

type AppearanceState = {
  theme: ThemeMode
  density: Density
  textScale: TextScale
  motion: MotionPref
}

type ThemeContextValue = AppearanceState & {
  resolved: 'light' | 'dark'
  setTheme: (t: ThemeMode) => void
  setDensity: (d: Density) => void
  setTextScale: (s: TextScale) => void
  setMotion: (m: MotionPref) => void
  resetViewing: () => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)
const STORAGE_KEY = 'atd-appearance'
const LEGACY_THEME_KEY = 'atd-theme'

const DEFAULTS: AppearanceState = {
  theme: 'system',
  density: isNativeApp() ? 'comfortable' : 'compact',
  textScale: 'md',
  motion: 'full',
}

function getSystemTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function resolveTheme(mode: ThemeMode, system: 'light' | 'dark'): 'light' | 'dark' {
  return mode === 'system' ? system : mode
}

function readStored(): AppearanceState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppearanceState>
      return {
        theme: parsed.theme ?? DEFAULTS.theme,
        density: parsed.density ?? DEFAULTS.density,
        textScale: parsed.textScale ?? DEFAULTS.textScale,
        motion: parsed.motion ?? DEFAULTS.motion,
      }
    }
    const legacy = localStorage.getItem(LEGACY_THEME_KEY) as ThemeMode | null
    if (legacy) return { ...DEFAULTS, theme: legacy }
  } catch {
    /* ignore */
  }
  return { ...DEFAULTS }
}

function applyDom(state: AppearanceState, resolved: 'light' | 'dark') {
  const root = document.documentElement
  root.setAttribute('data-theme', resolved)
  root.setAttribute('data-density', state.density)
  root.setAttribute('data-text', state.textScale)
  root.setAttribute('data-motion', state.motion)
  // Native date/time pickers follow this (fixes washed/broken dark calendar UI)
  root.style.colorScheme = resolved
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<AppearanceState>(() => readStored())
  const [system, setSystem] = useState<'light' | 'dark'>(getSystemTheme)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs))
    localStorage.removeItem(LEGACY_THEME_KEY)
  }, [prefs])

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => setSystem(mq.matches ? 'dark' : 'light')
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const resolved = resolveTheme(prefs.theme, system)
  useNativeSystemBars(resolved)

  useEffect(() => {
    applyDom(prefs, resolved)
  }, [prefs, resolved])

  const value = useMemo<ThemeContextValue>(() => ({
    ...prefs,
    resolved,
    setTheme: (theme) => setPrefs(p => ({ ...p, theme })),
    setDensity: (density) => setPrefs(p => ({ ...p, density })),
    setTextScale: (textScale) => setPrefs(p => ({ ...p, textScale })),
    setMotion: (motion) => setPrefs(p => ({ ...p, motion })),
    resetViewing: () => setPrefs(p => ({
      ...p,
      density: DEFAULTS.density,
      textScale: DEFAULTS.textScale,
      motion: DEFAULTS.motion,
    })),
  }), [prefs, resolved])

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider')
  return ctx
}

export { useTheme }
