import { PDFParse } from "pdf-parse";
import mammoth from "mammoth";
import { randomUUID } from "crypto";
import dotenv from "dotenv";

dotenv.config();

export interface ParsedResume {
  name: string;
  email: string;
  phone: string;
  degree: string;
  branch: string;
  skills: string[];
  education: string[];
  experience: string[];
  projects: string[];
}

export type ResumeData = ParsedResume;

export interface ResumeAnalysis {
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  recommendation: string;
}

export interface ResumeServiceResult {
  candidateId: string;
  candidateName: string;
  resume: ResumeData;
  extractedText: string;
  analysis?: ResumeAnalysis;
}

type Section =
  | "none"
  | "skills"
  | "education"
  | "experience"
  | "projects";

const emptyResume = (): ResumeData => ({
  name: "",
  email: "",
  phone: "",
  degree: "",
  branch: "",
  skills: [],
  education: [],
  experience: [],
  projects: [],
});

export async function extractResumeText(
  buffer: Buffer
): Promise<string> {
  if (!buffer || buffer.length === 0) {
    throw new Error("Resume file is empty.");
  }

  const pdfResult = await tryPdf(buffer);

  if (pdfResult.trim()) {
    return cleanExtractedText(pdfResult);
  }

  const docxResult = await tryDocx(buffer);

  if (docxResult.trim()) {
    return cleanExtractedText(docxResult);
  }

  throw new Error(
    "Could not extract readable text from the uploaded resume."
  );
}

async function tryPdf(buffer: Buffer): Promise<string> {
  let parser: PDFParse | null = null;

  try {
    parser = new PDFParse({
      data: buffer,
    });

    const result = await parser.getText();

    return result.text || "";
  } catch (error) {
    console.error("PDF extraction error:", error);
    return "";
  } finally {
    if (parser) {
      try {
        await parser.destroy();
      } catch {
      }
    }
  }
}

async function tryDocx(buffer: Buffer): Promise<string> {
  try {
    const result = await mammoth.extractRawText({
      buffer,
    });

    return result.value || "";
  } catch (error) {
    console.error("DOCX extraction error:", error);
    return "";
  }
}

function cleanExtractedText(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .join("\n");
}

