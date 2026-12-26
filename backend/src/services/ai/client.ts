import type { z } from "zod";
import { env } from "../../config/env.js";
import { getProvider } from "./providers.js";
import { AiError, type AiMeta } from "./types.js";

const MAX_ATTEMPTS = 3;

function toAiError(error: unknown): AiError {
  if (error instanceof AiError) return error;
  const e = error as { status?: number; name?: string };
  if (e.name === "AbortError" || e.name === "TimeoutError") return new AiError("The AI service timed out.", true);
  if (e.status === 429) return new AiError("AI quota or rate limit reached. Try again later.", true);
  if (e.status === 401 || e.status === 403) return new AiError("The AI API key was rejected.");
  if (e.status === 404) return new AiError("The configured AI model is not available. Check GEMINI_MODEL.");
  if (e.status === 400) return new AiError("The AI service rejected the request.");
  if (typeof e.status === "number" && e.status >= 500) return new AiError("The AI service is temporarily unavailable.", true);
  return new AiError("Could not reach the AI service.", true);
}

export async function generateJson<T>(
  system: string,
  user: string,
  schema: z.ZodType<T>,
): Promise<{ data: T; meta: AiMeta }> {
  const provider = getProvider();
  if (!provider) throw new AiError("No AI provider is configured. Set GEMINI_API_KEY in backend/.env.");

  let lastError = new AiError("AI request failed.");
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const text = await provider.generate(system, user, AbortSignal.timeout(env.aiTimeoutMs));
      if (!text.trim()) throw new AiError("The AI service returned an empty response.", true);
      let json: unknown;
      try {
        json = JSON.parse(text.trim().replace(/^```(?:json)?\s*|\s*```$/gi, ""));
      } catch {
        throw new AiError("The AI service returned invalid JSON.", true);
      }
      const parsed = schema.safeParse(json);
      if (!parsed.success) throw new AiError("The AI response did not match the expected format.", true);
      return {
        data: parsed.data,
        meta: { provider: provider.name, model: provider.model, status: "completed", assessedAt: new Date().toISOString() },
      };
    } catch (error) {
      lastError = toAiError(error);
      console.warn(`AI attempt ${attempt} failed: ${lastError.message}`);
      if (!lastError.retryable || attempt === MAX_ATTEMPTS) break;
      await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** (attempt - 1)));
    }
  }
  throw lastError;
}
