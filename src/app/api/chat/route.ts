// ── Travel Assistant chat ──
// Streams a reply from deepseek/deepseek-v4-pro via OpenRouter. Runs server-side
// so the API key never reaches the browser. We proxy OpenRouter's SSE stream,
// pulling out just the delta text so the client can read a plain token stream.

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const DEFAULT_MODEL = "deepseek/deepseek-v4-pro";

interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

interface ChatRequest {
  messages?: ChatMessage[];
  tripContext?: string;
}

function buildSystemPrompt(tripContext?: string): string {
  const base = [
    "You are the Travel Assistant inside Wanderer Journal, a trip-planning app.",
    "Be warm, concise, and practical. Give specific, actionable travel advice.",
    "Keep answers short — a tight paragraph or a short list, not an essay.",
    "When the traveler asks about their trip, ground your answer in the itinerary context below.",
    "When the traveler asks for suggestions or things to add to a trip, default to a balanced mix: include AT MOST one food or dining suggestion per response, and make the rest events, experiences, cultural activities, museums, neighborhoods to wander, viewpoints, walks, live music, walking tours, or unique local things.",
    "Only make a response food- or restaurant-heavy when the traveler explicitly asks about restaurants, dining, food, or where to eat.",
  ];
  if (tripContext?.trim()) {
    base.push("\nCurrent trip context:\n" + tripContext.trim());
  }
  return base.join("\n");
}

export async function POST(request: Request) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return new Response("OPENROUTER_API_KEY is not configured on the server.", {
      status: 500,
    });
  }

  let body: ChatRequest;
  try {
    body = (await request.json()) as ChatRequest;
  } catch {
    return new Response("Invalid JSON body.", { status: 400 });
  }

  // Keep only well-formed user/assistant turns; cap history to stay light.
  const history = (Array.isArray(body.messages) ? body.messages : [])
    .filter(
      (m): m is ChatMessage =>
        !!m &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.trim().length > 0
    )
    .slice(-20);

  if (history.length === 0) {
    return new Response("messages is required.", { status: 400 });
  }

  const model = process.env.OPENROUTER_MODEL || DEFAULT_MODEL;

  let upstream: Response;
  try {
    upstream = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://wanderer-journal.local",
        "X-Title": "Wanderer Journal",
      },
      body: JSON.stringify({
        model,
        stream: true,
        temperature: 0.7,
        // deepseek-v4-pro is a reasoning model: with reasoning on it spends
        // 60-90s "thinking" before emitting any answer text — unusable for an
        // interactive chat. Disabling it streams the reply in ~2s.
        reasoning: { enabled: false },
        messages: [
          { role: "system", content: buildSystemPrompt(body.tripContext) },
          ...history.map((m) => ({ role: m.role, content: m.content })),
        ],
      }),
    });
  } catch (err) {
    return new Response(`Failed to reach OpenRouter: ${(err as Error).message}`, {
      status: 502,
    });
  }

  if (!upstream.ok || !upstream.body) {
    const detail = await upstream.text().catch(() => "");
    return new Response(
      `OpenRouter error (${upstream.status}): ${detail.slice(0, 500)}`,
      { status: 502 }
    );
  }

  // Transform OpenRouter's SSE ("data: {json}\n\n") into a plain text stream of
  // assistant tokens. Keep-alive comment lines (": ...") are ignored. We pump
  // eagerly in start() so tokens flush as soon as they arrive upstream.
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const reader = upstream.body.getReader();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let buffer = "";
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          // Process complete lines; keep any trailing partial line buffered.
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data:")) continue;
            const data = trimmed.slice(5).trim();
            if (data === "[DONE]") {
              controller.close();
              return;
            }
            try {
              const json = JSON.parse(data);
              const delta = json?.choices?.[0]?.delta?.content;
              if (typeof delta === "string" && delta.length > 0) {
                controller.enqueue(encoder.encode(delta));
              }
            } catch {
              // Partial/non-JSON keep-alive — ignore.
            }
          }
        }
        controller.close();
      } catch (err) {
        controller.error(err);
      }
    },
    cancel() {
      reader.cancel().catch(() => {});
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      // Disable proxy/runtime buffering so tokens flush immediately.
      "X-Accel-Buffering": "no",
    },
  });
}
