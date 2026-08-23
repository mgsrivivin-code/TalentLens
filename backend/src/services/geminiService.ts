import "dotenv/config";
import { GoogleGenAI } from "@google/genai";
import type { ResumeData } from "./resumeService.js";

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  throw new Error(
    "GEMINI_API_KEY is missing from the environment variables."
  );
}

const ai = new GoogleGenAI({
  apiKey,
});

export interface GeminiAnalysis {
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  strengths: string[];
  weaknesses: string[];
  justification: string;
  suggestions: string[];
  resumeChanges: string[];
}

function normalizeSkill(skill: string): string {
  let normalized = skill
    .toLowerCase()
    .trim()
    .replace(/[.,;:()[\]{}]/g, "")
    .replace(/\s+/g, " ");

  const aliases: Record<string, string> = {
    "react.js": "react",
    reactjs: "react",
    react: "react",

    "node.js": "node.js",
    nodejs: "node.js",
    node: "node.js",

    "express.js": "express",
    expressjs: "express",
    express: "express",

    javascript: "javascript",
    js: "javascript",

    typescript: "typescript",
    ts: "typescript",

    mongodb: "mongodb",
    mongo: "mongodb",

    mysql: "mysql",

    postgresql: "postgresql",
    postgres: "postgresql",

    html5: "html",
    html: "html",

    css3: "css",
    css: "css",

    "c++": "c++",
    cpp: "c++",

    "c#": "c#",
    csharp: "c#",

    "rest api": "rest api",
    "rest apis": "rest api",
    "restful api": "rest api",
    "restful apis": "rest api",

    "git hub": "github",
    github: "github",

    "amazon web services": "aws",
    aws: "aws",

    "google cloud platform": "gcp",
    gcp: "gcp",

    "microsoft azure": "azure",
    azure: "azure",
  };

  return aliases[normalized] || normalized;
}

function skillsMatch(
  resumeSkill: string,
  requiredSkill: string
): boolean {
  const resumeNormalized = normalizeSkill(resumeSkill);
  const requiredNormalized = normalizeSkill(requiredSkill);

  if (resumeNormalized === requiredNormalized) {
    return true;
  }

  const relatedSkills: Record<string, string[]> = {
    react: ["react"],
    "node.js": ["node.js"],
    express: ["express"],
    mongodb: ["mongodb"],
    javascript: ["javascript"],
    typescript: ["typescript"],
    mysql: ["mysql"],
    postgresql: ["postgresql"],
    html: ["html"],
    css: ["css"],
    "rest api": ["rest api"],
  };

  return (
    relatedSkills[requiredNormalized]?.includes(
      resumeNormalized
    ) ?? false
  );
}

function findResumeSkillMatch(
  resumeSkills: string[],
  jobSkill: string
): string | null {
  for (const resumeSkill of resumeSkills) {
    if (skillsMatch(resumeSkill, jobSkill)) {
      return resumeSkill;
    }
  }

  return null;
}

function validateSkillResults(
  resume: ResumeData,
  analysis: GeminiAnalysis
): GeminiAnalysis {
  const resumeSkills = Array.isArray(resume.skills)
    ? resume.skills
    : [];

  const originalMatched = analysis.matchedSkills || [];
  const originalMissing = analysis.missingSkills || [];

  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const skill of originalMatched) {
    const resumeMatch = findResumeSkillMatch(
      resumeSkills,
      skill
    );

    if (resumeMatch) {
      if (!matchedSkills.includes(skill)) {
        matchedSkills.push(skill);
      }
    }
  }

  for (const skill of originalMissing) {
    const resumeMatch = findResumeSkillMatch(
      resumeSkills,
      skill
    );

    if (!resumeMatch) {
      if (!missingSkills.includes(skill)) {
        missingSkills.push(skill);
      }
    } else {
      if (!matchedSkills.includes(skill)) {
        matchedSkills.push(skill);
      }
    }
  }

  const uniqueMatchedSkills = Array.from(
    new Set(
      matchedSkills
        .map((skill) => skill.trim())
        .filter(Boolean)
    )
  );

  const uniqueMissingSkills = Array.from(
    new Set(
      missingSkills
        .map((skill) => skill.trim())
        .filter(Boolean)
    )
  );

  const finalMissingSkills = uniqueMissingSkills.filter(
    (missingSkill) =>
      !uniqueMatchedSkills.some((matchedSkill) =>
        skillsMatch(matchedSkill, missingSkill)
      )
  );

  return {
    ...analysis,
    matchedSkills: uniqueMatchedSkills,
    missingSkills: finalMissingSkills,
  };
}

