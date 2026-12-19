import type { Conversation } from '@/types'

// ============================================================
// تصدير المحادثات: JSON / Markdown + تنزيل محلي آمن
// ============================================================

function download(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

/** تصدير محادثة واحدة بصيغة JSON */
export function exportConversationJson(conversation: Conversation): void {
  const name = `nexus-chat-${conversation.id}.json`
  download(name, JSON.stringify(conversation, null, 2), 'application/json')
}

/** تصدير كل المحادثات بصيغة JSON */
export function exportAllConversationsJson(conversations: Conversation[]): void {
  download(
    `nexus-all-chats-${new Date().toISOString().slice(0, 10)}.json`,
    JSON.stringify(conversations, null, 2),
    'application/json',
  )
}

/** تحويل محادثة إلى Markdown */
export function conversationToMarkdown(conversation: Conversation): string {
  const lines: string[] = [
    `# ${conversation.title}`,
    '',
    `> تم التصدير من Nexus AI — ${new Date(conversation.createdAt).toLocaleString('ar')}`,
    '',
  ]
  for (const m of conversation.messages) {
    const who = m.role === 'user' ? '## 🧑 المستخدم' : '## 🤖 المساعد'
    lines.push(who, '', m.content, '')
    if (m.status === 'error' && m.error) {
      lines.push(`> ⚠️ خطأ (${m.error.code}): ${m.error.message}`, '')
    }
    if (m.attachments?.length) {
      lines.push('**المرفقات:**', '')
      for (const a of m.attachments) {
        lines.push(`- \`${a.name}\` (${Math.round(a.sizeBytes / 1024)} كيلوبايت)`)
      }
      lines.push('')
    }
  }
  return lines.join('\n')
}

/** تصدير محادثة بصيغة Markdown */
export function exportConversationMarkdown(conversation: Conversation): void {
  const name = `nexus-chat-${conversation.id}.md`
  download(name, conversationToMarkdown(conversation), 'text/markdown')
}

/** مسح جميع البيانات المخزنة محليًا (محادثات + مفاتيح + إعدادات) */
export function wipeAllLocalData(): void {
  const keysToDrop: string[] = []
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i)
      if (key && key.startsWith('nexus.')) keysToDrop.push(key)
    }
  } catch {
    /* يتجاهل */
  }
  for (const key of keysToDrop) {
    try {
      window.localStorage.removeItem(key)
    } catch {
      /* يتجاهل */
    }
  }
}
