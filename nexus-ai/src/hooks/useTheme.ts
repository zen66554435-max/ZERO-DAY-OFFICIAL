import { useCallback, useEffect } from 'react'
import { useLocalStorage } from '@/hooks/useLocalStorage'
import type { Theme } from '@/types'

// ============================================================
// useTheme — تبديل فوري بين الأزرق/الأبيض والوضع الداكن مع الحفظ
// ============================================================

const STORAGE_KEY = 'nexus.theme'

export function useTheme() {
  const [theme, setTheme] = useLocalStorage<Theme>(STORAGE_KEY, 'light')

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    root.style.colorScheme = theme
  }, [theme])

  const toggle = useCallback(() => {
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'))
  }, [setTheme])

  return { theme, setTheme, toggle }
}
