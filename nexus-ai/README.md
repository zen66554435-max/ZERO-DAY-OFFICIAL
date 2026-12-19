<div dir="rtl" align="center">

# 🤖 Nexus AI — مساحة عمل الذكاء الاصطناعي

**منصة دردشة وبناء بالذكاء الاصطناعي — رصيد مجاني + مفاتيح API الخاصة (BYOK)**

React 18 + TypeScript (Strict) + Tailwind CSS + Vite

</div>

---

## ✨ المزايا

| الميزة | التفاصيل |
|---|---|
| 🎁 **رصيد مجاني** | 25 رسالة/طلب لكل مستخدم مع شريط تقدّم حي في الشريط الجانبي والعلوي |
| 🔑 **BYOK** | مفاتيح API في متصفحك فقط (localStorage) مع مسح فوري وتنبيه أمني |
| 🌐 **7 مزودين** | OpenAI · Anthropic Claude · Google Gemini · OpenRouter · Groq · DeepSeek · مخصص (Ollama/LM Studio) |
| ⚡ **بث فوري** | Streaming مع زر إيقاف فوري (AbortController) ومهلة زمنية 90 ثانية |
| 🎨 **ثيم مزدوج** | أزرق/أبيض فاتح + داكن عميق — تبديل فوري محفوظ |
| 🌍 **عربي RTL كامل** | واجهة عربية كاملة مع خط Cairo + دعم LTR تلقائي للكود |
| 📝 **Markdown كامل** | جداول، كتل كود مع تمييز صياغة وزر نسخ |
| 📎 **إرفاق ملفات** | ملفات نصية/كود حتى 512KB تُدمج في سياق المحادثة |
| 🧪 **اختبار الاتصال** | زر يعرض نجاح/فشل وزمن الاستجابة لكل مزود |
| 📤 **تصدير** | تصدير المحادثات JSON / Markdown + مسح جميع البيانات |
| 💬 **إدارة محادثات** | إنشاء، بحث، إعادة تسمية، حذف — محفوظة محليًا |

## 🚀 التشغيل السريع

```bash
# 1. الانتقال إلى مجلد المشروع
cd nexus-ai

# 2. تثبيت الحزم
npm install

# 3. (اختياري) ضبط الوضع المجاني
cp .env.example .env
# ثم عدّل VITE_FREE_MODE_ENDPOINT و VITE_FREE_MODE_API_KEY

# 4. التشغيل
npm run dev
```

> **بدون `.env`:** تعمل المنصة في وضع BYOK مباشرة — المستخدم يضيف مفتاحه من زر «مفاتيح API والإعدادات».

## 🔑 كيف يعمل الوضع المجاني؟

1. ضع في `.env` نقطة نهاية متوافقة مع OpenAI Chat Completions:
   ```
   VITE_FREE_MODE_ENDPOINT=https://nexus-ai-api.zen66554435.workers.dev/v1/chat/completions
   VITE_FREE_MODE_MODEL=@cf/meta/llama-3.1-8b-instruct
   ```
2. يحصل كل معرّف جهاز على 25 طلبًا محفوظة في D1 على الخادم؛ يطبّق الخادم أيضًا حدًا يوميًا مشتركًا لكل عنوان IP.
3. عند نفاد الرصيد تُفتح تلقائيًا لوحة دعوة لإدخال مفاتيح BYOK. الخادم هو المرجع النهائي للرصيد، وليس عداد المتصفح.

> **مهم:** مفاتيح الخادم لا توضع في VITE أو ملفات المتصفح. الوضع المجاني في هذا النشر يستخدم Cloudflare Workers AI عبر Binding دون مفتاح مزود خارجي، مع حدود الاستخدام المجانية الخاصة بحساب Cloudflare. الرصيد 25 لكل معرّف جهاز وليس إثبات هوية حساب بشري؛ تغيير الجهاز أو مسح بياناته قد ينشئ معرّفًا جديدًا، لذلك يوجد حد يومي إضافي على مستوى IP.

