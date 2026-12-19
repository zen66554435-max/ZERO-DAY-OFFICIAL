import { Moon, Sun } from '@/components/icons'
import type { Theme } from '@/types'

// ============================================================
// ThemeToggle — تبديل فوري بين الوضع الفاتح والداكن
// ============================================================

interface ThemeToggleProps {
  theme: Theme
  onToggle: () => void
}

export function ThemeToggle({ theme, onToggle }: ThemeToggleProps) {
  const isDark = theme === 'dark'
  return (
    <button
      type="button"
      onClick={onToggle}
      className="relative inline-flex h-9 w-16 items-center rounded-full border border-edge-soft bg-surface-secondary px-1 transition-colors hover:border-brand-300"
      aria-label={isDark ? 'التبديل إلى الوضع الفاتح' : 'التبديل إلى الوضع الداكن'}
      title={isDark ? 'الوضع الفاتح' : 'الوضع الداكن'}
    >
      <span
        className={`flex h-7 w-7 items-center justify-center rounded-full bg-white shadow-md transition-transform duration-300 dark:bg-brand-500 ${
          isDark ? 'translate-x-[-0%] rtl:translate-x-7' : 'translate-x-7 rtl:translate-x-0'
        }`}
      >
        {isDark ? (
          <Moon className="h-4 w-4 text-white" />
        ) : (
          <Sun className="h-4 w-4 text-brand-600" />
        )}
      </span>
      <Sun className={`absolute start-2 h-4 w-4 ${isDark ? 'text-ink-muted opacity-60' : 'hidden'}`} />
      <Moon className={`absolute end-2 h-4 w-4 ${isDark ? 'hidden' : 'text-ink-muted opacity-60'}`} />
    </button>
  )
}
