import { cleanText, EMAIL_PATTERN, findPhone } from "../utils/text.js";
import { extractName, type NameResult } from "./nameExtractor.js";

export interface ParsedResume {
  name: string;
  email: string;
  phone: string;
  degree: string;
  branch: string;
  university: string;
  graduationYear: number | null;
  cgpa: number | null;
  linkedin: string;
  github: string;
  profileSummary: string;
  skills: string[];
  softSkills: string[];
  education: string[];
  experience: string[];
  projects: string[];
  certifications: string[];
}

type Section =
  | "summary" | "skills" | "softSkills" | "education" | "experience"
  | "projects" | "certifications" | "other";

const HEADINGS: Record<Section, RegExp> = {
  summary: /^(summary|professional summary|profile|objective|career objective|about me)$/,
  skills: /^(skills?|technical skills?|core skills|key skills|professional skills|technical expertise|technologies)$/,
  softSkills: /^(soft skills|interpersonal skills)$/,
  education: /^(education|educational background|academic background|academic qualifications|qualifications)$/,
  experience: /^(experience|work experience|professional experience|employment experience|employment history|work history|internships?|internship experience)$/,
  projects: /^((academic |engineering |selected |technical |major |personal |professional |key )?projects?|project experiences?)$/,
  certifications: /^(certifications?|certificates|courses|licenses and certifications|certifications and courses)$/,
  other: /^(achievements|awards|honou?rs|activities|extracurricular activities|hobbies|interests|languages|publications|declaration|references|personal details|positions of responsibility|leadership)$/,
};

function headingOf(line: string): Section | null {
  const value = line.toLowerCase().replace(/&/g, "and").replace(/[^a-z\s]/g, " ").replace(/\s+/g, " ").trim();
  if (!value || value.length > 40) return null;
  for (const [section, pattern] of Object.entries(HEADINGS)) {
    if (pattern.test(value)) return section as Section;
  }
  return null;
}

const BULLET = /^\s*(?:[•●▪◦‣⁃∙·*]|[-–—]\s|\d+[.)]\s)\s*/u;

function addUnique(list: string[], value: string): void {
  const cleaned = value.trim();
  if (cleaned && !list.some((v) => v.toLowerCase() === cleaned.toLowerCase())) list.push(cleaned);
}

function addSkills(list: string[], line: string): void {
  const text = line.replace(BULLET, "").replace(/^[\p{L} /&+-]{2,40}:\s*/u, "");
  for (const part of text.split(/[,;|•·]/)) {
    const skill = part.trim().replace(/\.$/, "");
    if (skill && skill.length <= 60) addUnique(list, skill);
  }
}

function parseProjects(lines: string[]): string[] {
  const projects: { title: string; details: string[] }[] = [];
  for (const line of lines) {
    const bullet = BULLET.test(line);
    const text = line.replace(BULLET, "").trim();
    if (!text) continue;
    const current = projects.at(-1);
    const looksLikeTitle =
      !bullet && text.length >= 4 && text.length <= 120 && !text.endsWith(".") && /^[\p{Lu}\d]/u.test(text) &&
      !/\b(using|utilizing|developed|designed|implemented|built|engineered|achieving)\b/i.test(text);
    if (!current || looksLikeTitle) projects.push({ title: text, details: [] });
    else current.details.push(text);
  }
  return projects.map((p) => (p.details.length ? `${p.title} — ${p.details.join(" ")}` : p.title));
}

const DEGREES =
  /\b(bachelor of [a-z]+|master of [a-z]+|b\.?\s?tech|m\.?\s?tech|b\.e\.?|m\.e\.?|b\.?sc|m\.?sc|bca|mca|bba|mba|b\.com|m\.com|ph\.?d|doctor of philosophy|diploma)(?![a-z])/i;
const SCHOOLING = /\b(intermediate|higher secondary|secondary school|class (10|12|x|xii))\b/i;
const BE_UPPER = /\b(BE|ME)\b(?=\s*(in\b|[(-]|,|$))/;
const BRANCHES =
  /(electronics and communication engineering|electrical and electronics engineering|electronics and instrumentation engineering|computer science and engineering|electronics engineering|electrical engineering|computer science|information technology|information science|mechanical engineering|civil engineering|chemical engineering|aeronautical engineering|automobile engineering|biomedical engineering|instrumentation engineering|artificial intelligence|data science|cyber ?security|biotechnology|embedded systems|mechatronics)/i;

export function parseResumeText(input: string): { resume: ParsedResume; name: NameResult } {
  const text = cleanText(input);
  const lines = text.split("\n").filter(Boolean);

  const sections: Partial<Record<Section, string[]>> = {};
  let current: Section | null = null;
  for (const line of lines) {
    const heading = headingOf(line);
    if (heading) {
      current = heading;
      continue;
    }
    // "Skills: Java, Python" written on one line.
    const inline = line.match(/^(technical skills?|skills)\s*:\s*(.+)$/i);
    if (inline?.[2] && current !== "skills") {
      (sections.skills ??= []).push(inline[2]);
      continue;
    }
    if (current) (sections[current] ??= []).push(line);
  }

  const email = (text.match(EMAIL_PATTERN)?.[0] ?? "").toLowerCase();
  const name = extractName(lines, email);

  const skills: string[] = [];
  const softSkills: string[] = [];
  (sections.skills ?? []).forEach((l) => addSkills(skills, l));
  (sections.softSkills ?? []).forEach((l) => addSkills(softSkills, l));

  const education = (sections.education ?? []).map((l) => l.replace(BULLET, "").trim()).filter(Boolean);
  const degree =
    education.find((l) => DEGREES.test(l) || BE_UPPER.test(l)) ?? education.find((l) => SCHOOLING.test(l)) ?? "";
  const branch = education.map((l) => l.match(BRANCHES)?.[0]).find(Boolean) ?? "";
  const university = education.find((l) => /\b(university|institute|college|iit|nit|iiit)\b/i.test(l)) ?? "";
  const degreeIndex = education.indexOf(degree);
  const degreeBlock = degreeIndex >= 0 ? education.slice(degreeIndex, degreeIndex + 3).join(" ") : "";
  const years = degreeBlock.match(/\b(19|20)\d{2}\b/g)?.map(Number) ?? [];
  const cgpaMatch = degreeBlock.match(/\b[CS]?GPA\b\s*[:\-]?\s*(\d{1,2}(?:\.\d{1,2})?)/i);
  const cgpa = cgpaMatch?.[1] ? Number(cgpaMatch[1]) : null;

  return {
    name,
    resume: {
      name: name.confidence === "high" ? name.name : "",
      email,
      phone: findPhone(text),
      degree,
      branch,
      university,
      graduationYear: years.length ? Math.max(...years) : null,
      cgpa: cgpa !== null && cgpa <= 10 ? cgpa : null,
      linkedin: text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[\w%.-]+/i)?.[0] ?? "",
      github: text.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[\w.-]+/i)?.[0] ?? "",
      profileSummary: (sections.summary ?? []).join(" ").slice(0, 1000),
      skills,
      softSkills,
      education,
      experience: (sections.experience ?? []).map((l) => l.replace(BULLET, "").trim()).filter(Boolean),
      projects: parseProjects(sections.projects ?? []),
      certifications: (sections.certifications ?? []).map((l) => l.replace(BULLET, "").trim()).filter(Boolean),
    },
  };
}
