import {
  AiProviderError,
  type AiErrorCode,
  type ApiKeys,
  type ChatMessage,
  type ConnectionTestResult,
  type ProviderId,
} from '@/types'
import { FREE_MODE, PROVIDERS } from '@/config/providers'
import { getNexusDeviceId } from '@/services/deviceIdentity'

// ============================================================
// طبقة موحدة للبث والمعالجة لكل المزودين + اختبار الاتصال
// ============================================================

/** رسالة موحّدة تُرسل للمزود */
export interface UnifiedRequestMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

/** خيارات البث */
export interface StreamOptions {
  messages: UnifiedRequestMessage[]
  providerId: ProviderId
  model: string
  apiKeys: ApiKeys
  signal: AbortSignal
  onDelta: (delta: string) => void
}

/** ثوابت عامة */
const REQUEST_TIMEOUT_MS = 90_000
const TEST_TIMEOUT_MS = 15_000

/** تحويل رسائل المحادثة الداخلية إلى رسائل موحدة (مع دمج المرفقات) */
export function toUnifiedMessages(messages: ChatMessage[]): UnifiedRequestMessage[] {
  const out: UnifiedRequestMessage[] = []
  for (const m of messages) {
    if (m.role === 'system' || m.status === 'error' || m.status === 'aborted') continue
    if (m.role === 'assistant' && m.status === 'pending') continue
    let content = m.content
    if (content.trim() === '' && !m.attachments?.length) continue
    if (m.attachments?.length) {
      const blocks = m.attachments
        .map((a) => `<file name="${a.name}">\n${a.content}\n</file>`)
        .join('\n\n')
      content = `${content}\n\n${blocks}`.trim()
    }
    if (content.trim() === '') continue
    out.push({ role: m.role, content })
  }
  return out
}

/** مفتاح API للمزود المحدد */
function getProviderKey(providerId: ProviderId, apiKeys: ApiKeys): string {
  switch (providerId) {
    case 'openai':
      return apiKeys.openai
    case 'anthropic':
      return apiKeys.anthropic
    case 'gemini':
      return apiKeys.gemini
    case 'openrouter':
      return apiKeys.openrouter
    case 'groq':
      return apiKeys.groq
    case 'deepseek':
      return apiKeys.deepseek
    case 'custom':
      return apiKeys.customApiKey
  }
}

/** تحويل أخطاء الشبكة/HTTP إلى خطأ موحد مع كود واضح */
function toProviderError(err: unknown, status?: number): AiProviderError {
  if (err instanceof AiProviderError) return err
  if (err instanceof DOMException && err.name === 'AbortError') {
    return new AiProviderError('ABORTED', 'تم إيقاف الطلب بواسطة المستخدم.')
  }
  if (err instanceof TypeError) {
    return new AiProviderError(
      'CORS',
      'فشل الاتصال بالخادم (قد يكون بسبب CORS أو انقطاع الشبكة). تأكد من صحة العنوان وأن المزود يسمح بالطلبات من المتصفح.',
    )
  }
  if (status === 401 || status === 403) {
    return new AiProviderError('INVALID_KEY', 'مفتاح API غير صالح أو منتهي الصلاحية (خطأ 401/403).')
  }
  if (status === 402) {
    return new AiProviderError('NO_CREDITS', 'انتهى رصيدك المجاني على الخادم — انتقل إلى مفاتيحك الخاصة للمتابعة.')
  }
  if (status === 429) {
    return new AiProviderError('RATE_LIMIT', 'تجاوزت حد الطلبات مؤقتًا (خطأ 429). انتظر قليلًا ثم أعد المحاولة.')
  }
  if (status !== undefined && status >= 400) {
    return new AiProviderError('PROVIDER_ERROR', `خطأ من المزود (HTTP ${status}).`)
  }
  return new AiProviderError('UNKNOWN', err instanceof Error ? err.message : 'خطأ غير معروف.')
}

/** استخراج نص خطأ مفهوم من جسم استجابة المزود */
async function extractErrorMessage(res: Response): Promise<string> {
  try {
    const text = await res.text()
    try {
      const json = JSON.parse(text) as Record<string, unknown>
      const errObj = json.error
      if (typeof errObj === 'string') return errObj
      if (errObj && typeof errObj === 'object') {
        const msg = (errObj as Record<string, unknown>).message
        if (typeof msg === 'string') return msg
      }
      const jsonMsg = json.message
      if (typeof jsonMsg === 'string') return jsonMsg
    } catch {
      /* جسم غير JSON */
    }
    return text.slice(0, 300)
  } catch {
    return `HTTP ${res.status}`
  }
}