function normalize(line: string): string {
  return line
    .toLowerCase()
    .replace(/[|•·▪◦●]/g, " ")
    .replace(/[^a-z0-9+#.\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function isHeading(line: string): boolean {
  const value = normalize(line);

  return (
    isSkillsHeading(value) ||
    isEducationHeading(value) ||
    isExperienceHeading(value) ||
    isProjectsHeading(value)
  );
}

function isSkillsHeading(value: string): boolean {
  return (
    value === "skills" ||
    value === "skill" ||
    value === "technical skills" ||
    value === "technical skill" ||
    value === "core skills" ||
    value === "key skills" ||
    value === "professional skills" ||
    value === "technical expertise" ||
    value === "technologies" ||
    value === "technology"
  );
}

function isEducationHeading(value: string): boolean {
  return (
    value === "education" ||
    value === "educational background" ||
    value === "academic background" ||
    value === "academic qualifications" ||
    value === "qualifications"
  );
}

function isExperienceHeading(value: string): boolean {
  return (
    value === "experience" ||
    value === "work experience" ||
    value === "professional experience" ||
    value === "employment experience" ||
    value === "employment history" ||
    value === "work history" ||
    value === "internship" ||
    value === "internships"
  );
}

function isProjectsHeading(value: string): boolean {
  return (
    value === "projects" ||
    value === "project" ||
    value === "engineering projects" ||
    value === "academic projects" ||
    value === "academic project" ||
    value === "project experience" ||
    value === "project experiences" ||
    value === "selected projects" ||
    value === "technical projects" ||
    value === "major projects" ||
    value === "personal projects" ||
    value === "professional projects"
  );
}

function detectSection(line: string): Section {
  const value = normalize(line);

  if (isSkillsHeading(value)) {
    return "skills";
  }

  if (isEducationHeading(value)) {
    return "education";
  }

  if (isExperienceHeading(value)) {
    return "experience";
  }

  if (isProjectsHeading(value)) {
    return "projects";
  }

  return "none";
}

function cleanLine(line: string): string {
  return line
    .replace(/^[•●▪◦‣⁃∙·]\s*/u, "")
    .replace(/^[-–—]\s*/u, "")
    .replace(/^\d+[.)]\s*/u, "")
    .replace(/^\*+\s*/u, "")
    .replace(/\\\*+/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function isBullet(line: string): boolean {
  const value = line.trim();

  return (
    /^[•●▪◦‣⁃∙·]/u.test(value) ||
    /^[-–—]\s+/.test(value) ||
    /^\d+[.)]\s+/.test(value) ||
    /^\*+\s+/.test(value)
  );
}

function looksLikeProjectTitle(line: string): boolean {
  const value = cleanLine(line);

  if (!value) {
    return false;
  }

  if (isHeading(value)) {
    return false;
  }

  if (isBullet(line)) {
    return false;
  }

  if (value.length < 4 || value.length > 180) {
    return false;
  }

  const lower = value.toLowerCase();

  if (
    lower.includes("engineered a ") ||
    lower.includes("designed a ") ||
    lower.includes("developed a ") ||
    lower.includes("implemented ") ||
    lower.includes("architected ") ||
    lower.includes("executed ") ||
    lower.includes("debugged ") ||
    lower.includes("successfully ") ||
    lower.includes("achieving ") ||
    lower.includes("utilizing ") ||
    lower.includes("using ")
  ) {
    return false;
  }

  if (value.endsWith(".")) {
    return false;
  }

  return true;
}

function cleanProjectLine(line: string): string {
  return cleanLine(line)
    .replace(/\s*\\?\*\s*/g, " | ")
    .replace(/\s+/g, " ")
    .trim();
}

function addUnique(
  array: string[],
  value: string
): void {
  const cleaned = value.trim();

  if (!cleaned) {
    return;
  }

  const exists = array.some(
    (item) =>
      item.toLowerCase() === cleaned.toLowerCase()
  );

  if (!exists) {
    array.push(cleaned);
  }
}

function parseContactInformation(
  text: string,
  resume: ResumeData
): void {
  const emailMatch = text.match(
    /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i
  );

  if (emailMatch?.[0]) {
    resume.email = emailMatch[0];
  }

  const phoneMatch = text.match(
    /(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?)?\d{3,5}[\s.-]?\d{3,5}[\s.-]?\d{3,5}/
  );

  if (phoneMatch?.[0]) {
    const phone = phoneMatch[0].trim();

    if (phone.replace(/\D/g, "").length >= 10) {
      resume.phone = phone;
    }
  }
}

function isLikelyName(line: string): boolean {
  const cleaned = cleanLine(line);

  if (!cleaned) {
    return false;
  }

  if (cleaned.length < 2 || cleaned.length > 60) {
    return false;
  }

  if (cleaned.includes("@")) {
    return false;
  }

  if (/\d/.test(cleaned)) {
    return false;
  }

  if (isHeading(cleaned)) {
    return false;
  }

  const words = cleaned.split(/\s+/);

  if (words.length < 1 || words.length > 5) {
    return false;
  }

  const rejectedWords = [
    "intern",
    "internship",
    "developer",
    "engineer",
    "engineering",
    "software",
    "technical",
    "frontend",
    "backend",
    "fullstack",
    "full-stack",
    "full",
    "stack",
    "manager",
    "designer",
    "analyst",
    "student",
    "trainee",
    "consultant",
    "specialist",
    "lead",
    "associate",
    "executive",
    "administrator",
    "architect",
    "programmer",
    "resume",
    "curriculum",
    "vitae",
    "profile",
    "objective",
    "summary",
    "experience",
    "education",
    "skills",
    "projects",
    "contact",
    "phone",
    "mobile",
    "email",
    "linkedin",
    "github",
    "portfolio",
  ];

  const hasRejectedWord = words.some((word) => {
    const normalizedWord = word
      .toLowerCase()
      .replace(/[^a-z-]/g, "");

    return rejectedWords.includes(normalizedWord);
  });

  if (hasRejectedWord) {
    return false;
  }

  const validWords = words.every((word) =>
    /^[A-Za-z][A-Za-z.'-]*$/.test(word)
  );

  if (!validWords) {
    return false;
  }

  const lowercaseWords = words.map((word) =>
    word.toLowerCase()
  );

  const commonNonNameWords = [
    "resume",
    "curriculum",
    "profile",
    "career",
    "objective",
    "about",
    "me",
    "professional",
    "technical",
    "skills",
    "education",
    "experience",
    "projects",
    "intern",
    "internship",
  ];

  if (
    lowercaseWords.some((word) =>
      commonNonNameWords.includes(word)
    )
  ) {
    return false;
  }

  return true;
}

function parseName(
  lines: string[],
  resume: ResumeData
): void {
  const explicitNamePatterns = [
    /^(?:name|candidate\s+name|full\s+name)\s*[:\-]\s*(.+)$/i,
  ];

  for (const rawLine of lines.slice(0, 20)) {
    const line = cleanLine(rawLine);

    if (!line) {
      continue;
    }

    for (const pattern of explicitNamePatterns) {
      const match = line.match(pattern);

      if (match?.[1]) {
        const possibleName = cleanLine(match[1]);

        if (isLikelyName(possibleName)) {
          resume.name = possibleName;
          return;
        }
      }
    }
  }

  const candidates: {
    name: string;
    score: number;
  }[] = [];

  const limit = Math.min(15, lines.length);

  for (let i = 0; i < limit; i++) {
    const rawLine = lines[i];

    if (rawLine === undefined) {
      continue;
    }

    const line = cleanLine(rawLine);

    if (!isLikelyName(line)) {
      continue;
    }

    const words = line.split(/\s+/);

    let score = 0;

    if (i === 0) {
      score += 100;
    } else if (i === 1) {
      score += 85;
    } else if (i <= 3) {
      score += 65;
    } else if (i <= 6) {
      score += 35;
    } else {
      score += 10;
    }

    if (words.length === 2) {
      score += 30;
    } else if (words.length === 3) {
      score += 25;
    } else if (words.length === 1) {
      score += 5;
    }

    if (
      words.every(
        (word) =>
          /^[A-Z][a-z.'-]*$/.test(word) ||
          /^[A-Z]\.?$/.test(word)
      )
    ) {
      score += 30;
    }

    if (
      /^[A-Z][A-Za-z.'-]*(\s+[A-Z][A-Za-z.'-]*)+$/.test(
        line
      )
    ) {
      score += 20;
    }

    candidates.push({
      name: line,
      score,
    });
  }

  candidates.sort(
    (a, b) => b.score - a.score
  );

  if (candidates.length > 0) {
    const firstCandidate = candidates[0];

    if (firstCandidate) {
      resume.name = firstCandidate.name;
    }
  }
}

function parseEducationLine(
  line: string,
  resume: ResumeData
): void {
  const cleaned = cleanLine(line);

  if (!cleaned) {
    return;
  }

  addUnique(resume.education, cleaned);

  const degreePatterns = [
    /bachelor of technology/i,
    /bachelor of engineering/i,
    /b\.?\s*tech/i,
    /b\.?\s*e\.?/i,
    /master of technology/i,
    /master of engineering/i,
    /m\.?\s*tech/i,
    /m\.?\s*e\.?/i,
    /master of science/i,
    /m\.?\s*sc/i,
    /bachelor of science/i,
    /b\.?\s*sc/i,
    /bachelor of arts/i,
    /b\.?\s*a\.?/i,
    /master of arts/i,
    /m\.?\s*a\.?/i,
    /ph\.?\s*d/i,
    /doctor of philosophy/i,
    /diploma/i,
    /intermediate/i,
    /higher secondary/i,
    /secondary school/i,
    /class\s+(10|12|x|xii)/i,
  ];

  for (const pattern of degreePatterns) {
    if (pattern.test(cleaned)) {
      if (!resume.degree) {
        resume.degree = cleaned;
      }
      break;
    }
  }

  const branchPatterns = [
    /electronics and communication engineering/i,
    /electronics engineering/i,
    /electrical and electronics engineering/i,
    /electrical engineering/i,
    /computer science and engineering/i,
    /computer science/i,
    /information technology/i,
    /information science/i,
    /mechanical engineering/i,
    /civil engineering/i,
    /chemical engineering/i,
    /aeronautical engineering/i,
    /automobile engineering/i,
    /biomedical engineering/i,
    /biotechnology/i,
    /embedded systems/i,
    /artificial intelligence/i,
    /data science/i,
    /cyber security/i,
    /cybersecurity/i,
    /electronics and instrumentation engineering/i,
    /instrumentation engineering/i,
    /mechatronics/i,
  ];

  for (const pattern of branchPatterns) {
    const match = cleaned.match(pattern);

    if (match?.[0]) {
      resume.branch = match[0];
      break;
    }
  }
}

function parseSkillsLine(
  line: string,
  resume: ResumeData
): void {
  let cleaned = cleanLine(line);

  if (!cleaned) {
    return;
  }

  cleaned = cleaned
    .replace(/^skills?\s*:/i, "")
    .replace(/^technical skills?\s*:/i, "")
    .trim();

  if (!cleaned) {
    return;
  }

  const parts = cleaned
    .split(/[,;|]/)
    .map((item) => item.trim())
    .filter(Boolean);

  if (parts.length > 1) {
    for (const part of parts) {
      addUnique(resume.skills, part);
    }

    return;
  }

  if (cleaned.length <= 100) {
    addUnique(resume.skills, cleaned);
  }
}

function parseProjects(
  lines: string[],
  startIndex: number,
  resume: ResumeData
): number {
  let currentProject = "";
  let currentDetails: string[] = [];

  let i = startIndex;

  const flushProject = (): void => {
    if (!currentProject) {
      return;
    }

    const details = currentDetails
      .map((item) => cleanProjectLine(item))
      .filter(Boolean);

    const projectText =
      details.length > 0
        ? `${currentProject} — ${details.join(" ")}`
        : currentProject;

    addUnique(resume.projects, projectText);

    currentProject = "";
    currentDetails = [];
  };

  while (i < lines.length) {
    const rawLine = lines[i];

    if (rawLine === undefined) {
      i++;
      continue;
    }

    const line = rawLine.trim();

    if (!line) {
      i++;
      continue;
    }

    const section = detectSection(line);

    if (
      section !== "none" &&
      section !== "projects"
    ) {
      break;
    }

    if (isProjectsHeading(line)) {
      i++;
      continue;
    }

    const cleaned = cleanProjectLine(line);

    if (!cleaned) {
      i++;
      continue;
    }

    const hasTitleSeparator =
      /\s*\\?\*\s*/.test(cleaned);

    const titleParts =
      cleaned.split(/\s*\\?\*\s*/);

    const title = titleParts[0] ?? "";

    if (
      looksLikeProjectTitle(cleaned) &&
      (
        hasTitleSeparator ||
        /^[A-Z][A-Za-z0-9 -]{3,100}$/.test(title)
      )
    ) {
      flushProject();

      currentProject = cleaned;

      i++;
      continue;
    }

    if (isBullet(line)) {
      if (!currentProject) {
        currentProject = cleaned;
      } else {
        currentDetails.push(cleaned);
      }

      i++;
      continue;
    }

    if (currentProject) {
      currentDetails.push(cleaned);
    } else {
      currentProject = cleaned;
    }

    i++;
  }

  flushProject();

  return i;
}

function parseGenericSection(
  lines: string[],
  startIndex: number,
  section: Section,
  resume: ResumeData
): number {
  let i = startIndex;

  while (i < lines.length) {
    const rawLine = lines[i];

    if (rawLine === undefined) {
      i++;
      continue;
    }

    const line = rawLine.trim();

    if (!line) {
      i++;
      continue;
    }

    const nextSection = detectSection(line);

    if (
      nextSection !== "none" &&
      nextSection !== section
    ) {
      break;
    }

    const cleaned = cleanLine(line);

    if (!cleaned) {
      i++;
      continue;
    }

    if (section === "skills") {
      parseSkillsLine(line, resume);
    }

    if (section === "education") {
      parseEducationLine(line, resume);
    }

    if (section === "experience") {
      addUnique(resume.experience, cleaned);
    }

    i++;
  }

  return i;
}

export function parseResumeText(
  text: string
): ResumeData {
  const resume = emptyResume();

  if (!text || !text.trim()) {
    return resume;
  }

  const cleanedText = cleanExtractedText(text);

  const lines = cleanedText
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  parseContactInformation(
    cleanedText,
    resume
  );

  parseName(lines, resume);

  let currentSection: Section = "none";
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (line === undefined) {
      i++;
      continue;
    }

    const detectedSection =
      detectSection(line);

    if (detectedSection !== "none") {
      currentSection = detectedSection;
      i++;
      continue;
    }

    if (currentSection === "projects") {
      i = parseProjects(
        lines,
        i,
        resume
      );

      currentSection = "none";
      continue;
    }

    if (
      currentSection === "skills" ||
      currentSection === "education" ||
      currentSection === "experience"
    ) {
      i = parseGenericSection(
        lines,
        i,
        currentSection,
        resume
      );

      currentSection = "none";
      continue;
    }

    i++;
  }

  if (resume.projects.length === 0) {
    parseProjectsFallback(
      lines,
      resume
    );
  }

  if (resume.skills.length === 0) {
    parseSkillsFallback(
      lines,
      resume
    );
  }

  if (!resume.degree || !resume.branch) {
    parseEducationFallback(
      lines,
      resume
    );
  }

  return resume;
}

function parseProjectsFallback(
  lines: string[],
  resume: ResumeData
): void {
  let projectStart = -1;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (line === undefined) {
      continue;
    }

    const value = normalize(line);

    if (isProjectsHeading(value)) {
      projectStart = i + 1;
      break;
    }
  }

  if (projectStart === -1) {
    return;
  }

  let currentTitle = "";
  let details: string[] = [];

  const flush = (): void => {
    if (!currentTitle) {
      return;
    }

    const project =
      details.length > 0
        ? `${currentTitle} — ${details.join(" ")}`
        : currentTitle;

    addUnique(
      resume.projects,
      project
    );

    currentTitle = "";
    details = [];
  };

  for (
    let i = projectStart;
    i < lines.length;
    i++
  ) {
    const rawLine = lines[i];

    if (rawLine === undefined) {
      continue;
    }

    const line = rawLine.trim();

    if (!line) {
      continue;
    }

    const section = detectSection(line);

    if (
      section !== "none" &&
      section !== "projects"
    ) {
      break;
    }

    if (isProjectsHeading(line)) {
      continue;
    }

    const cleaned =
      cleanProjectLine(line);

    if (!cleaned) {
      continue;
    }

    if (isBullet(line)) {
      if (!currentTitle) {
        currentTitle = cleaned;
      } else {
        details.push(cleaned);
      }

      continue;
    }

    if (looksLikeProjectTitle(cleaned)) {
      flush();
      currentTitle = cleaned;
      continue;
    }

    if (currentTitle) {
      details.push(cleaned);
    }
  }

  flush();
}

function parseSkillsFallback(
  lines: string[],
  resume: ResumeData
): void {
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (line === undefined) {
      continue;
    }

    if (
      !isSkillsHeading(
        normalize(line)
      )
    ) {
      continue;
    }

    for (
      let j = i + 1;
      j < lines.length;
      j++
    ) {
      const nextLine = lines[j];

      if (nextLine === undefined) {
        continue;
      }

      if (
        detectSection(nextLine) !==
        "none"
      ) {
        break;
      }

      parseSkillsLine(
        nextLine,
        resume
      );
    }

    break;
  }
}