## ☁️ النشر المجاني

### Vercel
```bash
npm i -g vercel
vercel --prod
# أضف المتغيرات VITE_FREE_MODE_* من لوحة Vercel > Settings > Environment Variables
```

### Cloudflare Pages
```bash
npm run build
npx wrangler pages deploy dist --project-name nexus-ai
```
أو من لوحة Cloudflare Pages: اربط المستودع، وأمر البناء `npm run build`، ومجلد الإخراج `dist`.

> انتبه: مفاتيح `VITE_*` تُدمج في حزمة JavaScript — استخدم خادمًا وسيطًا (مثل Cloudflare Worker) إذا أردت إخفاء مفتاح الخادم عن المستخدمين.

## 🏗️ بنية المشروع

```
nexus-ai/
├── index.html                  # RTL + خط Cairo + منع وميض الثيم
├── public/favicon.svg
├── src/
│   ├── types/index.ts          # كل الأنواع (رسائل، مزودون، رصيد، أخطاء، ثيم)
│   ├── config/providers.ts     # سجل المزودين والنماذج + ثوابت الوضع المجاني
│   ├── services/
│   │   ├── aiProvider.ts       # طبقة موحدة للبث (SSE) لكل المزودين + اختبار الاتصال
│   │   └── exportService.ts    # تصدير JSON/Markdown + مسح البيانات
│   ├── hooks/
│   │   ├── useLocalStorage.ts  # تخزين محلي آمن
│   │   ├── useCredits.ts       # رصيد مجاني — خصم دقيق بعد نجاح بدء الطلب
│   │   ├── useApiKeys.ts       # مفاتيح BYOK + إخفاء + مسح
│   │   ├── useTheme.ts         # ثيم فاتح/داكن محفوظ
│   │   └── useChat.ts          # محادثات + بث + إيقاف + أخطاء مصنفة
│   ├── components/
│   │   ├── icons.tsx            # أيقونات SVG مضمّنة (بدون تبعيات)
│   │   ├── Sidebar.tsx          # شريط جانبي قابل للطي
│   │   ├── ChatArea.tsx        # منطقة الرسائل + بطاقات اقتراح
│   │   ├── MessageBubble.tsx   # فقاعة رسالة: Markdown + جداول + بث
│   │   ├── CodeBlock.tsx       # كتلة كود + تمييز صياغة + زر نسخ
│   │   ├── InputBar.tsx        # إدخال يتمدد + إرفاق ملف + إيقاف
│   │   ├── SettingsModal.tsx   # المزود + النموذج + المفاتيح + اختبار الاتصال
│   │   ├── OutOfCreditsModal.tsx # لوحة انتهاء الرصيد
│   │   ├── CreditBadge.tsx     # شارة الرصيد + شريط تقدّم
│   │   └── ThemeToggle.tsx     # مفتاح الثيم
│   ├── App.tsx                 # الجذر — يجمع كل الطبقات
│   ├── main.tsx
│   └── index.css               # هوية بصرية + Markdown + تمييز صياغة
├── .env.example
├── tailwind.config.js
├── tsconfig.json / tsconfig.app.json / tsconfig.node.json
├── vite.config.ts
└── package.json
```

## 🎨 الهوية البصرية

| | الوضع الفاتح | الوضع الداكن |
|---|---|---|
| الخلفية | `#FFFFFF` | `#090D16` |
| السطوح | `#F0F7FF` / `#E6F0FA` | `#0B1120` + `border-white/10` |
| الأزرق الأساسي | `#2563EB` / `#0284C7` | `#38BDF8` / `#3B82F6` |
| النص | `#0F172A` | `#F8FAFC` |

## 🔒 الخصوصية

- مفاتيح API تُخزن في **localStorage** في متصفحك فقط.
- تُرسل مباشرة للمزود الذي تختاره — **بدون أي وسيط**.
- زر «مسح جميع المفاتيح» وزر «مسح جميع البيانات» للحذف الفوري.

## 📜 الترخيص

MIT