/** دمج إشارة الإيقاف مع مهلة زمنية */
function timeoutSignal(signal: AbortSignal, timeoutMs: number): { signal: AbortSignal; cancel: () => void } {
  const ctrl = new AbortController()
  const onAbort = () => ctrl.abort(signal.reason)
  const timer = setTimeout(() => ctrl.abort(new DOMException('timeout', 'TimeoutError')), timeoutMs)
  if (signal.aborted) onAbort()
  else signal.addEventListener('abort', onAbort, { once: true })
  return {
    signal: ctrl.signal,
    cancel: () => {
      clearTimeout(timer)
      signal.removeEventListener('abort', onAbort)
    },
  }
}

// ------------------------------------------------------------
// بروتوكول OpenAI (يشمل OpenRouter / Groq / DeepSeek / Custom / Free)
// ------------------------------------------------------------

interface OpenAiStreamArgs {
  endpoint: string
  apiKey: string
  model: string
  messages: UnifiedRequestMessage[]
  signal: AbortSignal
  onDelta: (delta: string) => void
  extraHeaders?: Record<string, string>
}

async function streamOpenAiCompatible(args: OpenAiStreamArgs): Promise<void> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...args.extraHeaders,
  }
  if (args.apiKey) headers['Authorization'] = `Bearer ${args.apiKey}`

  let res: Response
  try {
    res = await fetch(args.endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: args.model,
        messages: args.messages,
        stream: true,
      }),
      signal: args.signal,
    })
  } catch (err) {
    throw toProviderError(err)
  }

  if (!res.ok || !res.body) {
    const msg = await extractErrorMessage(res)
    throw toProviderError(new Error(msg), res.status)
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let done = false
  while (!done) {
    let chunk: ReadableStreamReadResult<Uint8Array>
    try {
      chunk = await reader.read()
    } catch (err) {
      throw toProviderError(err)
    }
    if (chunk.done) break
    buffer += decoder.decode(chunk.value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''
    for (const rawLine of lines) {
      const line = rawLine.trim()
      if (!line.startsWith('data:')) continue
      const data = line.slice(5).trim()
      if (data === '[DONE]') {
        done = true
        break
      }
      try {
        const json = JSON.parse(data) as {
          choices?: Array<{ delta?: { content?: string | null } }>
        }
        const delta = json.choices?.[0]?.delta?.content
        if (delta) args.onDelta(delta)
      } catch {
        /* سطر SSE غير مكتمل — يتجاهل بأمان */
      }
    }
  }
}

// ------------------------------------------------------------
// بروتوكول Anthropic (SSE خاص)
// ------------------------------------------------------------

async function streamAnthropic(args: {
  apiKey: string
  model: string
  messages: UnifiedRequestMessage[]
  signal: AbortSignal
  onDelta: (delta: string) => void
}): Promise<void> {
  let res: Response
  try {
    res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': args.apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: args.model,
        max_tokens: 4096,
        stream: true,
        system: args.messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n') || undefined,
        messages: args.messages
          .filter((m) => m.role !== 'system')
          .map((m) => ({ role: m.role, content: m.content })),
      }),
      signal: args.signal,
    })
  } catch (err) {
    throw toProviderError(err)
  }

  if (!res.ok || !res.body) {
    const msg = await extractErrorMessage(res)
    throw toProviderError(new Error(msg), res.status)
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let done = false
  while (!done) {
    let chunk: ReadableStreamReadResult<Uint8Array>
    try {
      chunk = await reader.read()
    } catch (err) {
      throw toProviderError(err)
    }
    if (chunk.done) break
    buffer += decoder.decode(chunk.value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''
    for (const rawLine of lines) {
      const line = rawLine.trim()
      if (!line.startsWith('data:')) continue
      const data = line.slice(5).trim()
      try {
        const json = JSON.parse(data) as {
          type?: string
          delta?: { type?: string; text?: string }
        }
        if (json.type === 'content_block_delta' && json.delta?.type === 'text_delta') {
          const text = json.delta.text
          if (text) args.onDelta(text)
        }
        if (json.type === 'message_stop') {
          done = true
          break
        }
      } catch {
        /* يتجاهل بأمان */
      }
    }
  }
}

// ------------------------------------------------------------
// بروتوكول Gemini (streamGenerateContent + alt=sse)
// ------------------------------------------------------------

async function streamGemini(args: {
  apiKey: string
  model: string
  messages: UnifiedRequestMessage[]
  signal: AbortSignal
  onDelta: (delta: string) => void
}): Promise<void> {
  const systemParts = args.messages.filter((m) => m.role === 'system').map((m) => m.content)
  const contents = args.messages
    .filter((m) => m.role !== 'system')
    .map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }))

  const body: Record<string, unknown> = {
    contents,
    generationConfig: { maxOutputTokens: 8192 },
  }
  if (systemParts.length) {
    body.systemInstruction = { parts: systemParts.map((t) => ({ text: t })) }
  }

  let res: Response
  try {
    res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        args.model,
      )}:streamGenerateContent?alt=sse&key=${encodeURIComponent(args.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: args.signal,
      },
    )
  } catch (err) {
    throw toProviderError(err)
  }

  if (!res.ok || !res.body) {
    const msg = await extractErrorMessage(res)
    throw toProviderError(new Error(msg), res.status)
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  while (true) {
    let chunk: ReadableStreamReadResult<Uint8Array>
    try {
      chunk = await reader.read()
    } catch (err) {
      throw toProviderError(err)
    }
    if (chunk.done) break
    buffer += decoder.decode(chunk.value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''
    for (const rawLine of lines) {
      const line = rawLine.trim()
      if (!line.startsWith('data:')) continue
      const data = line.slice(5).trim()
      try {
        const json = JSON.parse(data) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
        }
        const text = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? ''
        if (text) args.onDelta(text)
      } catch {
        /* يتجاهل بأمان */
      }
    }
  }
}

