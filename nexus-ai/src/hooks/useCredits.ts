import { useCallback, useMemo } from 'react'
import { useLocalStorage } from '@/hooks/useLocalStorage'
import { FREE_CREDITS_TOTAL } from '@/config/providers'
import type { CreditState, OperationMode } from '@/types'

// ============================================================
// useCredits — الرصيد المجاني: خصم دقيق فقط بعد نجاح بدء الطلب
// ============================================================

const STORAGE_KEY = 'nexus.credits'

export function useCredits() {
  const [state, setState] = useLocalStorage<CreditState>(STORAGE_KEY, {
    used: 0,
    total: FREE_CREDITS_TOTAL,
  })

  const remaining = useMemo(() => Math.max(0, state.total - state.used), [state])

  /** هل الوضع المجاني متاحًا للخادم (نقطة نهاية مضبوطة في .env)؟ */
  const freeModeAvailable = Boolean(
    import.meta.env.VITE_FREE_MODE_ENDPOINT && String(import.meta.env.VITE_FREE_MODE_ENDPOINT).trim() !== '',
  )

  /** خصم رصيد واحد — يُستدعى فقط بعد تأكيد نجاح بدء البث */
  const consume = useCallback(() => {
    setState((s) => ({ ...s, used: Math.min(s.total, s.used + 1) }))
  }, [setState])

  /** لا خصم في وضع BYOK مطلقًا */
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
    reset: () => setState((s) => ({ ...s, used: 0 })),
  }
}
