import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { env } from "../config/env.js";

/** Original files live on disk (not in MongoDB). Replace this module to use object storage. */
export async function storeResumeFile(hash: string, extension: string, buffer: Buffer): Promise<string> {
  await mkdir(env.storageDir, { recursive: true });
  const fileName = `${hash}.${extension}`;
  await writeFile(path.join(env.storageDir, fileName), buffer, { mode: 0o600 });
  return fileName;
}
