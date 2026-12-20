export const onRequestPost: PagesFunction = async ({ request }) => {
  const headers = { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }
  try {
    const body = await request.json()
    const upstream = await fetch("https://zero-ai-native-api.onrender.com/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(body)
    })
    const payload = await upstream.text()
    return new Response(payload, { status: upstream.status, headers })
  } catch {
    return Response.json({ detail: "تعذر الاتصال بمحرك ZERO AI. حاول مجدداً بعد قليل." }, { status: 502, headers })
  }
}
