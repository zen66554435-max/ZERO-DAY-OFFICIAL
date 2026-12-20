import { useEffect, useState } from 'react'
import { CheckCircle2, Trash2, X } from '@/components/icons'
import { wipeAllLocalData } from '@/services/exportService'
import type { ApiKeys, OperationMode, ProviderId } from '@/types'

interface SettingsModalProps {
  open: boolean
  onClose: () => void
  mode: OperationMode
  onModeChange: (mode: OperationMode) => void
  providerId: ProviderId
  onProviderChange: (id: ProviderId) => void
  model: string
  onModelChange: (model: string) => void
  apiKeys: ApiKeys
  onApiKeyChange: (providerId: ProviderId, value: string) => void
  onCustomConfigChange: (patch: Partial<ApiKeys['custom']>) => void
  onClearKeys: () => void
  freeModeAvailable: boolean
  remainingCredits: number
  totalCredits: number
  onClearAllData: () => void
}

export function SettingsModal({ open, onClose, onClearAllData }: SettingsModalProps) {
  const [confirmWipe, setConfirmWipe] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const wipe = () => {
    wipeAllLocalData()
    onClearAllData()
    onClose()
    window.location.reload()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="zero-ai-settings-title" onClick={onClose}>
      <section className="w-full max-w-lg rounded-t-2xl border border-edge-soft bg-surface-primary p-5 shadow-2xl sm:rounded-2xl" onClick={(event) => event.stopPropagation()}>
        <header className="mb-5 flex items-center justify-between">
          <h2 id="zero-ai-settings-title" className="text-base font-extrabold text-ink-primary">حول Zero AI</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-2 text-ink-muted hover:bg-surface-tertiary" aria-label="إغلاق"><X className="h-5 w-5" /></button>
        </header>
        <div className="rounded-xl border border-brand-500/25 bg-brand-500/5 p-4">
          <div className="mb-2 flex items-center gap-2 text-brand-600 dark:text-brand-400"><ShieldCheck className="h-5 w-5" /><strong>Zero AI by ZERO DAY</strong></div>
          <p className="text-sm leading-7 text-ink-secondary">مساعد ZERO DAY. واجهة المحادثة وهوية المنتج من تطوير فريق ZERO DAY، ويعمل حاليًا عبر نواة استدلال مستضافة. لا يحتاج المستخدم إلى إدخال مفاتيح API.</p>
          <p className="mt-2 text-xs leading-6 text-ink-muted">الاستقلال الكامل بنموذج وأوزان خاصة يتطلب تدريبًا واختبارات وموارد حوسبة؛ لن ندّعي أن ذلك تحقق قبل إنجازه.</p>
        </div>
        <div className="mt-5 border-t border-edge-soft pt-4">
          {!confirmWipe ? (
            <button type="button" onClick={() => setConfirmWipe(true)} className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/30 px-3 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-500/5"><Trash2 className="h-4 w-4" />مسح المحادثات والبيانات المحلية</button>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-ink-secondary">هل تريد حذف جميع المحادثات والإعدادات المحلية؟ لا يمكن التراجع.</p>
              <div className="flex gap-2">
                <button type="button" onClick={wipe} className="flex-1 rounded-xl bg-red-600 px-3 py-2.5 text-sm font-bold text-white">تأكيد المسح</button>
                <button type="button" onClick={() => setConfirmWipe(false)} className="flex-1 rounded-xl border border-edge-soft px-3 py-2.5 text-sm font-semibold text-ink-primary">إلغاء</button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
