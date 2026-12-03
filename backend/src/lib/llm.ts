// =============================================================================
// LLM CLIENT — Hugging Face Inference Providers (OpenAI-compatible endpoint)
//
// RADIX uses an LLM for exactly two jobs: the 2-3 sentence incident summary and
// the postmortem. The RULE ENGINE decides the cause; the model only writes
// English. If this call fails for any reason, callers fall back to a template.
//
// Env vars:
//   HUGGING_FACE_API_KEY  (required)  token from huggingface.co/settings/tokens
//   HF_MODEL              (optional)  default: Qwen/Qwen2.5-7B-Instruct
//   HF_API_URL            (optional)  default: router.huggingface.co chat endpoint
// =============================================================================

const DEFAULT_URL = "https://router.huggingface.co/v1/chat/completions";
const DEFAULT_MODEL = "Qwen/Qwen2.5-7B-Instruct";

export function isLlmConfigured(): boolean {
  return Boolean(process.env.HUGGING_FACE_API_KEY?.trim());
}

export interface GenerateOptions {
  prompt: string;
  maxTokens?: number;
  temperature?: number;
  timeoutMs?: number;
}

/** Calls the model. THROWS on any failure (callers decide the fallback). */
export async function generateText(opts: GenerateOptions): Promise<string> {
  const key = process.env.HUGGING_FACE_API_KEY?.trim();
  if (!key) throw new Error("HUGGING_FACE_API_KEY is not set");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? 20_000);

  try {
    const res = await fetch(process.env.HF_API_URL || DEFAULT_URL, {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.HF_MODEL || DEFAULT_MODEL,
        messages: [{ role: "user", content: opts.prompt }],
        max_tokens: opts.maxTokens ?? 200,
        temperature: opts.temperature ?? 0.2,
      }),
    });

    if (!res.ok) {
      // Never include the token or full body in the error
      const body = (await res.text().catch(() => "")).slice(0, 200);
      throw new Error(`Hugging Face API error ${res.status}: ${body}`);
    }

    const data: any = await res.json();
    const text = data?.choices?.[0]?.message?.content;
    if (typeof text !== "string" || !text.trim()) {
      throw new Error("Hugging Face returned an empty response");
    }
    return text.trim();
  } catch (err: any) {
    if (err?.name === "AbortError") throw new Error("Hugging Face request timed out");
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/** Small open models ramble: strip labels/think-tags and cap the length. */
export function cleanSummary(raw: string, maxChars = 450): string {
  let t = raw
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/^\s*(summary|incident summary)\s*:\s*/i, "")
    .replace(/\s+/g, " ")
    .trim();
  if (t.length > maxChars) {
    const cut = t.slice(0, maxChars);
    const lastStop = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("."));
    t = lastStop > 80 ? cut.slice(0, lastStop + 1) : cut.trimEnd() + "…";
  }
  return t;
}
