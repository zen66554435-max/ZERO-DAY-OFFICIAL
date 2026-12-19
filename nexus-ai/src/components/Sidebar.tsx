import { useMemo, useState, type FormEvent } from 'react'
import {
  Check,
  KeyRound,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  Settings2,
  Trash2,
  X,
} from '@/components/icons'
import type { Conversation, OperationMode } from '@/types'
import { CreditBadge } from '@/components/CreditBadge'

// ============================================================
// Sidebar — شريط جانبي قابل للطي: محادثات + رصيد + إعدادات
// ============================================================

interface SidebarProps {
  open: boolean
  onClose: () => void
  conversations: Conversation[]
  activeId: string
  onSelect: (id: string) => void
  onNew: () => void
  onDelete: (id: string) => void
  onRename: (id: string, title: string) => void
  onOpenSettings: () => void
  remainingCredits: number
  totalCredits: number
  mode: OperationMode
}

export function Sidebar(props: SidebarProps) {
  const {
    open,
    onClose,
    conversations,
    activeId,
    onSelect,
    onNew,
    onDelete,
    onRename,
    onOpenSettings,
    remainingCredits,
    totalCredits,
    mode,
  } = props

  const [search, setSearch] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editTitle, setEditTitle] = useState('')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return conversations
    return conversations.filter((c) => {
      const inTitle = c.title.toLowerCase().includes(q)
      const inMessages = c.messages.some((m) => m.content.toLowerCase().includes(q))
      return inTitle || inMessages
    })
  }, [conversations, search])

  const startEdit = (id: string, title: string) => {
    setEditingId(id)
    setEditTitle(title)
  }

  const commitEdit = (e: FormEvent) => {
    e.preventDefault()
    if (editingId) onRename(editingId, editTitle)
    setEditingId(null)
  }

  return (
    <>
      {/* خلفية معتمة على الجوال */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/40 backdrop-blur-sm md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 start-0 z-40 flex w-72 flex-col border-e border-edge-soft bg-surface-secondary transition-transform duration-300 md:static md:translate-x-0 ${
          open ? 'translate-x-0' : 'rtl:translate-x-full ltr:-translate-x-full md:rtl:translate-x-0 md:ltr:translate-x-0'
        }`}
        aria-label="الشريط الجانبي"
      >
        {/* رأس الشريط */}
        <div className="flex items-center justify-between gap-2 border-b border-edge-soft px-4 py-3.5">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-800 text-white shadow">
              <MessageSquare className="h-4 w-4" />
            </div>
            <span className="text-sm font-extrabold tracking-tight text-ink-primary">Nexus AI</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-tertiary hover:text-ink-primary md:hidden"
            aria-label="إغلاق الشريط الجانبي"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* محادثة جديدة + بحث */}
        <div className="space-y-2.5 px-3 py-3">
          <button
            type="button"
            onClick={onNew}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-800 px-3 py-2.5 text-sm font-bold text-white shadow transition-all hover:bg-brand-700 active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" />
            محادثة جديدة
          </button>
          <div className="relative">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث في المحادثات…"
              className="w-full rounded-xl border border-edge-soft bg-surface-primary py-2 pe-3 ps-9 text-xs text-ink-primary placeholder:text-ink-muted focus:border-brand-400"
              aria-label="بحث في المحادثات"
            />
          </div>
        </div>

        {/* قائمة المحادثات */}
        <nav className="flex-1 overflow-y-auto px-3 pb-2" aria-label="قائمة المحادثات">
          {filtered.length === 0 ? (
            <p className="px-2 py-6 text-center text-xs text-ink-muted">
              {conversations.length === 0 ? 'لا توجد محادثات بعد' : 'لا نتائج مطابقة للبحث'}
            </p>
          ) : (
            <ul className="space-y-1">
              {filtered.map((c) => {
                const isActive = c.id === activeId
                const isEditing = editingId === c.id
                return (
                  <li key={c.id}>
                    {isEditing ? (
                      <form onSubmit={commitEdit} className="flex items-center gap-1">
                        <input
                          autoFocus
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          onBlur={commitEdit}
                          className="min-w-0 flex-1 rounded-lg border border-brand-400 bg-surface-primary px-2 py-1.5 text-xs text-ink-primary"
                          aria-label="اسم المحادثة الجديد"
                        />
                        <button
                          type="submit"
                          className="rounded-md p-1.5 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                          aria-label="حفظ الاسم"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    ) : (
                      <div
                        className={`group flex items-center gap-1 rounded-xl px-2.5 py-2 transition-colors ${
                          isActive
                            ? 'bg-brand-100 text-brand-900 dark:bg-white/10 dark:text-brand-300'
                            : 'text-ink-secondary hover:bg-surface-tertiary'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onSelect(c.id)}
                          className="min-w-0 flex-1 truncate text-start text-xs font-medium"
                          title={c.title}
                        >
                          {c.title}
                          <span className="ms-1.5 text-[10px] font-normal opacity-50">
                            {c.messages.length}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(c.id, c.title)}
                          className="rounded-md p-1 opacity-0 transition-opacity hover:bg-white/50 group-hover:opacity-100 dark:hover:bg-white/10"
                          aria-label={`إعادة تسمية ${c.title}`}
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(c.id)}
                          className="rounded-md p-1 text-red-500 opacity-0 transition-opacity hover:bg-red-50 group-hover:opacity-100 dark:hover:bg-red-950/40"
                          aria-label={`حذف ${c.title}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </nav>

        {/* تذييل: الرصيد + الإعدادات */}
        <div className="space-y-3 border-t border-edge-soft px-4 py-4">
          <CreditBadge remaining={remainingCredits} total={totalCredits} mode={mode} />
          <button
            type="button"
            onClick={onOpenSettings}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-edge-soft bg-surface-primary px-3 py-2.5 text-xs font-bold text-ink-primary shadow-sm transition-colors hover:border-brand-300 hover:text-brand-700"
          >
            <KeyRound className="h-4 w-4 text-brand-600" />
            مفاتيح API والإعدادات
          </button>
          <p className="flex items-center gap-1 text-center text-[10px] leading-relaxed text-ink-muted">
            <Settings2 className="h-3 w-3 shrink-0" />
            تُخزن مفاتيحك محليًا في متصفحك فقط ولا تُرسل إلا للمزود الذي تختاره.
          </p>
        </div>
      </aside>
    </>
  )
}
