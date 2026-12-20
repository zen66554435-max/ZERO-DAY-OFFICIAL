import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react'
import { ArrowUp, FileText, Loader2, Square, X } from '@/components/icons'
import type { MessageAttachment } from '@/types'
import { createId } from '@/hooks/useChat'

// ============================================================
// InputBar — شريط إدخال يتمدد تلقائيًا + إرفاق ملف + إيقاف البث
// ============================================================

const MAX_FILE_BYTES = 512 * 1024 // 512KB للملفات النصية
const ALLOWED_EXT = /\.(txt|md|json|csv|xml|ya?ml|html?|css|scss|js|jsx|mjs|cjs|ts|tsx|py|java|kt|swift|go|rs|c|h|cpp|hpp|cs|php|rb|sh|bash|zsh|sql|toml|ini|env|log|gitignore|dockerfile)$/i

interface InputBarProps {
  onSend: (text: string, attachments: MessageAttachment[]) => void
  onStop: () => void
  isStreaming: boolean
  disabled?: boolean
  placeholder?: string
  /** نص يُحقن مسبقًا في الحقل (من بطاقات الاقتراحات) */
  prefill?: string | null
  /** يُستدعى بعد استهلاك النص المسبق */
  onPrefillConsumed?: () => void
}

export function InputBar({
  onSend,
  onStop,
  isStreaming,
  disabled = false,
  placeholder,
  prefill,
  onPrefillConsumed,
}: InputBarProps) {
  const [value, setValue] = useState('')
  const [attachments, setAttachments] = useState<MessageAttachment[]>([])
  const [fileError, setFileError] = useState('')
  const taRef = useRef<HTMLTextAreaElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  /** التمدد التلقائي */
  const autoResize = () => {
    const ta = taRef.current
    if (!ta) return
    ta.style.height = 'auto'
    ta.style.height = `${Math.min(ta.scrollHeight, 200)}px`
  }

  /** حقن النص المسبق مرة واحدة عند وصوله */
  useEffect(() => {
    if (prefill !== null && prefill !== undefined) {
      setValue(prefill)
      onPrefillConsumed?.()
      requestAnimationFrame(() => {
        autoResize()
        taRef.current?.focus()
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefill])

  const handleChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setValue(e.target.value)
    autoResize()
  }

  const submit = () => {
    if (isStreaming) return
    if (!value.trim() && attachments.length === 0) return
    onSend(value, attachments)
    setValue('')
    setAttachments([])
    requestAnimationFrame(() => {
      const ta = taRef.current
      if (ta) {
        ta.style.height = 'auto'
        ta.focus()
      }
    })
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter يرسل، Shift+Enter سطر جديد
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      submit()
    }
  }

  const handleFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    setFileError('')
    const files = Array.from(e.target.files ?? [])
    e.target.value = ''
    const next: MessageAttachment[] = []
    for (const file of files) {
      if (file.size > MAX_FILE_BYTES) {
        setFileError(`الملف "${file.name}" أكبر من 512KB — المسموح ملفات نصية/كود صغيرة فقط.`)
        continue
      }
      const isAllowed =
        ALLOWED_EXT.test(file.name) ||
        file.type.startsWith('text/') ||
        file.type === 'application/json'
      if (!isAllowed) {
        setFileError(`نوع الملف "${file.name}" غير مدعوم — الملفات النصية وملفات الكود فقط.`)
        continue
      }
      const content = await file.text()
      next.push({ id: createId(), name: file.name, content, sizeBytes: file.size })
    }
    if (next.length) setAttachments((prev) => [...prev, ...next].slice(0, 5))
  }

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id))
  }

  const canSend = (value.trim().length > 0 || attachments.length > 0) && !disabled

  return (
    <div className="shrink-0 border-t border-edge-soft bg-surface-primary/95 px-3 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:px-6">
      <div className="mx-auto max-w-3xl">
        {/* المرفقات */}
        {attachments.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-2">
            {attachments.map((a) => (
              <span
                key={a.id}
                className="inline-flex items-center gap-1.5 rounded-lg border border-edge-soft bg-surface-secondary px-2.5 py-1.5 text-xs font-medium text-ink-secondary"
              >
                <FileText className="h-3.5 w-3.5 text-brand-500" />
                <span className="max-w-40 truncate">{a.name}</span>
                <span className="opacity-60">{Math.max(1, Math.round(a.sizeBytes / 1024))}KB</span>
                <button
                  type="button"
                  onClick={() => removeAttachment(a.id)}
                  className="rounded-full p-0.5 hover:bg-surface-tertiary"
                  aria-label={`إزالة الملف ${a.name}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}
        {fileError && (
          <div className="mb-2 rounded-lg border border-amber-300/50 bg-amber-50 px-3 py-1.5 text-xs text-amber-700 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-300">
            {fileError}
          </div>
        )}

        <div
          className="flex items-end gap-2 rounded-2xl border border-edge-soft bg-surface-secondary p-2 shadow-sm transition-all focus-within:border-brand-400 focus-within:ring-2 focus-within:ring-brand-500/10"
        >
          {/* زر الإرفاق */}
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-surface-tertiary hover:text-brand-600"
            aria-label="إرفاق ملف نصي أو كود"
            title="إرفاق ملف نصي/كود (حتى 512KB)"
          >
            <FileText className="h-5 w-5" />
          </button>
          <input
            ref={fileRef}
            type="file"
            multiple
            accept=".txt,.md,.json,.csv,.xml,.yaml,.yml,.html,.htm,.css,.scss,.js,.jsx,.ts,.tsx,.py,.java,.kt,.swift,.go,.rs,.c,.h,.cpp,.hpp,.cs,.php,.rb,.sh,.sql,.toml,.ini,.log,text/*"
            className="hidden"
            onChange={handleFiles}
          />

          {/* محرر النص */}
          <textarea
            ref={taRef}
            value={value}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            rows={1}
            dir="auto"
            disabled={disabled}
            placeholder={placeholder ?? 'اكتب إلى Zero AI… (Enter للإرسال، Shift + Enter لسطر جديد)'}
            className="max-h-[200px] min-h-[40px] flex-1 resize-none bg-transparent py-2 text-[15px] leading-relaxed text-ink-primary placeholder:text-ink-muted disabled:opacity-50"
            aria-label="مربع إدخال الرسالة"
          />

          {/* زر الإرسال / الإيقاف */}
          {isStreaming ? (
            <button
              type="button"
              onClick={onStop}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-500 text-white shadow transition-transform hover:scale-105 active:scale-95"
              aria-label="إيقاف الرد الجاري"
              title="إيقاف"
            >
              <Square className="h-4 w-4" fill="currentColor" />
            </button>
          ) : (
            <button
              type="button"
              onClick={submit}
              disabled={!canSend}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-800 text-white shadow transition-all hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-40 hover:enabled:scale-105 active:scale-95"
              aria-label="إرسال الرسالة"
              title="إرسال"
            >
              {disabled ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <ArrowUp className="h-5 w-5" />
              )}
            </button>
          )}
        </div>

        <p className="mt-2 text-center text-[10px] text-ink-muted">
          قد يخطئ الذكاء الاصطناعي — تحقق من المعلومات المهمة.
        </p>
      </div>
    </div>
  )
}
