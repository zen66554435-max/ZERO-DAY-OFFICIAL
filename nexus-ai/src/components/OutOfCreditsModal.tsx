import { AlertTriangle, KeyRound, Settings, X, Zap } from '@/components/icons'

// ============================================================
// OutOfCreditsModal — لوحة انتهاء الرصيد مع روابط المفاتيح
// ============================================================

interface OutOfCreditsModalProps {
  open: boolean
  onClose: () => void
  onOpenSettings: () => void
}

export function OutOfCreditsModal({ open, onClose, onOpenSettings }: OutOfCreditsModalProps) {
  if (!open) return null

  const goSettings = () => {
    onClose()
    onOpenSettings()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ooc-title"
      onClick={onClose}
    >
      <div
        className="animate-fade-up w-full max-w-md rounded-2xl border border-edge-soft bg-surface-primary p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-red-500 text-white shadow-lg">
            <Zap className="h-6 w-6" />
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-tertiary hover:text-ink-primary"
            aria-label="إغلاق اللوحة"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <h2 id="ooc-title" className="mb-1.5 text-lg font-extrabold text-ink-primary">
          انتهى رصيدك المجاني
        </h2>
        <p className="mb-4 text-sm leading-relaxed text-ink-secondary">
          استهلكت كل الرسائل المجانية. أضف مفتاح API خاصًا بك من أي مزوّد تدعمه المنصة لتتابع
          الدردشة دون حدود — مفاتيحك تُخزن في متصفحك فقط.
        </p>

        <div className="mb-5 flex items-start gap-2 rounded-xl border border-amber-300/50 bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-700 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-300">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            خيار آخر: نشر المنصة مع خادم مجاني خاص بك عبر متغيرات <code dir="ltr">.env</code> لإعادة
            تشغيل الرصيد المجاني لكل زائر.
          </span>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={goSettings}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-800 px-4 py-3 text-sm font-bold text-white shadow transition-all hover:bg-brand-700 active:scale-[0.98]"
          >
            <KeyRound className="h-4 w-4" />
            إضافة مفاتيحي الخاصة الآن
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-edge-soft bg-surface-secondary px-4 py-2.5 text-sm font-semibold text-ink-secondary transition-colors hover:border-brand-300 hover:text-brand-700"
          >
            <Settings className="h-4 w-4" />
            لاحقًا — العودة للإعدادات
          </button>
        </div>
      </div>
    </div>
  )
}
