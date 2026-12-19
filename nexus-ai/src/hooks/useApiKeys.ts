import { useCallback, useMemo } from 'react'
import { useLocalStorage } from '@/hooks/useLocalStorage'
import type { ApiKeys, ProviderId } from '@/types'

// ============================================================
// useApiKeys — مفاتيح BYOK في localStorage مع مسح فوري وتنبيه أمني
// ============================================================

const STORAGE_KEY = 'nexus.apiKeys'

export const EMPTY_API_KEYS: ApiKeys = {
  openai: '',
  anthropic: '',
  gemini: '',
  openrouter: '',
  groq: '',
  deepseek: '',
  customApiKey: '',
  custom: { baseUrl: '', model: '' },
}

/** إخفاء المفتاح للعرض: أول 4 وآخر 4 أحرف */
export function maskKey(key: string): string {
  if (!key) return ''
  if (key.length <= 8) return '•'.repeat(key.length)
  return `${key.slice(0, 4)}${'•'.repeat(Math.min(12, key.length - 8))}${key.slice(-4)}`
}

export function useApiKeys() {
  const [keys, setKeys] = useLocalStorage<ApiKeys>(STORAGE_KEY, EMPTY_API_KEYS)

  const setKey = useCallback(
    (providerId: ProviderId, value: string) => {
      setKeys((k) => {
        switch (providerId) {
          case 'custom':
            return { ...k, custom: { ...k.custom, model: value } }
          default:
            return { ...k, [providerId]: value }
        }
      })
    },
    [setKeys],
  )

  const setCustomConfig = useCallback(
    (patch: Partial<ApiKeys['custom']>) => {
      setKeys((k) => ({ ...k, custom: { ...k.custom, ...patch } }))
    },
    [setKeys],
  )

  const getKey = useCallback((providerId: ProviderId): string => {
    switch (providerId) {
      case 'openai':
        return keys.openai
      case 'anthropic':
        return keys.anthropic
      case 'gemini':
        return keys.gemini
      case 'openrouter':
        return keys.openrouter
      case 'groq':
        return keys.groq
      case 'deepseek':
        return keys.deepseek
      case 'custom':
        return keys.customApiKey
    }
  }, [keys])

  const clearAll = useCallback(() => {
    setKeys(EMPTY_API_KEYS)
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* يتجاهل */
    }
  }, [setKeys])

  const hasAnyKey = useMemo(
    () =>
      Boolean(
        keys.openai ||
          keys.anthropic ||
          keys.gemini ||
          keys.openrouter ||
          keys.groq ||
          keys.deepseek ||
          (keys.customApiKey && keys.custom.baseUrl) ||
          (keys.custom.baseUrl && keys.custom.model),
      ),
    [keys],
  )

  return { keys, setKeys, setKey, setCustomConfig, getKey, clearAll, hasAnyKey, STORAGE_KEY }
}