function cleanJsonResponse(text: string): string {
  let cleaned = text.trim();

  if (cleaned.startsWith("```json")) {
    cleaned = cleaned.replace(
      /^```json\s*/i,
      ""
    );

    cleaned = cleaned.replace(
      /\s*```$/i,
      ""
    );
  } else if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(
      /^```\s*/i,
      ""
    );

    cleaned = cleaned.replace(
      /\s*```$/i,
      ""
    );
  }

  return cleaned.trim();
}

function normalizeArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter(
      (item): item is string =>
        typeof item === "string"
    )
    .map((item) => item.trim())
    .filter(Boolean);
}

function normalizeScore(value: unknown): number {
  const score = Number(value);

  if (!Number.isFinite(score)) {
    return 1;
  }

  return Math.min(
    10,
    Math.max(
      1,
      Math.round(score)
    )
  );
}

function normalizeAnalysis(
  data: unknown
): GeminiAnalysis {
  const object =
    typeof data === "object" &&
    data !== null
      ? (data as Record<string, unknown>)
      : {};

  return {
    matchScore: normalizeScore(
      object.matchScore
    ),

    matchedSkills: normalizeArray(
      object.matchedSkills
    ),

    missingSkills: normalizeArray(
      object.missingSkills
    ),

    strengths: normalizeArray(
      object.strengths
    ),

    weaknesses: normalizeArray(
      object.weaknesses
    ),

    justification:
      typeof object.justification === "string"
        ? object.justification.trim()
        : "",

    suggestions: normalizeArray(
      object.suggestions
    ),

    resumeChanges: normalizeArray(
      object.resumeChanges
    ),
  };
}

function buildResumeText(
  resume: ResumeData
): string {
  return `
Name:
${resume.name || "Not provided"}

Email:
${resume.email || "Not provided"}

Phone:
${resume.phone || "Not provided"}

Degree:
${resume.degree || "Not provided"}

Branch:
${resume.branch || "Not provided"}

Skills:
${
  resume.skills.length > 0
    ? resume.skills.join(", ")
    : "Not provided"
}

Education:
${
  resume.education.length > 0
    ? resume.education.join("\n")
    : "Not provided"
}

Experience:
${
  resume.experience.length > 0
    ? resume.experience.join("\n")
    : "Not provided"
}

Projects:
${
  resume.projects.length > 0
    ? resume.projects.join("\n")
    : "Not provided"
}
`.trim();
}

