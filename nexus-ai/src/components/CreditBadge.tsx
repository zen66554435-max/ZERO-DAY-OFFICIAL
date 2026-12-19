import { Sparkles } from '@/components/icons'

// ============================================================
// CreditBadge — شارة الرصيد + شريط تقدّم
// ============================================================

interface CreditBadgeProps {
  remaining: number
  total: number
  mode: 'free' | 'byok'
  compact?: boolean
}

export function CreditBadge({ remaining, total, mode, compact = false }: CreditBadgeProps) {
  const percent = total > 0 ? Math.round((remaining / total) * 100) : 0
  const isByok = mode === 'byok'
  const low = !isByok && remaining <= 5

  if (compact) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
          isByok
            ? 'border-emerald-300/60 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300'
            : low
              ? 'border-amber-300/60 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-300'
              : 'border-brand-200 bg-brand-50 text-brand-700 dark:border-white/10 dark:bg-white/5 dark:text-brand-300'
        }`}
        title={isByok ? 'وضع المفاتيح الخاصة — بدون خصم رصيد' : `الرصيد المجاني: ${remaining} من ${total}`}
      >
        <Sparkles className="h-3 w-3" />
        {isByok ? 'BYOK' : `${remaining}/${total}`}
      </span>
    )
  }

  return (
    <div className="w-full">
      <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold text-ink-secondary">
        <span className="flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-brand-500" />
          {isByok ? 'مفاتيحك الخاصة (بدون رصيد)' : 'الرصيد المجاني'}
        </span>
        {!isByok && (
          <span className={low ? 'text-amber-600 dark:text-amber-400' : 'text-brand-600 dark:text-brand-400'}>
            {remaining} / {total}
          </span>
        )}
      </div>
      {!isByok && (
        <div
          className="h-1.5 w-full overflow-hidden rounded-full bg-surface-tertiary"
          role="progressbar"
          aria-valuenow={remaining}
          aria-valuemin={0}
          aria-valuemax={total}
          aria-label="شريط تقدم الرصيد"
        >
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              percent <= 20
                ? 'bg-gradient-to-r from-amber-400 to-red-500'
                : 'bg-gradient-to-r from-brand-400 to-brand-800'
            }`}
            style={{ width: `${Math.max(2, percent)}%` }}
          />
        </div>
      )}
    </div>
  )
}