// ------------------------------------------------------------
// الواجهة العامة: بث رسالة من أي مزود
// ------------------------------------------------------------

export async function streamChat(opts: StreamOptions): Promise<void> {
  if (opts.providerId === 'custom' && !opts.apiKeys.custom.baseUrl.trim()) {
    throw new AiProviderError('NO_KEY', 'أدخل عنوان Base URL للمزود المخصص أولًا في الإعدادات.')
  }
  const key = getProviderKey(opts.providerId, opts.apiKeys)
  if (opts.providerId !== 'custom' && !key) {
    throw new AiProviderError('NO_KEY', `أدخل مفتاح API الخاص بـ ${PROVIDERS[opts.providerId].label} من الإعدادات.`)
  }
  if (opts.providerId === 'custom' && !opts.model.trim()) {
    throw new AiProviderError('NO_KEY', 'أدخل اسم النموذج للمزود المخصص (مثل llama3.1).')
  }

  const { signal, cancel } = timeoutSignal(opts.signal, REQUEST_TIMEOUT_MS)
  const unified = { ...opts, signal }

  try {
    switch (opts.providerId) {
      case 'openai':
        await streamOpenAiCompatible({
          endpoint: 'https://api.openai.com/v1/chat/completions',
          apiKey: key,
          model: opts.model,
          messages: opts.messages,
          signal: unified.signal,
          onDelta: opts.onDelta,
        })
        break
      case 'anthropic':
        await streamAnthropic({
          apiKey: key,
          model: opts.model,
          messages: opts.messages,
          signal: unified.signal,
          onDelta: opts.onDelta,
        })
        break
      case 'gemini':
        await streamGemini({
          apiKey: key,
          model: opts.model,
          messages: opts.messages,
          signal: unified.signal,
          onDelta: opts.onDelta,
        })
        break
      case 'openrouter':
        await streamOpenAiCompatible({
          endpoint: 'https://openrouter.ai/api/v1/chat/completions',
          apiKey: key,
          model: opts.model,
          messages: opts.messages,
          signal: unified.signal,
          onDelta: opts.onDelta,
        })
        break
      case 'groq':
        await streamOpenAiCompatible({
          endpoint: 'https://api.groq.com/openai/v1/chat/completions',
          apiKey: key,
          model: opts.model,
          messages: opts.messages,
          signal: unified.signal,
          onDelta: opts.onDelta,
        })
        break
      case 'deepseek':
        await streamOpenAiCompatible({
          endpoint: 'https://api.deepseek.com/chat/completions',
          apiKey: key,
          model: opts.model,
          messages: opts.messages,
          signal: unified.signal,
          onDelta: opts.onDelta,
        })
        break
      case 'custom': {
        const base = opts.apiKeys.custom.baseUrl.replace(/\/+$/, '')
        const path = base.endsWith('/chat/completions') ? '' : '/chat/completions'
        await streamOpenAiCompatible({
          endpoint: `${base}${path}`,
          apiKey: key,
          model: opts.model,
          messages: opts.messages,
          signal: unified.signal,
          onDelta: opts.onDelta,
        })
        break
      }
    }
  } finally {
    cancel()
  }
}

