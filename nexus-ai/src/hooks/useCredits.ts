import { useCallback, useEffect, useMemo } from 'react'
import { useLocalStorage } from '@/hooks/useLocalStorage'
import { FREE_MODE, FREE_CREDITS_TOTAL } from '@/config/providers'
import { getNexusDeviceId } from '@/services/deviceIdentity'
import type { CreditState, OperationMode } from '@/types'

const STORAGE_KEY = 'nexus.credits'

export function useCredits() {
  const [state, setState] = useLocalStorage<CreditState>(STORAGE_KEY, {
    used: 0,
    total: FREE_CREDITS_TOTAL,
  })

  const freeModeAvailable = Boolean(FREE_MODE.endpoint.trim())

  useEffect(() => {
    if (!freeModeAvailable) return
    const creditsUrl = FREE_MODE.endpoint.replace(/\\/v1\\/chat\\/completions\\/?$/, '/credits')
    const controller = new AbortController()
    fetch(creditsUrl, {
      method: 'GET',
      headers: { 'X-Nexus-Device': getNexusDeviceId() },
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error('Credits endpoint unavailable')
        return (await response.json()) as { used: number; total: number }
      })
      .then((result) => {
        if (
          Number.isFinite(result.used) &&
          Number.isFinite(result.total) &&
          result.total === FREE_CREDITS_TOTAL
        ) {
          setState({ used: Math.max(0, Math.min(result.total, result.used)), total: result.total })
        }
      })
      .catch(() => {
        // Keep the last locally cached display; the server remains authoritative on send.
      })
    return () => controller.abort()
  }, [freeModeAvailable, setState])

  const remaining = useMemo(() => Math.max(0, state.total - state.used), [state])

  const consume = useCallback(() => {
    setState((s) => ({ ...s, used: Math.min(s.total, s.used + 1) }))
  }, [setState])

  const shouldCharge = useCallback((mode: OperationMode) => mode === 'free', [])
  const percentUsed = state.total > 0 ? Math.min(100, Math.round((state.used / state.total) * 100)) : 100

  return {
    used: state.used,
    total: state.total,
    remaining,
    percentUsed,
    freeModeAvailable,
    consume,
    shouldCharge,
  }
}
