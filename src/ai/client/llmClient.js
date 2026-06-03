function extractJsonContent(text) {
  if (!text || typeof text !== "string") return null;
  const trimmed = text.trim();
  if (trimmed.startsWith("{")) return trimmed;
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) return fenceMatch[1].trim();
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return null;
}

function createLlmClient(options) {
  const {
    baseUrl,
    model,
    apiKey = "",
    timeoutMs = 15000,
    provider = "ollama",
    fetchImpl = globalThis.fetch,
  } = options;

  if (!fetchImpl) {
    throw new Error("[llmClient] fetch implementation is required");
  }

  async function completeJson({ system, user }) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const startedAt = Date.now();

    try {
      const headers = { "Content-Type": "application/json" };
      if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

      const response = await fetchImpl(`${baseUrl.replace(/\/$/, "")}/chat/completions`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          model,
          temperature: 0.3,
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
        }),
        signal: controller.signal,
      });

      const payload = await response.json();
      if (!response.ok) {
        const message = payload?.error?.message || `LLM HTTP ${response.status}`;
        throw new Error(message);
      }

      const content = payload?.choices?.[0]?.message?.content;
      const jsonText = extractJsonContent(content);
      if (!jsonText) {
        throw new Error("LLM response did not contain JSON");
      }

      return {
        parsed: JSON.parse(jsonText),
        latencyMs: Date.now() - startedAt,
        provider,
        model,
      };
    } finally {
      clearTimeout(timer);
    }
  }

  return { completeJson };
}

module.exports = { createLlmClient, extractJsonContent };
