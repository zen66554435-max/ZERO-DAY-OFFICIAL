import type { ModelOption, ProviderId } from '@/types'

// ============================================================
// سجل المزودين والنماذج — كل القيم حقيقية وموثقة من وثائق المزودين
// ============================================================

export interface ProviderInfo {
  id: ProviderId
  label: string
  keyLabel: string
  docsUrl: string
  /** متوافق مباشرة مع OpenAI Chat Completions (نفس البودي/الهيدرز) */
  openAiCompatible: boolean
  models: ModelOption[]
}

export const PROVIDERS: Record<ProviderId, ProviderInfo> = {
  openai: {
    id: 'openai',
    label: 'OpenAI',
    keyLabel: 'sk-...',
    docsUrl: 'https://platform.openai.com/api-keys',
    openAiCompatible: true,
    models: [
      { id: 'gpt-4o-mini', label: 'GPT-4o mini', hint: 'سريع واقتصادي' },
      { id: 'gpt-4o', label: 'GPT-4o', hint: 'الأحدث والأقوى' },
      { id: 'gpt-4.1-mini', label: 'GPT-4.1 mini', hint: 'جيل جديد' },
      { id: 'gpt-4.1', label: 'GPT-4.1', hint: 'جيل جديد قوي' },
    ],
  },
  anthropic: {
    id: 'anthropic',
    label: 'Anthropic Claude',
    keyLabel: 'sk-ant-...',
    docsUrl: 'https://console.anthropic.com/settings/keys',
    openAiCompatible: false,
    models: [
      { id: 'claude-sonnet-4-5', label: 'Claude Sonnet 4.5', hint: 'الأحدث' },
      { id: 'claude-haiku-4-5', label: 'Claude Haiku 4.5', hint: 'سريع' },
      { id: 'claude-3-7-sonnet-latest', label: 'Claude 3.7 Sonnet' },
      { id: 'claude-3-5-haiku-latest', label: 'Claude 3.5 Haiku' },
    ],
  },
  gemini: {
    id: 'gemini',
    label: 'Google Gemini',
    keyLabel: 'AIza...',
    docsUrl: 'https://aistudio.google.com/apikey',
    openAiCompatible: false,
    models: [
      { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash', hint: 'الأحدث' },
      { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro' },
      { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash' },
    ],
  },
  openrouter: {
    id: 'openrouter',
    label: 'OpenRouter',
    keyLabel: 'sk-or-...',
    docsUrl: 'https://openrouter.ai/keys',
    openAiCompatible: true,
    models: [
      { id: 'openai/gpt-4o-mini', label: 'GPT-4o mini (OR)' },
      { id: 'anthropic/claude-sonnet-4-5', label: 'Claude Sonnet 4.5 (OR)' },
      { id: 'google/gemini-2.5-flash', label: 'Gemini 2.5 Flash (OR)' },
      { id: 'meta-llama/llama-3.3-70b-instruct', label: 'Llama 3.3 70B (OR)' },
    ],
  },
  groq: {
    id: 'groq',
    label: 'Groq',
    keyLabel: 'gsk_...',
    docsUrl: 'https://console.groq.com/keys',
    openAiCompatible: true,
    models: [
      { id: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B', hint: 'سريع جدًا' },
      { id: 'llama-3.1-8b-instant', label: 'Llama 3.1 8B', hint: 'فوري' },
      { id: 'mixtral-8x7b-32768', label: 'Mixtral 8x7B' },
    ],
  },
  deepseek: {
    id: 'deepseek',
    label: 'DeepSeek',
    keyLabel: 'sk-...',
    docsUrl: 'https://platform.deepseek.com/api_keys',
    openAiCompatible: true,
    models: [
      { id: 'deepseek-chat', label: 'DeepSeek Chat' },
      { id: 'deepseek-reasoner', label: 'DeepSeek Reasoner', hint: 'استدلال' },
    ],
  },
  custom: {
    id: 'custom',
    label: 'مخصص / محلي',
    keyLabel: 'اختياري (مثل ollama)',
    docsUrl: 'https://ollama.com',
    openAiCompatible: true,
    models: [],
  },
}

export const FREE_MODE = {
  endpoint: import.meta.env.VITE_FREE_MODE_ENDPOINT ?? '',
  apiKey: import.meta.env.VITE_FREE_MODE_API_KEY ?? '',
  model: import.meta.env.VITE_FREE_MODE_MODEL ?? 'gpt-4o-mini',
}

export const FREE_CREDITS_TOTAL = 25
