import { memo, type ReactNode } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeHighlight from 'rehype-highlight'
import { CodeBlock } from '@/components/CodeBlock'
import type { ChatMessage } from '@/types'
import { ERROR_MESSAGES } from '@/services/aiProvider'
import { AlertTriangle, Check, FileText, OctagonX, User } from '@/components/icons'

// ============================================================
// MessageBubble — فقاعة رسالة: Markdown كامل + جداول + بث فوري
// ============================================================

/** استخراج النص الخام من شجرة hast (لزر النسخ) */
function hastText(node: unknown): string {
  if (!node || typeof node !== 'object') return ''
  const n = node as { type?: string; value?: string; children?: unknown[] }
  if (n.type === 'text' && typeof n.value === 'string') return n.value
  if (Array.isArray(n.children)) return n.children.map(hastText).join('')
  return ''
}

/** عقدة hast مبسطة لأغراض استخراج اللغة والنص */
interface HastElement {
  tagName?: string
  properties?: { className?: unknown }
  children?: unknown[]
}

function errorBadge(code: keyof typeof ERROR_MESSAGES) {
  const labels: Record<string, string> = {
    NO_KEY: 'مفتاح مفقود',
    INVALID_KEY: 'مفتاح غير صالح',
    NO_CREDITS: 'انتهى الرصيد',
    NO_FREE_ENDPOINT: 'الوضع المجاني غير مفعّل',
    CORS: 'فشل الاتصال (CORS)',
    TIMEOUT: 'انتهت المهلة',
    NETWORK: 'خطأ شبكة',
    RATE_LIMIT: 'حد الطلبات',
    PROVIDER_ERROR: 'خطأ المزود',
    ABORTED: 'تم الإيقاف',
    UNKNOWN: 'خطأ غير متوقع',
  }
  return labels[code] ?? code
}

interface MessageBubbleProps {
  message: ChatMessage
}

export const MessageBubble = memo(function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === 'user'
  const isStreaming = message.status === 'streaming'
  const isPending = message.status === 'pending'

  return (
    <div
      className={`animate-fade-up flex w-full gap-3 px-4 py-3 sm:px-6 ${
        isUser ? 'justify-end' : 'justify-start'
      }`}
    >
      {/* صورة رمزية للمساعد */}
      {!isUser && (
        <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-800 text-white shadow-sm">
          <span className="text-[10px] font-bold">AI</span>
        </div>
      )}

      <div
        className={`max-w-[85%] min-w-0 sm:max-w-[75%] ${
          isUser
            ? 'rounded-2xl rounded-te-md bg-brand-800 text-white shadow-sm'
            : 'rounded-2xl rounded-ts-md border border-edge-soft bg-surface-secondary shadow-sm'
        } px-4 py-3`}
      >
        {/* المرفقات */}
        {message.attachments && message.attachments.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-1.5">
            {message.attachments.map((a) => (
              <span
                key={a.id}
                className="inline-flex items-center gap-1 rounded-lg bg-white/20 px-2 py-1 text-[11px] font-medium"
              >
                <FileText className="h-3 w-3" />
                {a.name}
                <span className="opacity-70">({Math.max(1, Math.round(a.sizeBytes / 1024))}KB)</span>
              </span>
            ))}
          </div>
        )}

        {/* المحتوى */}
        {message.content ? (
          isUser ? (
            <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed">{message.content}</p>
          ) : (
            <div className="markdown-body text-[15px]">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeHighlight]}
                components={{
                  pre: ({ children }) => {
                    // children هنا عقدة hast (عنصر <code>) بعد rehype-highlight
                    const child = (Array.isArray(children) ? children[0] : children) as
                      | HastElement
                      | undefined
                    if (child && typeof child === 'object' && Array.isArray(child.children)) {
                      const classes = child.properties?.className
                      const classList =
                        typeof classes === 'string'
                          ? classes
                          : Array.isArray(classes)
                            ? classes.join(' ')
                            : ''
                      const lang = /language-(\w+)/.exec(classList)?.[1]
                      const raw = child.children.map(hastText).join('').replace(/\n$/, '')
                      if (raw) {
                        return (
                          <CodeBlock language={lang} code={raw}>
                            <code className={`hljs font-mono whitespace-pre ${classList}`}>{raw}</code>
                          </CodeBlock>
                        )
                      }
                    }
                    return <pre>{children as ReactNode}</pre>
                  },
                }}
              >
                {message.content}
              </ReactMarkdown>
              {isStreaming && (
                <span className="ms-1 inline-block h-4 w-2 translate-y-0.5 animate-pulse rounded-sm bg-brand-500 align-middle" />
              )}
            </div>
          )
        ) : isPending ? (
          <div className="flex items-center gap-1.5 py-1" role="status" aria-label="جارٍ التفكير">
            <span className="typing-dot h-2 w-2 rounded-full bg-brand-500" />
            <span className="typing-dot h-2 w-2 rounded-full bg-brand-500" />
            <span className="typing-dot h-2 w-2 rounded-full bg-brand-500" />
          </div>
        ) : null}

        {/* حالة الإيقاف */}
        {message.status === 'aborted' && message.content && (
          <div className="mt-2 flex items-center gap-1.5 text-xs text-ink-muted">
            <OctagonX className="h-3.5 w-3.5" />
            <span>تم إيقاف الرد</span>
          </div>
        )}
        {message.status === 'aborted' && !message.content && (
          <div className="flex items-center gap-1.5 text-xs text-ink-muted">
            <OctagonX className="h-3.5 w-3.5" />
            <span>{message.content || 'تم إيقاف الطلب.'}</span>
          </div>
        )}

        {/* الخطأ */}
        {message.status === 'error' && message.error && (
          <div className="mt-2 flex items-start gap-2 rounded-lg border border-red-300/50 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-950/40 dark:text-red-300">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="min-w-0">
              <div className="font-semibold">
                {errorBadge(message.error.code)} — {ERROR_MESSAGES[message.error.code]}
              </div>
              {message.error.message && (
                <div className="mt-0.5 break-words opacity-80">{message.error.message}</div>
              )}
            </div>
          </div>
        )}

        {/* تعريف النموذج */}
        {!isUser && message.status === 'complete' && message.model && (
          <div className="mt-2 flex items-center gap-1 text-[10px] font-medium text-ink-muted">
            <Check className="h-3 w-3 text-emerald-500" />
            {message.provider && <span>{message.provider}</span>}
            <span className="opacity-60">· {message.model}</span>
          </div>
        )}
      </div>

      {/* صورة رمزية للمستخدم */}
      {isUser && (
        <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-tertiary border border-edge-soft text-ink-secondary">
          <User className="h-4 w-4" />
        </div>
      )}
    </div>
  )
})
