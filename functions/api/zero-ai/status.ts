export const onRequestGet: PagesFunction = async ({ request }) => {
  const api = "https://zero-ai-native-api.onrender.com/health"
  try {
    const upstream = await fetch(api, { headers: { "Accept": "application/json" }, cf: { cacheTtl: 0 } })
    if (!upstream.ok) throw new Error("ZERO AI API unavailable")
    const health = await upstream.json() as {
      model_ready?: boolean; checkpoint_loaded?: boolean; training_steps?: number;
      rag_documents?: number; provider?: string; external_model?: boolean
    }
    const ready = health.model_ready === true
    return Response.json({
      product: "ZERO AI",
      model_ready: ready,
      checkpoint_loaded: health.checkpoint_loaded === true,
      training_steps: health.training_steps ?? 0,
      rag_documents: health.rag_documents ?? 0,
      provider: health.provider ?? "native-zero-ai",
      external_model: false,
      note: ready ? "النموذج الأصلي جاهز." : "الخادم يعمل، لكن لا يوجد checkpoint مدرّب ومعتمد بعد."
    }, { headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } })
  } catch {
    return Response.json({
      product: "ZERO AI", model_ready: false, checkpoint_loaded: false,
      training_steps: 0, rag_documents: 0, provider: "native-zero-ai",
      external_model: false, note: "تعذر الاتصال بمحرك ZERO AI."
    }, { status: 200, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } })
  }
}