function parseEducationFallback(
  lines: string[],
  resume: ResumeData
): void {
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (line === undefined) {
      continue;
    }

    if (
      !isEducationHeading(
        normalize(line)
      )
    ) {
      continue;
    }

    const endIndex = Math.min(
      i + 15,
      lines.length
    );

    for (
      let j = i + 1;
      j < endIndex;
      j++
    ) {
      const educationLine = lines[j];

      if (educationLine === undefined) {
        continue;
      }

      if (
        detectSection(
          educationLine
        ) !== "none"
      ) {
        break;
      }

      parseEducationLine(
        educationLine,
        resume
      );
    }

    break;
  }
}

export async function uploadAndProcessResume(
  file: Express.Multer.File,
  _body: Record<string, unknown> = {}
): Promise<ResumeServiceResult> {
  if (!file) {
    throw new Error("Resume file is required.");
  }

  const extractedText =
    await extractResumeText(
      file.buffer
    );

  const resume =
    parseResumeText(extractedText);

  const candidateId =
    randomUUID();

  const candidateName =
    resume.name ||
    "Candidate";

  return {
    candidateId,
    candidateName,
    resume,
    extractedText,
  };
}

export async function analyzeResume(
  file: Express.Multer.File,
  jobTitle: string,
  jobDescription: string
): Promise<ResumeServiceResult> {
  if (!file) {
    throw new Error("Resume file is required.");
  }

  if (!jobTitle?.trim()) {
    throw new Error("Job title is required.");
  }

  if (!jobDescription?.trim()) {
    throw new Error(
      "Job description is required."
    );
  }

  const extractedText =
    await extractResumeText(
      file.buffer
    );

  const resume =
    parseResumeText(extractedText);

  const candidateId =
    randomUUID();

  const candidateName =
    resume.name ||
    "Candidate";

  const analysis =
    await analyzeWithGemini(
      resume,
      extractedText,
      jobTitle,
      jobDescription
    );

  return {
    candidateId,
    candidateName,
    resume,
    extractedText,
    analysis,
  };
}

