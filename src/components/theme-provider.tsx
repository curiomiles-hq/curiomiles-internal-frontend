import { useEffect, useState, type ReactNode } from 'react'

import { ThemeProviderContext, type Theme } from '@/components/theme-context'

const THEME_COLORS = {
  light: '#ffffff',
  dark: '#0a0a0a',
} as const

function applyTheme(theme: Theme): void {
  const root = window.document.documentElement
  const effectiveTheme =
    theme === 'system'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
      : theme

  root.classList.remove('light', 'dark')
  root.classList.add(effectiveTheme)
  root.style.colorScheme = effectiveTheme

  const metas = document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')
  const [first, ...rest] = Array.from(metas)
  if (first) {
    first.removeAttribute('media')
    first.content = THEME_COLORS[effectiveTheme]
  }
  rest.forEach((meta) => meta.remove())
}

type ThemeProviderProps = {
  children: ReactNode
  defaultTheme?: Theme
  storageKey?: string
}

export function ThemeProvider({
  children,
  defaultTheme = 'system',
  storageKey = 'curiomiles.theme',
}: ThemeProviderProps) {
  const [theme, setThemeState] = useState<Theme>(() => {
    try {
      const stored = window.localStorage.getItem(storageKey)
      if (stored === 'light' || stored === 'dark' || stored === 'system') {
        return stored
      }
    } catch {
      // Storage can be unavailable; fall back to the default theme.
    }
    return defaultTheme
  })

  useEffect(() => {
    applyTheme(theme)

    if (theme !== 'system') {
      return
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = () => applyTheme('system')
    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [theme])

  const setTheme = (nextTheme: Theme) => {
    try {
      window.localStorage.setItem(storageKey, nextTheme)
    } catch {
      // Storage can be unavailable; the theme still applies for this session.
    }
    setThemeState(nextTheme)
  }

  return (
    <ThemeProviderContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeProviderContext.Provider>
  )
}
