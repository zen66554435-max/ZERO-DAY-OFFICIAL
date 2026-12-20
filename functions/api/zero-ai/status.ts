export const onRequestGet: PagesFunction = async () => {
  return Response.json({
    product: "ZERO AI",
    model_ready: false,
    weights: "random-initialized-foundation",
    inference: "not_available",
    external_model: false,
    training: "not_started",
    note: "لا يوجد checkpoint مدرّب بعد. لا يتم استخدام نموذج أو API خارجي."
  }, {
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff"
    }
  })
}