async function analyzeWithGemini(
  resume: ResumeData,
  extractedText: string,
  jobTitle: string,
  jobDescription: string
): Promise<ResumeAnalysis> {
  const apiKey =
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured in the .env file."
    );
  }

  const model =
    process.env.GEMINI_MODEL ||
    "gemini-2.5-flash";

  const prompt = `
You are an AI resume screening system.

Analyze the candidate resume against the job description.

JOB TITLE:
${jobTitle}

JOB DESCRIPTION:
${jobDescription}

STRUCTURED RESUME:
${JSON.stringify(resume, null, 2)}

RAW RESUME TEXT:
${extractedText}

Return ONLY valid JSON.

Required JSON format:

{
  "matchScore": 0,
  "matchedSkills": [],
  "missingSkills": [],
  "recommendation": ""
}

Rules:

1. matchScore must be a number from 0 to 10.
2. matchedSkills must contain relevant skills from the resume.
3. missingSkills must contain important job skills missing from the resume.
4. recommendation MUST be exactly ONE short sentence.
5. recommendation MUST be less than 15 words.
6. Use concise recommendations such as:
   "Strongly recommended for an interview."
   "Recommended for an interview."
   "Consider for an interview."
   "Not recommended for this position."
7. Do not explain the recommendation.
8. Do not return markdown.
9. Do not return code fences.
10. Do not include any additional JSON fields.
`;

  const requestBody = {
    contents: [
      {
        parts: [
          {
            text: prompt,
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.2,
      responseMimeType: "application/json",
    },
  };

  let response: Response | null = null;
  let lastError = "";

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestBody),
        }
      );

      if (response.ok) {
        break;
      }

      lastError = await response.text();

      console.error(
        `Gemini API attempt ${attempt} failed:`,
        response.status,
        lastError
      );

      if (
        response.status !== 503 &&
        response.status !== 429
      ) {
        break;
      }

      if (attempt < 3) {
        await new Promise((resolve) =>
          setTimeout(
            resolve,
            attempt * 2000
          )
        );
      }
    } catch (error) {
      lastError =
        error instanceof Error
          ? error.message
          : "Unknown Gemini connection error";

      console.error(
        `Gemini connection attempt ${attempt} failed:`,
        lastError
      );

      if (attempt < 3) {
        await new Promise((resolve) =>
          setTimeout(
            resolve,
            attempt * 2000
          )
        );
      }
    }
  }

  if (!response || !response.ok) {
    if (response?.status === 503) {
      throw new Error(
        "Gemini is temporarily unavailable. Please try again in a few seconds."
      );
    }

    if (response?.status === 429) {
      throw new Error(
        "Gemini API quota exceeded. Please check your Gemini API quota."
      );
    }

    throw new Error(
      `Gemini API request failed with status ${
        response?.status ?? "unknown"
      }.`
    );
  }

  const data =
    (await response.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{
            text?: string;
          }>;
        };
      }>;
    };

  const generatedText =
    data.candidates?.[0]?.content
      ?.parts?.[0]?.text;

  if (!generatedText) {
    throw new Error(
      "Gemini returned an empty analysis."
    );
  }

  return parseGeminiAnalysis(
    generatedText
  );
}

