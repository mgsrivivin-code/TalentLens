import { PDFParse } from "pdf-parse";
import mammoth from "mammoth";
import { HttpError } from "../utils/http.js";
import { cleanText } from "../utils/text.js";

export type FileKind = "pdf" | "docx";

/** Decides the type from the file's own bytes, not its name or the browser's MIME type. */
export function detectFileKind(buffer: Buffer): FileKind {
  if (buffer.subarray(0, 1024).includes("%PDF-")) return "pdf";
  if (buffer.subarray(0, 2).toString("latin1") === "PK") return "docx";
  throw new HttpError(400, "Please upload a valid PDF or DOCX file.");
}

export async function extractResumeText(buffer: Buffer): Promise<{ text: string; kind: FileKind }> {
  const kind = detectFileKind(buffer);
  let text = "";
  try {
    if (kind === "pdf") {
      const parser = new PDFParse({ data: new Uint8Array(buffer) });
      try {
        text = (await parser.getText()).text ?? "";
      } finally {
        await parser.destroy().catch(() => {});
      }
    } else {
      text = (await mammoth.extractRawText({ buffer })).value ?? "";
    }
  } catch {
    throw new HttpError(400, "The file is damaged or password protected and could not be read.");
  }
  const cleaned = cleanText(text);
  if (!cleaned) throw new HttpError(400, "No readable text found. Scanned image resumes are not supported.");
  return { text: cleaned, kind };
}
