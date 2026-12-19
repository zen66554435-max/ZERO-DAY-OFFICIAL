import { useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  ShieldAlert,
  Trash2,
  X,
  XCircle,
} from '@/components/icons'
import { PROVIDERS } from '@/config/providers'
import { testProviderConnection } from '@/services/aiProvider'
import { maskKey } from '@/hooks/useApiKeys'
import { wipeAllLocalData } from '@/services/exportService'
import type { ApiKeys, ConnectionTestResult, OperationMode, ProviderId } from '@/types'

// ============================================================
// SettingsModal — المزود + النموذج + المفاتيح + اختبار الاتصال
// ============================================================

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
  onResetCredits: () => void
  onClearAllData: () => void
}

export function SettingsModal(props: SettingsModalProps) {
  const {
    open,
    onClose,
    mode,
    onModeChange,
    providerId,
    onProviderChange,
    model,
    onModelChange,
    apiKeys,
    onApiKeyChange,
    onCustomConfigChange,
    onClearKeys,
    freeModeAvailable,
    remainingCredits,
    totalCredits,
    onResetCredits,
    onClearAllData,
  } = props

  const [visibleKeys, setVisibleKeys] = useState<Record<string, boolean>>({})
  const [testResult, setTestResult] = useState<ConnectionTestResult | null>(null)
  const [testing, setTesting] = useState(false)
  const [confirmWipe, setConfirmWipe] = useState(false)
  const [confirmClearKeys, setConfirmClearKeys] = useState(false)
  const dialogRef = useRef<HTMLDivElement>(null)

  // إغلاق بمفتاح Escape
  useEffect(() => {
    if (!open) return
    setTestResult(null)
    setConfirmWipe(false)
    setConfirmClearKeys(false)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const provider = PROVIDERS[providerId]
  const currentKeyValue =
    providerId === 'custom' ? apiKeys.customApiKey : (apiKeys[providerId as 'openai'] as string)

  const toggleVisible = (id: string) => {
    setVisibleKeys((v) => ({ ...v, [id]: !v[id] }))
  }

  const handleProviderChange = (id: ProviderId) => {
    onProviderChange(id)
    const firstModel = PROVIDERS[id].models[0]?.id ?? ''
    onModelChange(firstModel)
    setTestResult(null)
  }

  const runTest = async () => {
    if (testing) return
    setTesting(true)
    setTestResult(null)
    try {
      const result = await testProviderConnection({ providerId, model, apiKeys })
      setTestResult(result)
    } finally {
      setTesting(false)
    }
  }

  const handleWipe = () => {
    wipeAllLocalData()
    onClearAllData()
    onClose()
    // إعادة تحميل لتفريغ كل الحالة فورًا
    window.location.reload()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        className="animate-fade-up flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-edge-soft bg-surface-primary shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* رأس النافذة */}
        <div className="flex items-center justify-between border-b border-edge-soft px-5 py-4">
          <h2 id="settings-title" className="flex items-center gap-2 text-base font-extrabold text-ink-primary">
            <KeyRound className="h-5 w-5 text-brand-600" />
            المفاتيح والإعدادات
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-tertiary hover:text-ink-primary"
            aria-label="إغلاق الإعدادات"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* جسم النافذة */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {/* تنبيه أمني */}
          <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-3 text-xs leading-relaxed text-brand-900 dark:border-white/10 dark:bg-white/5 dark:text-brand-200">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" />
            <span>
              <strong className="font-bold">تنبيه أمني:</strong> تُخزن مفاتيحك في{' '}
              <code dir="ltr">localStorage</code> داخل متصفحك فقط، وتُرسل مباشرة إلى المزود الذي
              تختاره دون أي وسيط. لا تستخدم مفاتيح حساسة على أجهزة مشتركة، وامسحها فورًا عند
              الانتهاء من خلال زر «مسح جميع المفاتيح».
            </span>
          </div>

          {/* وضع التشغيل */}
          <fieldset className="mb-6">
            <legend className="mb-2.5 text-sm font-bold text-ink-primary">وضع التشغيل</legend>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onModeChange('free')}
                className={`rounded-xl border p-3.5 text-start transition-all ${
                  mode === 'free'
                    ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-500/30 dark:border-brand-400 dark:bg-white/10'
                    : 'border-edge-soft bg-surface-secondary hover:border-brand-300'
                }`}
              >
                <div className="mb-1 flex items-center gap-1.5 text-sm font-bold text-ink-primary">
                  {mode === 'free' && <CheckCircle2 className="h-4 w-4 text-brand-600" />}
                  الوضع المجاني
                </div>
                <p className="text-[11px] leading-snug text-ink-muted">
                  {freeModeAvailable
                    ? `رصيدك: ${remainingCredits} من ${totalCredits} — عبر خادم المنصة`
                    : 'غير مفعّل على هذا الخادم (اضبط .env لتفعيله)'}
                </p>
              </button>
              <button
                type="button"
                onClick={() => onModeChange('byok')}
                className={`rounded-xl border p-3.5 text-start transition-all ${
                  mode === 'byok'
                    ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-500/30 dark:border-brand-400 dark:bg-white/10'
                    : 'border-edge-soft bg-surface-secondary hover:border-brand-300'
                }`}
              >
                <div className="mb-1 flex items-center gap-1.5 text-sm font-bold text-ink-primary">
                  {mode === 'byok' && <CheckCircle2 className="h-4 w-4 text-brand-600" />}
                  مفاتيحي الخاصة (BYOK)
                </div>
                <p className="text-[11px] leading-snug text-ink-muted">
                  مفاتيحك في متصفحك — بدون رصيد ولا حدود
                </p>
              </button>
            </div>
            {mode === 'free' && !freeModeAvailable && (
              <p className="mt-2 flex items-center gap-1.5 text-[11px] text-amber-600 dark:text-amber-400">
                <AlertTriangle className="h-3.5 w-3.5" />
                الوضع المجاني غير مفعّل — انتقل إلى BYOK لاستخدام المنصة الآن.
              </p>
            )}
            {mode === 'free' && freeModeAvailable && remainingCredits <= 0 && (
              <p className="mt-2 flex items-center gap-1.5 text-[11px] text-red-600 dark:text-red-400">
                <AlertTriangle className="h-3.5 w-3.5" />
                انتهى رصيدك المجاني — انتقل إلى BYOK للمتابعة.
              </p>
            )}
          </fieldset>

          {/* اختيار المزود */}
          <fieldset className="mb-6" disabled={mode === 'free'}>
            <legend className="mb-2.5 text-sm font-bold text-ink-primary">المزوّد</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(Object.keys(PROVIDERS) as ProviderId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleProviderChange(id)}
                  className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition-all ${
                    providerId === id
                      ? 'border-brand-500 bg-brand-50 text-brand-800 ring-2 ring-brand-500/30 dark:border-brand-400 dark:bg-white/10 dark:text-brand-300'
                      : 'border-edge-soft bg-surface-secondary text-ink-secondary hover:border-brand-300'
                  } ${mode === 'free' ? 'cursor-not-allowed opacity-40' : ''}`}
                  title={PROVIDERS[id].label}
                >
                  {PROVIDERS[id].label}
                </button>
              ))}
            </div>
          </fieldset>

          {/* اختيار النموذج */}
          <fieldset className="mb-6" disabled={mode === 'free'}>
            <legend className="mb-2.5 text-sm font-bold text-ink-primary">
              النموذج{' '}
              <span className="text-xs font-normal text-ink-muted" dir="ltr">
                ({provider.label})
              </span>
            </legend>
            {providerId === 'custom' ? (
              <input
                type="text"
                dir="ltr"
                value={model}
                onChange={(e) => onModelChange(e.target.value)}
                placeholder="اسم النموذج مثل llama3.1 أو qwen2.5"
                className="w-full rounded-xl border border-edge-soft bg-surface-secondary px-3.5 py-2.5 text-sm text-ink-primary placeholder:text-ink-muted focus:border-brand-400"
                aria-label="اسم النموذج المخصص"
              />
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {provider.models.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onModelChange(m.id)}
                    className={`rounded-xl border px-3 py-2 text-start transition-all ${
                      model === m.id
                        ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-500/30 dark:border-brand-400 dark:bg-white/10'
                        : 'border-edge-soft bg-surface-secondary hover:border-brand-300'
                    }`}
                    dir="ltr"
                  >
                    <span className="block truncate text-xs font-bold text-ink-primary">{m.label}</span>
                    {m.hint && <span className="text-[10px] text-ink-muted">{m.hint}</span>}
                  </button>
                ))}
              </div>
            )}
          </fieldset>

          {/* حقول المزود المخصص */}
          {mode === 'byok' && providerId === 'custom' && (
            <div className="mb-6 space-y-3 rounded-xl border border-edge-soft bg-surface-secondary p-4">
              <p className="text-xs font-bold text-ink-primary">
                إعدادات المزود المخصص (متوافق مع OpenAI — يشمل Ollama وLM Studio)
              </p>
              <label className="block">
                <span className="mb-1 block text-[11px] font-semibold text-ink-secondary">
                  Base URL (مثال: <span dir="ltr">http://localhost:11434/v1</span>)
                </span>
                <input
                  type="url"
                  dir="ltr"
                  value={apiKeys.custom.baseUrl}
                  onChange={(e) => onCustomConfigChange({ baseUrl: e.target.value })}
                  placeholder="http://localhost:11434/v1"
                  className="w-full rounded-xl border border-edge-soft bg-surface-primary px-3.5 py-2.5 text-sm text-ink-primary placeholder:text-ink-muted focus:border-brand-400"
                />
              </label>
              <p className="text-[10px] leading-relaxed text-ink-muted">
                للنماذج المحلية عبر Ollama شغّل: <code dir="ltr">OLLAMA_ORIGINS=* ollama serve</code>{' '}
                للسماح بطلبات المتصفح.
              </p>
            </div>
          )}

          {/* مفتاح API */}
          {mode === 'byok' && (
            <div className="mb-6">
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="api-key-input"
                  className="text-sm font-bold text-ink-primary"
                  dir="auto"
                >
                  مفتاح API — {provider.label}
                </label>
                <a
                  href={provider.docsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-600 hover:underline dark:text-brand-400"
                >
                  <ExternalLink className="h-3 w-3" />
                  احصل على مفتاح
                </a>
              </div>
              <div className="flex items-center gap-1 rounded-xl border border-edge-soft bg-surface-secondary px-3 py-1 focus-within:border-brand-400">
                <input
                  id="api-key-input"
                  type={visibleKeys[providerId] ? 'text' : 'password'}
                  dir="ltr"
                  autoComplete="off"
                  spellCheck={false}
                  value={currentKeyValue}
                  onChange={(e) => onApiKeyChange(providerId, e.target.value)}
                  placeholder={provider.keyLabel}
                  className="min-w-0 flex-1 bg-transparent py-2 font-mono text-sm text-ink-primary placeholder:text-ink-muted"
                />
                {currentKeyValue && !visibleKeys[providerId] && (
                  <span className="hidden shrink-0 font-mono text-[10px] text-ink-muted sm:inline" dir="ltr">
                    {maskKey(currentKeyValue)}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => toggleVisible(providerId)}
                  className="rounded-md p-1.5 text-ink-muted hover:bg-surface-tertiary hover:text-ink-primary"
                  aria-label={visibleKeys[providerId] ? 'إخفاء المفتاح' : 'إظهار المفتاح'}
                >
                  {visibleKeys[providerId] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          )}

          {/* اختبار الاتصال */}
          {mode === 'byok' && (
            <div className="mb-6">
              <button
                type="button"
                onClick={runTest}
                disabled={testing}
                className="flex items-center gap-2 rounded-xl border border-brand-300 bg-brand-50 px-4 py-2.5 text-sm font-bold text-brand-800 transition-colors hover:bg-brand-100 disabled:opacity-50 dark:border-brand-500/40 dark:bg-brand-500/10 dark:text-brand-300 dark:hover:bg-brand-500/20"
              >
                {testing ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                {testing ? 'جارٍ اختبار الاتصال…' : 'اختبار الاتصال'}
              </button>
              {testResult && (
                <div
                  className={`mt-2.5 flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed ${
                    testResult.ok
                      ? 'border-emerald-300/60 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300'
                      : 'border-red-300/60 bg-red-50 text-red-700 dark:border-red-500/30 dark:bg-red-950/40 dark:text-red-300'
                  }`}
                  role="status"
                >
                  {testResult.ok ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  )}
                  <span>
                    {testResult.ok ? '✅ ' : '❌ '}
                    {testResult.message}
                    {testResult.ok && (
                      <span className="opacity-70"> — زمن الاستجابة: {testResult.latencyMs}ms</span>
                    )}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* إدارة البيانات */}
          <div className="rounded-xl border border-edge-soft bg-surface-secondary p-4">
            <p className="mb-3 text-sm font-bold text-ink-primary">إدارة البيانات</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onResetCredits()}
                className="rounded-lg border border-edge-soft bg-surface-primary px-3 py-2 text-xs font-bold text-ink-secondary transition-colors hover:border-brand-300 hover:text-brand-700"
                title="إعادة تعيين عداد الرصيد المجاني (للتطوير/التجربة)"
              >
                تصفير عداد الرصيد
              </button>
              <button
                type="button"
                onClick={() => setConfirmWipe(true)}
                className="flex items-center gap-1.5 rounded-lg border border-red-300/50 bg-red-50 px-3 py-2 text-xs font-bold text-red-700 transition-colors hover:bg-red-100 dark:border-red-500/30 dark:bg-red-950/40 dark:text-red-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                مسح جميع البيانات
              </button>
            </div>
            <p className="mt-3 text-[10px] leading-relaxed text-ink-muted">
              «مسح جميع البيانات» يحذف المحادثات والمفاتيح والإعدادات نهائيًا من هذا المتصفح
              ويُعِيد تحميل التطبيق إلى حالته الأولى.
            </p>
            {confirmWipe && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-red-300 bg-red-100 px-3.5 py-3 dark:border-red-500/50 dark:bg-red-950/60">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-red-800 dark:text-red-200">
                    هل أنت متأكد؟ سيُحذف كل شيء نهائيًا ولا يمكن التراجع.
                  </p>
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={handleWipe}
                      className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700"
                    >
                      نعم، امسح كل شيء
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmWipe(false)}
                      className="rounded-lg border border-edge-strong px-3 py-1.5 text-xs font-bold text-ink-secondary hover:bg-surface-tertiary"
                    >
                      إلغاء
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* تذييل */}
        <div className="flex items-center justify-between gap-3 border-t border-edge-soft px-5 py-3.5">
          <button
            type="button"
            onClick={() => {
              if (confirmClearKeys) {
                onClearKeys()
                setConfirmClearKeys(false)
              } else {
                setConfirmClearKeys(true)
              }
            }}
            className="rounded-lg border border-red-300/50 bg-red-50 px-3 py-2 text-xs font-bold text-red-700 transition-colors hover:bg-red-100 dark:border-red-500/30 dark:bg-red-950/40 dark:text-red-300"
            title="حذف جميع مفاتيح API المخزنة فورًا"
          >
            {confirmClearKeys ? 'اضغط مرة أخرى للتأكيد' : 'مسح جميع المفاتيح'}
          </button>
          <p className="text-[10px] text-ink-muted">تُحفظ التغييرات فوريًا</p>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-brand-800 px-5 py-2.5 text-sm font-bold text-white shadow transition-all hover:bg-brand-700 active:scale-[0.98]"
          >
            تم
          </button>
        </div>
      </div>
    </div>
  )
}