function parseGeminiAnalysis(
  text: string
): ResumeAnalysis {
  let cleaned = text.trim();

  cleaned = cleaned
    .replace(/^```json/i, "")
    .replace(/^```/i, "")
    .replace(/```$/i, "")
    .trim();

  let parsed: unknown;

  try {
    parsed = JSON.parse(cleaned);
  } catch {
    const start =
      cleaned.indexOf("{");

    const end =
      cleaned.lastIndexOf("}");

    if (
      start === -1 ||
      end === -1 ||
      end <= start
    ) {
      throw new Error(
        "Gemini returned an invalid analysis response."
      );
    }

    try {
      parsed = JSON.parse(
        cleaned.slice(
          start,
          end + 1
        )
      );
    } catch {
      throw new Error(
        "Gemini returned an invalid JSON analysis."
      );
    }
  }

  const result =
    parsed as Partial<ResumeAnalysis>;

  let matchScore =
    typeof result.matchScore === "number"
      ? result.matchScore
      : Number(result.matchScore);

  if (!Number.isFinite(matchScore)) {
    matchScore = 0;
  }

  matchScore = Math.max(
    0,
    Math.min(10, matchScore)
  );

  const matchedSkills =
    Array.isArray(
      result.matchedSkills
    )
      ? result.matchedSkills
          .filter(
            (item): item is string =>
              typeof item === "string"
          )
          .map((item) =>
            item.trim()
          )
          .filter(Boolean)
      : [];

  const missingSkills =
    Array.isArray(
      result.missingSkills
    )
      ? result.missingSkills
          .filter(
            (item): item is string =>
              typeof item === "string"
          )
          .map((item) =>
            item.trim()
          )
          .filter(Boolean)
      : [];

  let recommendation =
    typeof result.recommendation === "string"
      ? result.recommendation.trim()
      : "";

  recommendation =
    recommendation.replace(/\s+/g, " ");

  if (!recommendation) {
    if (matchScore >= 8.5) {
      recommendation =
        "Strongly recommended for an interview.";
    } else if (matchScore >= 7) {
      recommendation =
        "Recommended for an interview.";
    } else if (matchScore >= 5) {
      recommendation =
        "Consider for an interview.";
    } else {
      recommendation =
        "Not recommended for this position.";
    }
  }

  const recommendationWords =
    recommendation.split(" ");

  if (recommendationWords.length > 15) {
    recommendation =
      recommendationWords
        .slice(0, 15)
        .join(" ")
        .replace(/[,:;]$/, "") + ".";
  }

  return {
    matchScore,
    matchedSkills,
    missingSkills,
    recommendation,
  };
}

export const uploadAndAnalyzeResume =
  analyzeResume;