import "dotenv/config";
import path from "node:path";
import { z } from "zod";

const optional = z.string().trim().optional().transform((v) => v || undefined);

const schema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).catch(5000),
  HOST: optional,
  MONGODB_URI: optional,
  FRONTEND_URL: optional,
  GEMINI_API_KEY: optional,
  GOOGLE_GEMINI_API_KEY: optional,
  GEMINI_MODEL: optional,
  OPENAI_API_KEY: optional,
  OPENAI_MODEL: optional,
  AI_TIMEOUT_MS: z.coerce.number().int().min(1000).catch(45000),
  STORAGE_DIR: optional,
});

const raw = schema.parse(process.env);

export const env = {
  port: raw.PORT,
  host: raw.HOST ?? "127.0.0.1",
  mongoUri: raw.MONGODB_URI ?? "mongodb://127.0.0.1:27017/talentlens",
  frontendOrigins: (raw.FRONTEND_URL ?? "http://localhost:5173,http://127.0.0.1:5173")
    .split(",")
    .map((s) => s.trim().replace(/\/$/, ""))
    .filter(Boolean),
  geminiApiKey: raw.GEMINI_API_KEY ?? raw.GOOGLE_GEMINI_API_KEY,
  geminiModel: raw.GEMINI_MODEL ?? "gemini-3.6-flash",
  openaiApiKey: raw.OPENAI_API_KEY,
  openaiModel: raw.OPENAI_MODEL ?? "gpt-4o-mini",
  aiTimeoutMs: raw.AI_TIMEOUT_MS,
  storageDir: path.resolve(raw.STORAGE_DIR ?? "storage"),
};
