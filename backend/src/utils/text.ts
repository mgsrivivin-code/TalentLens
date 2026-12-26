export const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const URL_PATTERN = /\b(?:https?:\/\/|www\.)\S+|\b(?:linkedin\.com|github\.com)\/\S*/gi;
const PHONE_PATTERN = /(?:\+|\()?\d[\d ().-]{7,}\d/g;

export function cleanText(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/\u00a0/g, " ")
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .filter((line) => line && !/^-- \d+ of \d+ --$/.test(line)) // pdf-parse page markers
    .join("\n");
}

export function findPhone(text: string): string {
  for (const line of text.split("\n")) {
    for (const match of line.match(PHONE_PATTERN) ?? []) {
      if (/(19|20)\d{2}\s*[-–]\s*(19|20)\d{2}/.test(match)) continue; // year range
      const digits = match.replace(/\D/g, "").length;
      if (digits >= 10 && digits <= 13) return match.trim();
    }
  }
  return "";
}

/** Removes direct identifiers before resume text is sent to an AI provider. */
export function redactContacts(text: string, name = ""): string {
  let out = text
    .replace(EMAIL_PATTERN, "[EMAIL]")
    .replace(URL_PATTERN, "[LINK]")
    .replace(PHONE_PATTERN, (m) => {
      const digits = m.replace(/\D/g, "").length;
      return digits >= 10 && digits <= 13 ? "[PHONE]" : m;
    });
  if (name.trim().length > 2) {
    const escaped = name.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
    out = out.replace(new RegExp(escaped, "gi"), "[CANDIDATE]");
  }
  return out;
}
