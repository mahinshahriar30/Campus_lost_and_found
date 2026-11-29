import { createContext, useContext, useEffect, useState } from 'react'

const ThemeContext = createContext(null)
const STORAGE_KEY = 'clf_theme'
const VALID = ['system', 'light', 'dark']

function readStoredTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return VALID.includes(saved) ? saved : 'system'
  } catch {
    return 'system'
  }
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(readStoredTheme)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && mq.matches)
      document.documentElement.classList.toggle('dark', dark)
    }
    apply()

    // Follow OS changes live, but only while "system" is selected.
    if (theme === 'system') {
      mq.addEventListener('change', apply)
      return () => mq.removeEventListener('change', apply)
    }
  }, [theme])

  const setTheme = (value) => {
    if (!VALID.includes(value)) return
    try {
      localStorage.setItem(STORAGE_KEY, value)
    } catch {
      /* storage unavailable - ignore */
    }
    setThemeState(value)
  }

  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>
}

export const useTheme = () => useContext(ThemeContext)
