export interface AIAnalysisResult {
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  strengths: string[];
  weaknesses: string[];
  justification: string;
  suggestions: string[];
  resumeChanges: string[];
}

interface AnalyzeInput {
  resumeText: string;
  jobTitle: string;
  jobDescription: string;
}

const OPENAI_API_URL = "https://api.openai.com/v1/chat/completions";

function cleanJsonResponse(content: string): string {
  let cleaned = content.trim();

  if (cleaned.startsWith("```json")) {
    cleaned = cleaned.replace(/^```json\s*/i, "");
    cleaned = cleaned.replace(/\s*```$/i, "");
  } else if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```\s*/i, "");
    cleaned = cleaned.replace(/\s*```$/i, "");
  }

  return cleaned.trim();
}

function fallbackAnalysis(
  resumeText: string,
  jobTitle: string,
  jobDescription: string
): AIAnalysisResult {
  const resumeLower = resumeText.toLowerCase();
  const jobLower = `${jobTitle} ${jobDescription}`.toLowerCase();

  const commonSkills = [
    "JavaScript",
    "TypeScript",
    "React",
    "Node.js",
    "Express.js",
    "Python",
    "Java",
    "C++",
    "C#",
    "SQL",
    "MongoDB",
    "MySQL",
    "PostgreSQL",
    "AWS",
    "Azure",
    "Docker",
    "Kubernetes",
    "Git",
    "GitHub",
    "REST API",
    "GraphQL",
    "Machine Learning",
    "Python",
    "TensorFlow",
    "PyTorch",
    "HTML",
    "CSS",
    "Angular",
    "Vue.js",
  ];

  const requiredSkills = commonSkills.filter((skill) =>
    jobLower.includes(skill.toLowerCase())
  );

  const matchedSkills = requiredSkills.filter((skill) =>
    resumeLower.includes(skill.toLowerCase())
  );

  const missingSkills = requiredSkills.filter(
    (skill) => !resumeLower.includes(skill.toLowerCase())
  );

  const matchScore =
    requiredSkills.length === 0
      ? 5
      : Math.round(
          (matchedSkills.length / requiredSkills.length) * 10
        );

  return {
    matchScore,
    matchedSkills,
    missingSkills,

    strengths:
      matchedSkills.length > 0
        ? [
            `Candidate demonstrates experience with ${matchedSkills.join(
              ", "
            )}.`,
            "Resume contains relevant technical experience.",
          ]
        : [
            "Resume contains professional and technical information.",
          ],

    weaknesses:
      missingSkills.length > 0
        ? [
            `The resume does not clearly demonstrate ${missingSkills.join(
              ", "
            )}.`,
            "Some job-specific requirements could be emphasized more clearly.",
          ]
        : [
            "The resume could be made more specific to the target role.",
          ],

    justification:
      `Based on the available resume and job information, the estimated fit for ${jobTitle || "the target position"} is ${matchScore}/10. ` +
      `The analysis found ${matchedSkills.length} matching technical requirement(s)` +
      (missingSkills.length > 0
        ? ` and ${missingSkills.length} requirement(s) that should be strengthened.`
        : "."),

    suggestions: [
      ...missingSkills.map(
        (skill) =>
          `If you genuinely have ${skill} experience, add it to the skills section and relevant project or experience descriptions.`
      ),
      "Use measurable achievements wherever possible.",
      "Tailor the professional summary to the target job.",
      "Prioritize the most relevant technical skills near the top of the resume.",
    ],

    resumeChanges: [
      `Add a job-focused summary mentioning ${jobTitle || "the target role"}.`,
      ...missingSkills.map(
        (skill) =>
          `Consider adding evidence of ${skill} experience if you actually have it.`
      ),
      "Rewrite relevant project descriptions to emphasize impact and technologies used.",
    ],
  };
}

export async function analyzeResumeWithAI(
  input: AnalyzeInput
): Promise<AIAnalysisResult> {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    console.warn(
      "OPENAI_API_KEY is not configured. Using local fallback analysis."
    );

    return fallbackAnalysis(
      input.resumeText,
      input.jobTitle,
      input.jobDescription
    );
  }

  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";

  const systemPrompt = `
You are TalentLens, an intelligent resume screening and resume improvement assistant.

Your task is to compare a candidate's resume with a target job.

Evaluate:
1. Semantic fit between the resume and job.
2. Technical skills.
3. Experience relevance.
4. Education relevance.
5. Projects.
6. Evidence of responsibilities and achievements.
7. Missing or weak requirements.

Do NOT invent candidate experience.

Only recommend adding a skill, technology, achievement, or experience if the candidate genuinely has it.

The matchScore must be an integer from 1 to 10.

Return ONLY valid JSON.

Required JSON structure:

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

Rules:

- matchedSkills: skills/requirements clearly supported by the resume.
- missingSkills: important job requirements not clearly supported.
- strengths: 3 to 6 concise points.
- weaknesses: 2 to 5 concise points.
- justification: explain why the score was assigned.
- suggestions: practical ways to improve the resume for this job.
- resumeChanges: specific sections/content that should be changed.
- Never fabricate experience.
- Do not recommend keyword stuffing.
- Keep suggestions professional and actionable.
`;

  const userPrompt = `
TARGET JOB TITLE:
${input.jobTitle}

TARGET JOB DESCRIPTION:
${input.jobDescription}

CANDIDATE RESUME:
${input.resumeText}
`;

  try {
    const response = await fetch(OPENAI_API_URL, {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },

      body: JSON.stringify({
        model,

        messages: [
          {
            role: "system",
            content: systemPrompt,
          },
          {
            role: "user",
            content: userPrompt,
          },
        ],

        temperature: 0.2,

        response_format: {
          type: "json_object",
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();

      console.error("OpenAI API error:", errorText);

      throw new Error(
        `AI service returned status ${response.status}`
      );
    }

    const data = await response.json();

    const content =
      data?.choices?.[0]?.message?.content;

    if (!content || typeof content !== "string") {
      throw new Error(
        "AI service returned an empty response."
      );
    }

    const cleaned = cleanJsonResponse(content);

    const parsed = JSON.parse(cleaned) as AIAnalysisResult;

    const matchScore = Number(parsed.matchScore);

    return {
      matchScore: Math.max(
        1,
        Math.min(
          10,
          Number.isFinite(matchScore) ? Math.round(matchScore) : 5
        )
      ),

      matchedSkills: Array.isArray(parsed.matchedSkills)
        ? parsed.matchedSkills.map(String)
        : [],

      missingSkills: Array.isArray(parsed.missingSkills)
        ? parsed.missingSkills.map(String)
        : [],

      strengths: Array.isArray(parsed.strengths)
        ? parsed.strengths.map(String)
        : [],

      weaknesses: Array.isArray(parsed.weaknesses)
        ? parsed.weaknesses.map(String)
        : [],

      justification:
        typeof parsed.justification === "string"
          ? parsed.justification
          : "No justification was returned.",

      suggestions: Array.isArray(parsed.suggestions)
        ? parsed.suggestions.map(String)
        : [],

      resumeChanges: Array.isArray(parsed.resumeChanges)
        ? parsed.resumeChanges.map(String)
        : [],
    };
  } catch (error) {
    console.error("AI analysis failed:", error);

    return fallbackAnalysis(
      input.resumeText,
      input.jobTitle,
      input.jobDescription
    );
  }
}