function buildPrompt(
  resume: ResumeData,
  jobTitle: string,
  jobDescription: string
): string {
  const resumeText = buildResumeText(resume);

  return `
You are an expert AI recruitment and resume screening assistant.

Compare the candidate resume with the target job.

Perform semantic matching rather than simple keyword matching.

IMPORTANT SKILL MATCHING RULES:

1. Only mark a skill as missing if it is genuinely absent
   from the resume.

2. Treat common technology naming variations as equivalent.

Examples:

React = React.js = ReactJS

Node = Node.js = NodeJS

Express = Express.js = ExpressJS

Mongo = MongoDB

JavaScript = JS

TypeScript = TS

HTML = HTML5

CSS = CSS3

REST API = REST APIs = RESTful API

3. If the resume contains React.js and the job requires React,
   mark React as MATCHED.

4. If the resume contains Node.js and the job requires Node,
   mark Node as MATCHED.

5. Do NOT require an exact spelling match.

6. Do NOT invent skills that are not supported by the resume.

7. Do NOT assume that unrelated technologies are equivalent.

For example:

GitHub does NOT automatically mean Docker.

Java does NOT automatically mean JavaScript.

MongoDB does NOT automatically mean MySQL.

Python does NOT automatically mean Django.

General programming experience does NOT automatically
satisfy a specific framework requirement.

Consider:

- Technical skills
- Programming languages
- Frameworks
- Databases
- Cloud technologies
- DevOps technologies
- APIs
- Projects
- Internship experience
- Professional experience
- Education
- Responsibilities
- Transferable technical knowledge
- Related technologies

Job Title:
${jobTitle || "Not provided"}

Job Description:
${jobDescription || "Not provided"}

Candidate Resume:
${resumeText}

Give a match score from 1 to 10.

Scoring:

1-2 = Very poor match
3-4 = Weak match
5-6 = Moderate match
7-8 = Strong match
9 = Very strong match
10 = Exceptional match

matchedSkills:

Only include important job requirements that are
actually supported by the resume.

missingSkills:

Only include important job requirements that are
not sufficiently supported by the resume.

IMPORTANT:

Before returning missingSkills, compare each requirement
against the complete candidate resume.

If the candidate has an equivalent technology,
do NOT put that requirement in missingSkills.

strengths:

Give specific strengths of this candidate for this
particular job.

weaknesses:

Give specific gaps between the candidate and the job.

justification:

Explain why the candidate received the score.

suggestions:

Give practical ways to improve the resume for this
particular job.

resumeChanges:

Give concrete sections or statements that could be improved.

Never tell the candidate to falsely claim a skill.

If recommending a missing skill, say it should only be added
if the candidate genuinely has that experience.

Return ONLY valid JSON.

Use exactly this format:

{
  "matchScore": 1,
  "matchedSkills": [],
  "missingSkills": [],
  "strengths": [],
  "weaknesses": [],
  "justification": "",
  "suggestions": [],
  "resumeChanges": []
}
`.trim();
}

export async function analyzeResumeWithGemini(
  resume: ResumeData,
  jobTitle: string,
  jobDescription: string
): Promise<GeminiAnalysis> {
  if (!resume) {
    throw new Error(
      "Resume data is required."
    );
  }

  if (
    !jobTitle.trim() &&
    !jobDescription.trim()
  ) {
    throw new Error(
      "Job title or job description is required."
    );
  }

  const prompt = buildPrompt(
    resume,
    jobTitle,
    jobDescription
  );

  console.log(
    "Sending resume analysis to Gemini..."
  );

  try {
    const response =
      await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: prompt,
        config: {
          temperature: 0.2,
          responseMimeType: "application/json",
        },
      });

    const text = response.text;

    if (!text || !text.trim()) {
      throw new Error(
        "Gemini returned an empty response."
      );
    }

    const cleaned = cleanJsonResponse(text);

    let parsed: unknown;

    try {
      parsed = JSON.parse(cleaned);
    } catch {
      console.error(
        "Gemini returned invalid JSON:"
      );

      console.error(text);

      throw new Error(
        "Gemini returned an invalid analysis format."
      );
    }

    const normalized =
      normalizeAnalysis(parsed);

    const validated =
      validateSkillResults(
        resume,
        normalized
      );

    console.log(
      "Original resume skills:",
      resume.skills
    );

    console.log(
      "Validated matched skills:",
      validated.matchedSkills
    );

    console.log(
      "Validated missing skills:",
      validated.missingSkills
    );

    return validated;
  } catch (error) {
    console.error(
      "Gemini analysis failed:",
      error
    );

    if (error instanceof Error) {
      throw new Error(
        `Gemini analysis failed: ${error.message}`
      );
    }

    throw new Error(
      "Gemini analysis failed."
    );
  }
}