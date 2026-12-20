import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowUp, BrainCircuit, CheckCircle2, CircleAlert, Code2, Database, LoaderCircle, Plus, ShieldCheck, Sparkles, Terminal, Trash2 } from 'lucide-react'

type ModelStatus = {
  product: string
  model_ready: boolean
  checkpoint_loaded: boolean
  training_steps: number
  rag_documents: number
  provider: string
  external_model: boolean
  note?: string
}
type Message = { role: 'user' | 'assistant'; content: string }
const fallback: ModelStatus = {
  product: 'ZERO AI', model_ready: false, checkpoint_loaded: false,
  training_steps: 0, rag_documents: 0, provider: 'native-zero-ai',
  external_model: false, note: 'تعذر قراءة حالة المحرك.'
}

export default function ZeroAI() {
  const [status, setStatus] = useState<ModelStatus>(fallback)
  const [statusLoading, setStatusLoading] = useState(true)
  const [messages, setMessages] = useState<Message[]>([])
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const endRef = useRef<HTMLDivElement>(null)

  async function refreshStatus() {
    try {
      const response = await fetch('/api/zero-ai/status', { cache: 'no-store' })
      if (!response.ok) throw new Error('تعذر فحص حالة ZERO AI')
      setStatus(await response.json() as ModelStatus)
    } catch {
      setStatus(fallback)
    } finally {
      setStatusLoading(false)
    }
  }

  useEffect(() => { void refreshStatus() }, [])
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [messages, sending])

  async function send(event: FormEvent) {
    event.preventDefault()
    const content = draft.trim()
    if (!content || sending || !status.model_ready) return
    const next = [...messages, { role: 'user' as const, content }]
    setMessages(next)
    setDraft('')
    setError('')
    setSending(true)
    try {
      const response = await fetch('/api/zero-ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: content, history: messages.slice(-12), max_new_tokens: 180, temperature: 0.7, use_rag: true })
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.detail || 'تعذر الحصول على رد من المحرك.')
      setMessages([...next, { role: 'assistant', content: data.answer || 'لم يُرجع النموذج نصاً.' }])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ غير متوقع.')
      setMessages(messages)
      setDraft(content)
    } finally {
      setSending(false)
      void refreshStatus()
    }
  }

  function newChat() { setMessages([]); setDraft(''); setError('') }

  return <main className="zeroai-chat-page" dir="rtl">
    <aside className="zeroai-sidebar">
      <a className="zeroai-brand" href="/"><span>ZERO</span> DAY <i>AI</i></a>
      <button className="zeroai-new-chat" onClick={newChat}><Plus size={17}/> محادثة جديدة</button>
      <div className="zeroai-side-label">WORKSPACE</div>
      <div className="zeroai-side-item active"><BrainCircuit size={17}/> ZERO AI Chat</div>
      <div className="zeroai-side-bottom">
        <div className="zeroai-side-model"><span className={status.model_ready ? 'ready' : ''}/><div><b>Native model</b><small>{status.model_ready ? 'جاهز للمحادثة' : 'بانتظار التدريب'}</small></div></div>
        <a href="https://github.com/zen66554435-max/ZERO-DAY-OFFICIAL/tree/main/zero-ai" target="_blank" rel="noreferrer"><Code2 size={15}/> مستودع التطوير</a>
        <a href="/" className="zeroai-back">العودة إلى ZERO DAY</a>
      </div>
    </aside>
    <section className="zeroai-chat-main">
      <header className="zeroai-chat-header">
        <div><div className="zeroai-chat-title"><BrainCircuit size={20}/> ZERO AI <span>FOUNDATION</span></div><small>نموذج لغوي مستقل من تطوير ZERO DAY</small></div>
        <div className="zeroai-header-state"><i className={status.model_ready ? 'ready' : ''}/>{statusLoading ? 'جارٍ الفحص' : status.model_ready ? 'المحرك متاح' : 'مرحلة التأسيس'}</div>
      </header>
      <div className="zeroai-conversation">
        {messages.length === 0 ? <div className="zeroai-welcome">
          <div className="zeroai-welcome-icon"><Sparkles size={29}/></div>
          <div className="zeroai-welcome-kicker">ZERO DAY RESEARCH INITIATIVE</div>
          <h1>مرحباً، أنا <span>ZERO AI</span></h1>
          <p>واجهة المساعد المستقل قيد التجهيز. صُممت لتعمل على محرك ZERO AI المحلي دون الاستعانة بمزود نماذج خارجي.</p>
          <div className="zeroai-feature-grid">
            <article><Code2/><b>البرمجة</b><small>مساعدة تقنية بعد تفعيل النموذج</small></article>
            <article><ShieldCheck/><b>الأمن السيبراني</b><small>بحث أمني مسؤول</small></article>
            <article><Database/><b>قاعدة المعرفة</b><small>RAG للمصادر المعتمدة</small></article>
          </div>
          {!status.model_ready && <div className="zeroai-not-ready"><CircleAlert size={19}/><div><b>المحادثة غير مفعّلة بعد</b><p>خادم API يعمل، لكن لا يوجد checkpoint مدرّب ومعتمد. لن نعرض ردوداً وهمية من أوزان عشوائية.</p></div></div>}
        </div> : <div className="zeroai-messages">{messages.map((message, index) => <article key={index} className={'zeroai-message '+message.role}><div className="zeroai-message-avatar">{message.role === 'assistant' ? <BrainCircuit size={17}/> : 'أنت'}</div><div className="zeroai-message-body"><b>{message.role === 'assistant' ? 'ZERO AI' : 'أنت'}</b><p>{message.content}</p></div></article>)}{sending && <div className="zeroai-typing"><LoaderCircle size={16}/> ZERO AI يكتب…</div>}<div ref={endRef}/></div>}
      </div>
      <div className="zeroai-composer-wrap">
        {error && <div className="zeroai-error"><CircleAlert size={15}/>{error}</div>}
        {!status.model_ready && <div className="zeroai-composer-lock"><ShieldCheck size={16}/> سيتم فتح الكتابة فور اعتماد أول checkpoint بعد التدريب والتقييم.</div>}
        <form className="zeroai-composer" onSubmit={send}>
          <textarea value={draft} onChange={e => setDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (status.model_ready) void send(e as unknown as FormEvent) } }} placeholder={status.model_ready ? 'اكتب رسالتك إلى ZERO AI…' : 'المحادثة تنتظر تفعيل النموذج'} rows={2} disabled={!status.model_ready || sending}/>
          <button type="submit" disabled={!status.model_ready || sending || !draft.trim()} aria-label="إرسال الرسالة">{sending ? <LoaderCircle size={18}/> : <ArrowUp size={19}/>}</button>
        </form>
        <div className="zeroai-composer-foot"><span><ShieldCheck size={13}/> لا توجد نماذج خارجية</span><span>AR / EN · ZERO AI NATIVE</span></div>
      </div>
      <footer className="zeroai-chat-footer"><div><span>CHECKPOINT</span><b>{status.checkpoint_loaded ? 'LOADED' : 'NOT LOADED'}</b></div><div><span>TRAINING STEPS</span><b>{status.training_steps.toLocaleString('en')}</b></div><div><span>RAG DOCUMENTS</span><b>{status.rag_documents.toLocaleString('en')}</b></div><div><span>INFERENCE</span><b>{status.model_ready ? 'ENABLED' : 'LOCKED'}</b></div></footer>
    </section>
  </main>
}
