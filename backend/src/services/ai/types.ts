export interface AiProvider {
  name: "gemini" | "openai";
  model: string;
  /** Returns the model's raw text, which is expected to be JSON. */
  generate(system: string, user: string, signal: AbortSignal): Promise<string>;
}

export class AiError extends Error {
  retryable: boolean;
  constructor(message: string, retryable = false) {
    super(message);
    this.name = "AiError";
    this.retryable = retryable;
  }
}

export interface AiMeta {
  provider: string;
  model: string;
  status: "completed";
  assessedAt: string;
}
