import { useEffect, useState } from 'react'
import { ArrowUpRight, BrainCircuit, Database, FlaskConical, Github, ShieldCheck, Sparkles } from 'lucide-react'

type ModelStatus = {
  product: string
  model_ready: boolean
  weights: string
  inference: string
  training: string
  note: string
}

const fallback: ModelStatus = {
  product: 'ZERO AI',
  model_ready: false,
  weights: 'random-initialized-foundation',
  inference: 'not_available',
  training: 'not_started',
  note: 'لا يوجد checkpoint مدرّب بعد. لا يتم استخدام نموذج أو API خارجي.'
}

export default function ZeroAI() {
  const [status, setStatus] = useState<ModelStatus>(fallback)
  const [apiState, setApiState] = useState('جارٍ فحص حالة الخدمة…')

  useEffect(() => {
    let active = true
    fetch('/api/zero-ai/status')
      .then(async response => {
        if (!response.ok) throw new Error('status unavailable')
        return response.json() as Promise<ModelStatus>
      })
      .then(data => { if (active) { setStatus(data); setApiState('واجهة الحالة متصلة') } })
      .catch(() => { if (active) setApiState('تعذر الوصول إلى API الحالة؛ تعرض الصفحة الحالة الآمنة الافتراضية.') })
    return () => { active = false }
  }, [])

  return <main className="zeroai-page" dir="rtl">
    <div className="zeroai-shell">
      <header className="zeroai-top">
        <a className="zeroai-brand" href="/"><span>ZERO</span> DAY <i>AI</i></a>
        <span className="zeroai-version">INDEPENDENT MODEL / 0.1 FOUNDATION</span>
      </header>
      <section className="zeroai-hero">
        <div className="zeroai-orb"><BrainCircuit size={54}/><span>ZD</span></div>
        <div className="zeroai-copy">
          <div className="zeroai-kicker"><i/> ZERO DAY RESEARCH INITIATIVE</div>
          <h1>ذكاءٌ نصنعه<br/><em>من الصفر.</em></h1>
          <p>ZERO AI مشروع نموذج لغوي مستقل ثنائي اللغة، تطوره ZERO DAY بأوزان ومعمارية خاصة، دون الاعتماد على نماذج جاهزة أو مفاتيح API لمزوّد خارجي.</p>
          <div className="zeroai-links">
            <a href="https://github.com/zen66554435-max/ZERO-DAY-OFFICIAL/tree/main/zero-ai" target="_blank" rel="noreferrer"><Github size={17}/> مستودع التطوير <ArrowUpRight size={15}/></a>
            <a href="https://github.com/zen66554435-max/ZERO-DAY-OFFICIAL/blob/main/zero-ai/LOCAL-RUN.md" target="_blank" rel="noreferrer">دليل التشغيل المحلي <ArrowUpRight size={15}/></a>
          </div>
        </div>
      </section>
      <section className="zeroai-status">
        <div className="zeroai-status-head"><span>MODEL STATUS</span><span className="zeroai-status-pill"><i/> FOUNDATION</span></div>
        <h2>{status.model_ready ? 'النموذج متاح للاستدلال' : 'مرحلة تأسيس النموذج'}</h2>
        <p>{status.note}</p>
        <div className="zeroai-metrics">
          <div><BrainCircuit/><small>الأوزان</small><b>{status.model_ready ? 'مدرّبة' : 'تهيئة عشوائية'}</b></div>
          <div><Database/><small>البيانات</small><b>بانتظار corpus موثّق</b></div>
          <div><FlaskConical/><small>التدريب</small><b>{status.training === 'not_started' ? 'لم يبدأ' : status.training}</b></div>
        </div>
        <div className="zeroai-api-state">{apiState}</div>
      </section>
      <section className="zeroai-roadmap">
        <div className="zeroai-section-title"><div><span>DEVELOPMENT TRACK</span><h2>مراحل البناء</h2></div><Sparkles/></div>
        <div className="zeroai-steps">
          <article className="done"><b>01</b><div><h3>المعمارية الأساسية</h3><p>Tokenizer يدعم UTF-8 وTransformer سببي بأوزان ZERO AI عشوائية.</p><small><ShieldCheck size={14}/> الأساس البرمجي مضاف</small></div></article>
          <article className="done"><b>02</b><div><h3>خط تجهيز البيانات</h3><p>فحص المصدر والترخيص، إزالة التكرار، كشف أسرار محتملة، وتقسيم train / validation / test.</p><small><ShieldCheck size={14}/> خط المعالجة والاختبارات مضاف</small></div></article>
          <article><b>03</b><div><h3>تجميع corpus عربي وإنجليزي</h3><p>يتطلب مواد أصلية يملك الفريق حق استخدامها أو مواد بترخيص يسمح صراحة بالتدريب.</p><small>بانتظار بيانات معتمدة</small></div></article>
          <article><b>04</b><div><h3>التدريب والتقييم</h3><p>تشغيل تدريب فعلي، قياس loss، واختبارات منفصلة للعربية والإنجليزية قبل تفعيل الاستدلال.</p><small>لم يبدأ التدريب الإنتاجي</small></div></article>
          <article><b>05</b><div><h3>واجهة المحادثة وAPI</h3><p>تفعيل المحادثة بعد وجود checkpoint صالح ونجاح اختبارات الجودة والسلامة.</p><small>غير مفعّل لتجنب الردود الوهمية</small></div></article>
        </div>
      </section>
      <section className="zeroai-notice"><ShieldCheck/><div><b>شفافية الحالة</b><p>هذه صفحة التطوير المنشورة وليست ادعاءً بأن النموذج أصبح مساعداً محادثياً. لن نعرض إجابات مولّدة من أوزان عشوائية على أنها ذكاء اصطناعي جاهز.</p></div></section>
      <footer className="zeroai-footer">ZERO AI · BUILT BY ZERO DAY <span>AR / EN</span></footer>
    </div>
  </main>
}
