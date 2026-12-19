import { useCallback, useEffect, useState } from 'react'

// ============================================================
// useLocalStorage — تخزين محلي آمن ومتزامن عبر النوافذ
// ============================================================

export function useLocalStorage<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = window.localStorage.getItem(key)
      if (raw === null) return initial
      return JSON.parse(raw) as T
    } catch {
      return initial
    }
  })

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value))
    } catch {
      /* التخزين ممتلئ أو محجوب — نتجاهل بأمان */
    }
  }, [key, value])

  const remove = useCallback(() => {
    try {
      window.localStorage.removeItem(key)
    } catch {
      /* يتجاهل */
    }
  }, [key])

  return [value, setValue, remove] as const
}