/** بث الوضع المجاني عبر نقطة نهاية الخادم (إن ضُبطت في .env) */
export async function streamFreeMode(opts: {
  messages: UnifiedRequestMessage[]
  signal: AbortSignal
  onDelta: (delta: string) => void
}): Promise<void> {
  if (!FREE_MODE.endpoint) {
    throw new AiProviderError(
      'NO_FREE_ENDPOINT',
      'الوضع المجاني غير مفعّل على هذا الخادم. أضف مفاتيحك الخاصة من الإعدادات للاستمرار.',
    )
  }
  const { signal, cancel } = timeoutSignal(opts.signal, REQUEST_TIMEOUT_MS)
  try {
    await streamOpenAiCompatible({
      endpoint: FREE_MODE.endpoint,
      apiKey: '',
      model: FREE_MODE.model,
      messages: opts.messages,
      signal,
      onDelta: opts.onDelta,
      extraHeaders: { 'X-Nexus-Device': getNexusDeviceId() },
    })
  } finally {
    cancel()
  }
}

// ------------------------------------------------------------
// اختبار الاتصال (Non-streaming، قصير، يقيس زمن الاستجابة)
// ------------------------------------------------------------

export async function testProviderConnection(opts: {
  providerId: ProviderId
  model: string
  apiKeys: ApiKeys
}): Promise<ConnectionTestResult> {
  const started = performance.now()
  const controller = new AbortController()
  let sawDelta = false
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort(new DOMException('Connection test timed out', 'TimeoutError'))
  }, TEST_TIMEOUT_MS)

  try {
    await streamChat({
      messages: [{ role: 'user', content: 'Reply with OK.' }],
      providerId: opts.providerId,
      model: opts.model,
      apiKeys: opts.apiKeys,
      signal: controller.signal,
      onDelta: () => {
        sawDelta = true
        controller.abort(new DOMException('Connection verified', 'AbortError'))
      },
    })

    return {
      ok: sawDelta,
      latencyMs: Math.round(performance.now() - started),
      message: sawDelta
        ? 'نجح الاتصال واستقبلنا أول جزء من الرد.'
        : 'لم يُرجع النموذج أي محتوى. تحقق من اسم النموذج.',
    }
  } catch (err) {
    if (sawDelta) {
      return {
        ok: true,
        latencyMs: Math.round(performance.now() - started),
        message: 'نجح الاتصال واستقبلنا أول جزء من الرد.',
      }
    }

    const message = timedOut
      ? 'انتهت مهلة اختبار الاتصال (15 ثانية). تحقق من الشبكة أو عنوان المزود.'
      : toProviderError(err).message

    return {
      ok: false,
      latencyMs: Math.round(performance.now() - started),
      message,
    }
  } finally {
    clearTimeout(timer)
  }
}

/** خريطة أكواد الأخطاء إلى رسائل عربية جاهزة للعرض */
export const ERROR_MESSAGES: Record<AiErrorCode, string> = {
  NO_KEY: 'المفتاح غير موجود — افتح الإعدادات وأدخل مفتاح API.',
  INVALID_KEY: 'مفتاح API غير صالح — تأكد من نسخه كاملًا.',
  NO_CREDITS: 'انتهى رصيدك المجاني — أضف مفاتيحك الخاصة للمتابعة.',
  NO_FREE_ENDPOINT: 'الوضع المجاني غير مفعّل على هذا الخادم.',
  CORS: 'فشل الاتصال (CORS/شبكة) — تحقق من العنوان والمزود.',
  TIMEOUT: 'انتهت مهلة الطلب — حاول مرة أخرى.',
  NETWORK: 'تعذر الوصول للشبكة.',
  RATE_LIMIT: 'تجاوزت حد الطلبات مؤقتًا — انتظر ثم أعد المحاولة.',
  PROVIDER_ERROR: 'أرجع المزود خطأ — راجع تفاصيل الطلب.',
  ABORTED: 'تم إيقاف الرد.',
  UNKNOWN: 'حدث خطأ غير متوقع.',
}
