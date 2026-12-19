const TOTAL_CREDITS = 25;
const DAILY_IP_LIMIT = 50;
const MODEL = "@cf/zai-org/glm-4.7-flash";
const ALLOWED_ORIGIN = "https://nexus-ai-workspace.pages.dev";

function cors(origin) {
  const allowed = origin === ALLOWED_ORIGIN || /^https:\/\/[a-z0-9-]+\.nexus-ai-workspace\.pages\.dev$/.test(origin || "");
  return {
    "Access-Control-Allow-Origin": allowed ? origin : ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-Nexus-Device",
    "Access-Control-Expose-Headers": "X-Nexus-Credits-Remaining",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
}

function json(data, status, origin, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...cors(origin), ...extra },
  });
}

function deviceId(request) {
  const id = request.headers.get("X-Nexus-Device") || "";
  return /^[a-zA-Z0-9-]{16,64}$/.test(id) ? id : null;
}

async function sha256(value) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function readCredits(env, id) {
  await env.DB.prepare("INSERT OR IGNORE INTO device_credits (device_id, used) VALUES (?, 0)").bind(id).run();
  const row = await env.DB.prepare("SELECT used FROM device_credits WHERE device_id = ?").bind(id).first();
  const used = Math.min(TOTAL_CREDITS, Math.max(0, Number(row?.used || 0)));
  return { used, total: TOTAL_CREDITS, remaining: TOTAL_CREDITS - used };
}

async function reserveCredit(env, id) {
  const result = await env.DB.prepare(
    "UPDATE device_credits SET used = used + 1, updated_at = CURRENT_TIMESTAMP WHERE device_id = ? AND used < ? RETURNING used"
  ).bind(id, TOTAL_CREDITS).first();
  return result ? Number(result.used) : null;
}

async function refundCredit(env, id) {
  await env.DB.prepare(
    "UPDATE device_credits SET used = CASE WHEN used > 0 THEN used - 1 ELSE 0 END, updated_at = CURRENT_TIMESTAMP WHERE device_id = ?"
  ).bind(id).run();
}

async function checkIpLimit(env, request) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const ipHash = await sha256(ip);
  const day = new Date().toISOString().slice(0, 10);
  const row = await env.DB.prepare(
    "INSERT INTO ip_daily_usage (ip_hash, usage_day, requests) VALUES (?, ?, 1) ON CONFLICT(ip_hash, usage_day) DO UPDATE SET requests = requests + 1 WHERE requests < ? RETURNING requests"
  ).bind(ipHash, day, DAILY_IP_LIMIT).first();
  return Boolean(row);
}

function extractText(payload) {
  if (typeof payload?.response === "string") return payload.response;
  const delta = payload?.choices?.[0]?.delta?.content;
  if (typeof delta === "string") return delta;
  const text = payload?.choices?.[0]?.text;
  return typeof text === "string" ? text : "";
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const headers = cors(origin);
    const url = new URL(request.url);

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
    if (origin && headers["Access-Control-Allow-Origin"] !== origin) {
      return json({ error: { message: "Origin not allowed." } }, 403, origin);
    }
    if (url.pathname === "/health" && request.method === "GET") {
      return json({ ok: true, service: "nexus-ai-api" }, 200, origin);
    }

    const id = deviceId(request);
    if (!id) return json({ error: { message: "Missing or invalid X-Nexus-Device identifier." } }, 400, origin);

    if (url.pathname === "/credits" && request.method === "GET") {
      try {
        return json(await readCredits(env, id), 200, origin);
      } catch {
        return json({ error: { message: "Credits service unavailable." } }, 503, origin);
      }
    }

    if (url.pathname !== "/v1/chat/completions" || request.method !== "POST") {
      return json({ error: { message: "Not found." } }, 404, origin);
    }

    let body;
    try {
      const raw = await request.text();
      if (raw.length > 200000) return json({ error: { message: "Request too large." } }, 413, origin);
      body = JSON.parse(raw);
    } catch {
      return json({ error: { message: "Invalid JSON body." } }, 400, origin);
    }

    if (!Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > 40) {
      return json({ error: { message: "messages must contain 1–40 entries." } }, 400, origin);
    }
    const messages = body.messages.map((m) => ({
      role: ["system", "user", "assistant"].includes(m?.role) ? m.role : "user",
      content: typeof m?.content === "string" ? m.content.slice(0, 30000) : "",
    }));

    try {
      if (!(await checkIpLimit(env, request))) {
        return json({ error: { message: "Daily shared-network limit reached. Try again tomorrow." } }, 429, origin);
      }
      await env.DB.prepare("INSERT OR IGNORE INTO device_credits (device_id, used) VALUES (?, 0)").bind(id).run();
      const used = await reserveCredit(env, id);
      if (used === null) {
        const state = await readCredits(env, id);
        return json({ error: { message: "Free credits exhausted.", code: "NO_CREDITS" }, ...state }, 402, origin);
      }

      let upstream;
      try {
        upstream = await env.AI.run(MODEL, { messages, stream: true, max_completion_tokens: 2048, chat_template_kwargs: { enable_thinking: false } });
      } catch (error) {
        await refundCredit(env, id);
        const detail = error instanceof Error ? error.message : String(error);
        return json({ error: { message: "AI service is temporarily unavailable.", detail: detail.slice(0, 240) } }, 503, origin);
      }

      const remaining = TOTAL_CREDITS - used;
      const reader = upstream.getReader();
      const encoder = new TextEncoder();
      let buffer = "";
      let sentText = false;
      let refunded = false;
      const refundOnce = async () => {
        if (!sentText && !refunded) {
          refunded = true;
          await refundCredit(env, id);
        }
      };
      const stream = new ReadableStream({
        async start(controller) {
          const emitLine = (rawLine) => {
            const line = rawLine.trim();
            if (!line.startsWith("data:")) return;
            const rawData = line.slice(5).trim();
            if (!rawData || rawData === "[DONE]") return;
            try {
              const payload = JSON.parse(rawData);
              const content = extractText(payload);
              if (!content) return;
              sentText = true;
              controller.enqueue(encoder.encode("data: " + JSON.stringify({
                choices: [{ index: 0, delta: { content }, finish_reason: null }]
              }) + "\\n\\n"));
            } catch {
              // Ignore malformed provider chunks.
            }
          };
          try {
            while (true) {
              const part = await reader.read();
              if (part.done) break;
              buffer += new TextDecoder().decode(part.value, { stream: true });
              const lines = buffer.split("\\n");
              buffer = lines.pop() || "";
              for (const rawLine of lines) emitLine(rawLine);
            }
            if (buffer.trim()) emitLine(buffer);
            await refundOnce();
            controller.enqueue(encoder.encode("data: [DONE]\\n\\n"));
            controller.close();
          } catch {
            await refundOnce();
            controller.error(new Error("AI stream interrupted."));
          } finally {
            reader.releaseLock();
          }
        },
        cancel() {
          reader.cancel().catch(() => {});
          refundOnce().catch(() => {});
        },
      });

      return new Response(stream, {
        status: 200,
        headers: {
          ...headers,
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache, no-transform",
          "Connection": "keep-alive",
          "X-Nexus-Credits-Remaining": String(remaining),
        },
      });
    } catch {
      return json({ error: { message: "The credits service encountered an error." } }, 503, origin);
    }
  },
};