import { EMAIL_PATTERN } from "../utils/text.js";

export interface NameResult {
  name: string;
  confidence: "high" | "low" | "none";
}

// Words that show a line is a headline, heading or slogan rather than a person's name.
const NON_NAME_WORDS = new Set(
  `resume curriculum vitae cv profile objective summary experience education skills projects project
   contact phone mobile email linkedin github portfolio address name
   intern internship developer engineer engineering software technical technology frontend backend
   fullstack full-stack full stack web app manager designer analyst student trainee consultant specialist
   administrator architect programmer enthusiast aspiring passionate learner player team data science
   computer information analytics cloud security machine learning intelligence university college
   institute school bachelor master degree portal system management library certified professional
   motivated dedicated fresher graduate quick hard working`.split(/\s+/),
);

const SECTION_HEADING =
  /^(technical skills|skills|education|experience|work experience|projects|academic projects|summary|professional summary|profile|objective|career objective|certifications|achievements|internships?)\s*:?$/i;

const fold = (value: string): string =>
  value.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();

export function isValidNameShape(value: string): boolean {
  if (value.length < 2 || value.length > 60) return false;
  const words = value.split(/\s+/);
  return words.length <= 5 && words.every((w) => /^\p{L}[\p{L}\p{M}.'’-]*$/u.test(w));
}

function matchesEmail(name: string, emailLocal: string): boolean {
  if (!emailLocal) return false;
  const local = fold(emailLocal).replace(/[^a-z]/g, "");
  return fold(name)
    .split(/[^\p{L}]+/u)
    .some((token) => token.length >= 3 && local.includes(token));
}

export function extractName(lines: string[], email: string): NameResult {
  const emailLocal = email.split("@")[0] ?? "";

  for (const line of lines.slice(0, 20)) {
    const match = line.match(/^(?:full\s+name|candidate\s+name|name)\s*[:\-–]\s*([^|•,]+)/i);
    const value = match?.[1]?.trim();
    if (value && isValidNameShape(value)) return { name: value, confidence: "high" };
  }

  let fallback = "";
  for (let i = 0; i < Math.min(8, lines.length); i++) {
    const line = lines[i] ?? "";
    if (SECTION_HEADING.test(line)) break;

    const segments = line
      .replace(EMAIL_PATTERN, "|")
      .split(/[|•·▪●,\t]| [-–—] |\d[\d ().-]{5,}|(?:https?:\/\/|www\.)\S+/u)
      .map((s) => s?.trim().replace(/^[^\p{L}]+|[^\p{L}.]+$/gu, ""))
      .filter((s): s is string => Boolean(s));

    for (const [index, segment] of segments.entries()) {
      if (!isValidNameShape(segment)) continue;
      const inEmail = matchesEmail(segment, emailLocal);
      const words = segment.split(/\s+/);
      const blockedCount = words.filter((w) => NON_NAME_WORDS.has(fold(w).replace(/[^a-z-]/g, ""))).length;
      const blocked = blockedCount > 0;
      const allCapitalised = words.every((w) => /^\p{Lu}/u.test(w));

      // The email address is strong supporting evidence, so it can override the block list for a
      // surname such as "Lead": one blocked word at most, in a capitalised multi-word name.
      if (inEmail && (!blocked || (allCapitalised && words.length > 1 && blockedCount === 1))) {
        return { name: segment, confidence: "high" };
      }
      if (blocked) continue;

      const capitalised = words.length >= 2 && words.length <= 4 && allCapitalised;
      const isLocationLine = i === 0 && segments.length > 1 && line.includes(",") && index === 0;
      if (i === 0 && index === 0 && capitalised && !isLocationLine) {
        return { name: segment, confidence: "high" };
      }
      if (!fallback && capitalised) fallback = segment;
    }
  }

  return fallback ? { name: fallback, confidence: "low" } : { name: "", confidence: "none" };
}
