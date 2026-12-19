import { useState, type ReactNode } from 'react'
import { Check, Copy } from '@/components/icons'

interface CodeBlockProps {
  language?: string
  /** النص الخام المستخدم للنسخ */
  code: string
  /** عناصر React مميّزة (اختياري — إن لم تُمرر يُعرض النص الخام) */
  children?: ReactNode
}

// ============================================================
// CodeBlock — كتلة كود مع تمييز صياغة وزر نسخ
// ============================================================

export function CodeBlock({ language, code, children }: CodeBlockProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code)
    } catch {
      // بديل للمتصفحات القديمة / السياقات غير الآمنة
      const ta = document.createElement('textarea')
      ta.value = code
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      ta.remove()
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 1600)
  }

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-edge-soft bg-[#0d1424] shadow-sm" dir="ltr">
      <div className="flex items-center justify-between border-b border-white/10 bg-white/5 px-3 py-1.5">
        <span className="font-mono text-xs font-medium text-slate-400">{language ?? 'text'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
          aria-label="نسخ الكود"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              <span className="text-emerald-400">تم النسخ</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>نسخ</span>
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-[13px] leading-relaxed">
        {children !== undefined ? (
          children
        ) : (
          <code className="hljs font-mono whitespace-pre">{code}</code>
        )}
      </pre>
    </div>
  )
}
