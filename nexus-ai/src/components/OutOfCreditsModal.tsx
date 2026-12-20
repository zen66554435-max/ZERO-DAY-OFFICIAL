import { AlertTriangle, X, Zap } from '@/components/icons'

interface OutOfCreditsModalProps {
  open: boolean
  onClose: () => void
  onOpenSettings: () => void
}

export function OutOfCreditsModal({ open, onClose, onOpenSettings }: OutOfCreditsModalProps) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="ooc-title" onClick={onClose}>
      <div className="animate-fade-up w-full max-w-md rounded-2xl border border-edge-soft bg-surface-primary p-6 shadow-2xl" onClick={(event) => event.stopPropagation()}>
        <div className="mb-4 flex items-start justify-between">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-red-500 text-white shadow-lg"><Zap className="h-6 w-6" /></div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-tertiary" aria-label="إغلاق"><X className="h-5 w-5" /></button>
        </div>
        <h2 id="ooc-title" className="mb-2 text-lg font-extrabold text-ink-primary">وصلت إلى حد الاستخدام الحالي</h2>
        <p className="mb-4 text-sm leading-7 text-ink-secondary">استهلكت رصيد Zero AI المتاح لهذا المعرّف. لا تحتاج إلى إضافة أي مفتاح API؛ يمكنك المحاولة مجددًا بعد تجدد الحصة المتاحة.</p>
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-amber-300/50 bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-700 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-300">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>الرصيد الظاهر مرتبط بحدود الخدمة المستضافة، وليس استخدامًا غير محدود.</span>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={onClose} className="flex-1 rounded-xl border border-edge-soft px-4 py-3 text-sm font-semibold text-ink-secondary">إغلاق</button>
          <button type="button" onClick={onOpenSettings} className="flex-1 rounded-xl bg-brand-800 px-4 py-3 text-sm font-bold text-white">عن Zero AI</button>
        </div>
      </div>
    </div>
  )
}
