import { useEffect, useRef } from 'react'
import { MessageBubble } from '@/components/MessageBubble'
import { MessageSquare, Sparkles, Bot, Zap, KeyRound, FileJson, FileText } from '@/components/icons'
import type { Conversation, OperationMode, ProviderId } from '@/types'
import { PROVIDERS, FREE_MODE } from '@/config/providers'
import { exportConversationJson, exportConversationMarkdown } from '@/services/exportService'

// ============================================================
// ChatArea — منطقة المحادثة: رسائل + تمرير ذكي + تصدير
// ============================================================

interface ChatAreaProps {
  conversation: Conversation | null
  mode: OperationMode
  providerId: ProviderId
  model: string
  isStreaming: boolean
  onSuggestionClick: (prompt: string) => void
}

const SUGGESTIONS: Array<{ icon: typeof Sparkles; label: string; prompt: string }> = [
  {
    icon: Sparkles,
    label: 'اكتب مقالًا قصيرًا عن الذكاء الاصطناعي',
    prompt: 'اكتب مقالًا قصيرًا وممتعًا (300 كلمة) عن مستقبل الذكاء الاصطناعي في التعليم.',
  },
  {
    icon: Bot,
    label: 'اشرح لي مفهومًا برمجيًا',
    prompt: 'اشرح لي الفرق بين REST وGraphQL مع أمثلة كود بسيطة في TypeScript.',
  },
  {
    icon: Zap,
    label: 'أنشئ دالة برمجية',
    prompt: 'أنشئ دالة Python تحسب المتوسط المرجح لقائمة أرقام مع اختبارات unit test.',
  },
  {
    icon: KeyRound,
    label: 'لخص نصًا طويلًا',
    prompt: 'ما أفضل طريقة لتلخيص نص طويل إلى نقاط رئيسية؟ أعطني خطوات عملية.',
  },
]

export function ChatArea({ conversation, mode, providerId, model, isStreaming, onSuggestionClick }: ChatAreaProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const stickToBottomRef = useRef(true)
  const lastMessageCountRef = useRef(0)

  // التمرير الذكي: يلتصق بالأسفل إلا إذا قام المستخدم بالتمرير لأعلى
  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const onScroll = () => {
      const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
      stickToBottomRef.current = distanceFromBottom < 120
    }
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const el = scrollRef.current
    if (!el || !conversation) return
    const count = conversation.messages.length
    const isNewMessage = count !== lastMessageCountRef.current
    lastMessageCountRef.current = count
    if (isNewMessage || isStreaming) {
      if (stickToBottomRef.current) el.scrollTo({ top: el.scrollHeight })
    }
  }, [conversation, isStreaming])

  if (!conversation) {
    return (
      <div className="flex flex-1 items-center justify-center text-ink-muted">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5" />
          <span>اختر محادثة أو أنشئ واحدة جديدة</span>
        </div>
      </div>
    )
  }

  const hasMessages = conversation.messages.length > 0
  const providerLabel =
    mode === 'free' ? `الوضع المجاني (${FREE_MODE.model})` : PROVIDERS[providerId].label

  return (
    <div className="relative flex min-w-0 flex-1 flex-col">
      {/* أزرار التصدير */}
      {hasMessages && (
        <div className="absolute end-4 top-3 z-10 flex gap-1.5 print:hidden">
          <button
            type="button"
            onClick={() => exportConversationMarkdown(conversation)}
            className="flex items-center gap-1 rounded-lg border border-edge-soft bg-surface-secondary px-2.5 py-1.5 text-[11px] font-medium text-ink-secondary shadow-sm transition-colors hover:border-brand-300 hover:text-brand-700"
            title="تصدير المحادثة بصيغة Markdown"
          >
            <FileText className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Markdown</span>
          </button>
          <button
            type="button"
            onClick={() => exportConversationJson(conversation)}
            className="flex items-center gap-1 rounded-lg border border-edge-soft bg-surface-secondary px-2.5 py-1.5 text-[11px] font-medium text-ink-secondary shadow-sm transition-colors hover:border-brand-300 hover:text-brand-700"
            title="تصدير المحادثة بصيغة JSON"
          >
            <FileJson className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">JSON</span>
          </button>
        </div>
      )}

      {/* الرسائل */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto" dir="auto">
        {!hasMessages ? (
          <div className="flex h-full flex-col items-center justify-center px-6 py-10">
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-800 text-white shadow-lg">
              <Sparkles className="h-7 w-7" />
            </div>
            <h2 className="mb-1.5 text-xl font-bold text-ink-primary sm:text-2xl">
              كيف أساعدك اليوم؟
            </h2>
            <p className="mb-8 max-w-md text-center text-sm text-ink-muted">
              ابدأ محادثة مع {providerLabel} — النموذج الحالي:{' '}
              <span className="font-semibold text-brand-600 dark:text-brand-400" dir="ltr">
                {mode === 'free' ? FREE_MODE.model : model || '—'}
              </span>
            </p>
            <div className="grid w-full max-w-2xl gap-2.5 sm:grid-cols-2">
              {SUGGESTIONS.map(({ icon: Icon, label, prompt }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => onSuggestionClick(prompt)}
                  className="group flex items-start gap-3 rounded-xl border border-edge-soft bg-surface-secondary p-3.5 text-start shadow-sm transition-all hover:border-brand-300 hover:bg-surface-tertiary hover:shadow"
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600 transition-colors group-hover:bg-brand-800 group-hover:text-white dark:bg-white/5 dark:text-brand-400">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-semibold text-ink-primary">
                      {label}
                    </span>
                    <span className="mt-0.5 block line-clamp-2 text-[11px] leading-snug text-ink-muted">
                      {prompt}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-1 py-6">
            {conversation.messages.map((m) => (
              <MessageBubble key={m.id} message={m} />
            ))}
            <div className="h-2" />
          </div>
        )}
      </div>

      {/* تدرج سفلي أثناء البث */}
      {isStreaming && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-surface-primary to-transparent" />
      )}
    </div>
  )
}
