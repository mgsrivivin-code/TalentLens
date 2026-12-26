import { GoogleGenAI } from "@google/genai";
import { env } from "../../config/env.js";
import type { AiProvider } from "./types.js";

function gemini(apiKey: string): AiProvider {
  // The SDK sends the key in a header, so it never appears in a URL.
  const client = new GoogleGenAI({ apiKey });
  return {
    name: "gemini",
    model: env.geminiModel,
    async generate(system, user, signal) {
      const response = await client.models.generateContent({
        model: env.geminiModel,
        contents: user,
        config: { systemInstruction: system, responseMimeType: "application/json", abortSignal: signal },
      });
      return response.text ?? "";
    },
  };
}

function openai(apiKey: string): AiProvider {
  return {
    name: "openai",
    model: env.openaiModel,
    async generate(system, user, signal) {
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        signal,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model: env.openaiModel,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
        }),
      });
      if (!response.ok) throw Object.assign(new Error("OpenAI request failed"), { status: response.status });
      const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
      return data.choices?.[0]?.message?.content ?? "";
    },
  };
}

/** Gemini is primary. OpenAI is used only when no Gemini key is configured. */
export function getProvider(): AiProvider | null {
  if (env.geminiApiKey) return gemini(env.geminiApiKey);
  if (env.openaiApiKey) return openai(env.openaiApiKey);
  return null;
}
