// ============================================================
// الأنواع المركزية للمنصة (Strict Mode)
// ============================================================

/** دور الرسالة */
export type MessageRole = 'user' | 'assistant' | 'system'

/** حالة الرسالة */
export type MessageStatus = 'pending' | 'streaming' | 'complete' | 'aborted' | 'error'

/** مرفق نصي/كود يُلحق بالمحادثة */
export interface MessageAttachment {
  id: string
  name: string
  content: string
  sizeBytes: number
}

/** رسالة محادثة واحدة */
export interface ChatMessage {
  id: string
  role: MessageRole
  content: string
  createdAt: number
  status: MessageStatus
  provider?: ProviderId
  model?: string
  error?: { code: AiErrorCode; message: string }
  attachments?: MessageAttachment[]
}

/** محادثة كاملة */
export interface Conversation {
  id: string
  title: string
  createdAt: number
  updatedAt: number
  messages: ChatMessage[]
}

// ------------------------------------------------------------
// المزودون
// ------------------------------------------------------------

export type ProviderId =
  | 'openai'
  | 'anthropic'
  | 'gemini'
  | 'openrouter'
  | 'groq'
  | 'deepseek'
  | 'custom'

/** وضع التشغيل: مجاني (خادم اختياري) أو BYOK */
export type OperationMode = 'free' | 'byok'

/** إعدادات مزود مخصص متوافق مع OpenAI */
export interface CustomProviderConfig {
  baseUrl: string
  model: string
}

/** حزمة مفاتيح API المخزنة محليًا */
export interface ApiKeys {
  openai: string
  anthropic: string
  gemini: string
  openrouter: string
  groq: string
  deepseek: string
  customApiKey: string
  custom: CustomProviderConfig
}

/** خيار نموذج في القائمة */
export interface ModelOption {
  id: string
  label: string
  hint?: string
}

/** المزود المختار حاليًا */
export interface ProviderSelection {
  mode: OperationMode
  providerId: ProviderId
  model: string
}

/** نتيجة اختبار الاتصال بمزود */
export interface ConnectionTestResult {
  ok: boolean
  latencyMs: number
  message: string
}

// ------------------------------------------------------------
// الرصيد المجاني
// ------------------------------------------------------------

/** حالة الرصيد المجاني */
export interface CreditState {
  used: number
  total: number
}

// ------------------------------------------------------------
// الثيم واللغة
// ------------------------------------------------------------

export type Theme = 'light' | 'dark'
export type Locale = 'ar' | 'en'

// ------------------------------------------------------------
// الأخطاء
// ------------------------------------------------------------

export type AiErrorCode =
  | 'NO_KEY'
  | 'INVALID_KEY'
  | 'NO_CREDITS'
  | 'NO_FREE_ENDPOINT'
  | 'CORS'
  | 'TIMEOUT'
  | 'NETWORK'
  | 'RATE_LIMIT'
  | 'PROVIDER_ERROR'
  | 'ABORTED'
  | 'UNKNOWN'

/** خطأ موحّد قادم من طبقة المزود */
export class AiProviderError extends Error {
  code: AiErrorCode
  status?: number
  constructor(code: AiErrorCode, message: string, status?: number) {
    super(message)
    this.name = 'AiProviderError'
    this.code = code
    this.status = status
  }
}
