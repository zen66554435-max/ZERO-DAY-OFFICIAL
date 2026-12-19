import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Menu, MessageSquare } from '@/components/icons'
import { Sidebar } from '@/components/Sidebar'
import { ChatArea } from '@/components/ChatArea'
import { InputBar } from '@/components/InputBar'
import { SettingsModal } from '@/components/SettingsModal'
import { OutOfCreditsModal } from '@/components/OutOfCreditsModal'
import { ThemeToggle } from '@/components/ThemeToggle'
import { CreditBadge } from '@/components/CreditBadge'
import { useTheme } from '@/hooks/useTheme'
import { useCredits } from '@/hooks/useCredits'
import { useApiKeys } from '@/hooks/useApiKeys'
import { useChat } from '@/hooks/useChat'
import { useLocalStorage } from '@/hooks/useLocalStorage'
import { PROVIDERS } from '@/config/providers'
import type { OperationMode, ProviderId } from '@/types'

// ============================================================
// App — الجذر: يجمع كل الطبقات (رصيد + مفاتيح + محادثات + ثيم)
// ============================================================

export default function App() {
  // الثيم
  const { theme, toggle: toggleTheme } = useTheme()

  // الرصيد المجاني
  const credits = useCredits()

  // مفاتيح BYOK
  const { keys, setKey, setCustomConfig, clearAll: clearKeys, hasAnyKey } = useApiKeys()

  // اختيار المزود والنموذج (محفوظ محليًا)
  const [mode, setMode] = useLocalStorage<OperationMode>(
    'nexus.mode',
    credits.freeModeAvailable ? 'free' : 'byok',
  )
  const [providerId, setProviderId] = useLocalStorage<ProviderId>('nexus.provider', 'openai')
  const [model, setModel] = useLocalStorage<string>('nexus.model', PROVIDERS.openai.models[0].id)

  // نوافذ وحالة واجهة
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth >= 768)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [outOfCreditsOpen, setOutOfCreditsOpen] = useState(false)
  /** نص مسبق يُحقن في شريط الإدخال (من بطاقات الاقتراحات) */
  const [prefill, setPrefill] = useState<string | null>(null)

  // فتح لوحة انتهاء الرصيد عند محاولة الإرسال بدون رصيد
  const handleOutOfCredits = useCallback(() => {
    setOutOfCreditsOpen(true)
  }, [])

  // المحادثات والبث
  const chat = useChat({
    mode,
    providerId,
    model,
    apiKeys: keys,
    credits,
    onOutOfCredits: handleOutOfCredits,
  })

  // تفعيل لوحة انتهاء الرصيد تلقائيًا مرة واحدة فقط عند نفاد الرصيد
  const creditsShownRef = useRef(false)
  useEffect(() => {
    if (mode === 'free' && credits.remaining === 0 && !creditsShownRef.current) {
      creditsShownRef.current = true
      setOutOfCreditsOpen(true)
    }
  }, [mode, credits.remaining])

  // إذا اختار المستخدم BYOK دون مفتاح وحاول الإرسال — تفتح الإعدادات تلقائيًا
  const handleSend = useCallback(
    (text: string, attachments: Parameters<typeof chat.send>[1]) => {
      if (mode === 'byok') {
        const p = providerId
        const hasKey =
          (p !== 'custom' && Boolean(keys[p as 'openai'])) ||
          (p === 'custom' && Boolean(keys.custom.baseUrl))
        if (!hasKey) {
          setSettingsOpen(true)
          return
        }
      }
      chat.send(text, attachments)
    },
    [mode, providerId, keys, chat],
  )

  const providerLabel = useMemo(
    () => (mode === 'free' ? 'الوضع المجاني' : PROVIDERS[providerId].label),
    [mode, providerId],
  )

  return (
    <div className="flex h-screen w-full overflow-hidden bg-surface-primary">
      {/* الشريط الجانبي */}
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        conversations={chat.conversations}
        activeId={chat.activeId}
        onSelect={(id) => {
          chat.setActiveId(id)
          if (window.innerWidth < 768) setSidebarOpen(false)
        }}
        onNew={() => {
          chat.newConversation()
          if (window.innerWidth < 768) setSidebarOpen(false)
        }}
        onDelete={chat.deleteConversation}
        onRename={chat.renameConversation}
        onOpenSettings={() => setSettingsOpen(true)}
        remainingCredits={credits.remaining}
        totalCredits={credits.total}
        mode={mode}
      />

      {/* المنطقة الرئيسية */}
      <main className="flex min-w-0 flex-1 flex-col">
        {/* الشريط العلوي */}
        <header className="flex items-center gap-2.5 border-b border-edge-soft bg-surface-primary/95 px-3 py-2.5 backdrop-blur sm:px-4">
          <button
            type="button"
            onClick={() => setSidebarOpen((s) => !s)}
            className="rounded-lg p-2 text-ink-secondary transition-colors hover:bg-surface-tertiary hover:text-ink-primary"
            aria-label="فتح/إغلاق الشريط الجانبي"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-brand-800 text-white shadow-sm md:hidden">
              <MessageSquare className="h-3.5 w-3.5" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-extrabold text-ink-primary">
                {chat.activeConversation?.title ?? 'Nexus AI'}
              </h1>
              <p className="truncate text-[10px] text-ink-muted" dir="auto">
                {providerLabel}
                {mode === 'byok' && (
                  <>
                    {' · '}
                    <span dir="ltr">{model || '—'}</span>
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="ms-auto flex items-center gap-2.5">
            <div className="hidden sm:block">
              <CreditBadge remaining={credits.remaining} total={credits.total} mode={mode} compact />
            </div>
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
          </div>
        </header>

        {/* المحادثة */}
        <ChatArea
          conversation={chat.activeConversation}
          mode={mode}
          providerId={providerId}
          model={model}
          isStreaming={chat.isStreaming}
          onSuggestionClick={(prompt) => setPrefill(prompt)}
        />

        {/* الإدخال */}
        <InputBar
          onSend={handleSend}
          onStop={chat.stop}
          isStreaming={chat.isStreaming}
          prefill={prefill}
          onPrefillConsumed={() => setPrefill(null)}
          placeholder={
            mode === 'free' && credits.remaining <= 0
              ? 'انتهى رصيدك المجاني — أضف مفتاحك من الإعدادات للمتابعة…'
              : mode === 'byok' && !hasAnyKey
                ? 'أضف مفتاح API من الإعدادات لبدء الدردشة…'
                : undefined
          }
        />
      </main>

      {/* النوافذ المنبثقة */}
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        mode={mode}
        onModeChange={setMode}
        providerId={providerId}
        onProviderChange={setProviderId}
        model={model}
        onModelChange={setModel}
        apiKeys={keys}
        onApiKeyChange={setKey}
        onCustomConfigChange={setCustomConfig}
        onClearKeys={clearKeys}
        freeModeAvailable={credits.freeModeAvailable}
        remainingCredits={credits.remaining}
        totalCredits={credits.total}
        onResetCredits={credits.reset}
        onClearAllData={chat.clearAllConversations}
      />
      <OutOfCreditsModal
        open={outOfCreditsOpen}
        onClose={() => setOutOfCreditsOpen(false)}
        onOpenSettings={() => setSettingsOpen(true)}
      />
    </div>
  )
}
