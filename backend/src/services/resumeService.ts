import { createHash } from "node:crypto";
import { Application } from "../models/Application.js";
import { Assessment } from "../models/Assessment.js";
import { Candidate } from "../models/Candidate.js";
import { Job } from "../models/Job.js";
import RankingHistory from "../models/RankingHistory.js";
import { Resume } from "../models/Resume.js";
import { analyzeAgainstJob, findNameWithAi } from "./ai/operations.js";
import { AiError } from "./ai/types.js";
import { storeResumeFile } from "./fileStorage.js";
import { getRanking } from "./rankingService.js";
import { parseResumeText, type ParsedResume } from "./resumeParser.js";
import { extractResumeText } from "./textExtractor.js";

const sha256 = (value: Buffer | string) => createHash("sha256").update(value).digest("hex");
const isDuplicateKey = (error: unknown) => (error as { code?: number }).code === 11000;

/** Copies parsed values onto a candidate without erasing anything already known. */
function profileUpdate(parsed: ParsedResume) {
  const values = {
    phone: parsed.phone, profileSummary: parsed.profileSummary, degree: parsed.degree, branch: parsed.branch,
    university: parsed.university, graduationYear: parsed.graduationYear, cgpa: parsed.cgpa,
    linkedin: parsed.linkedin, github: parsed.github, technicalSkills: parsed.skills,
    softSkills: parsed.softSkills, education: parsed.education, experience: parsed.experience,
    projects: parsed.projects, certifications: parsed.certifications,
  };
  return Object.fromEntries(
    Object.entries(values).filter(([, v]) => v !== null && v !== "" && !(Array.isArray(v) && v.length === 0)),
  );
}

/** Email is the only cross-file identity key. Names are never used to merge people. */
async function findOrCreateCandidate(email: string, fileHash: string) {
  if (email) {
    const byEmail = await Candidate.findOne({ email });
    if (byEmail) return byEmail;
  }
  // The identical file uploaded again belongs to the same person even without an email.
  const sameFile = await Resume.findOne({ fileHash }).lean();
  if (sameFile) {
    const existing = await Candidate.findById(sameFile.candidateId);
    if (existing) return existing;
  }
  try {
    return await Candidate.create(email ? { email } : {});
  } catch (error) {
    if (!isDuplicateKey(error)) throw error; // another request created it first
    return (await Candidate.findOne({ email }))!;
  }
}

export async function ingestResume(file: Express.Multer.File) {
  const { text, kind } = await extractResumeText(file.buffer);
  const { resume: parsed, name } = parseResumeText(text);
  const fileHash = sha256(file.buffer);

  const candidate = await findOrCreateCandidate(parsed.email, fileHash);

  // Never overwrite a name a recruiter has corrected.
  if (candidate.nameSource !== "manual") {
    let fullName = name.confidence === "high" ? name.name : "";
    let source: "parsed" | "ai" = "parsed";
    if (!fullName && !candidate.fullName) {
      try {
        fullName = await findNameWithAi(text);
        source = "ai";
      } catch (error) {
        if (!(error instanceof AiError)) throw error; // without AI the name stays "not detected"
      }
    }
    if (fullName) {
      candidate.fullName = fullName;
      candidate.nameSource = source;
    }
  }
  candidate.set(profileUpdate(parsed));

  let resume = await Resume.findOne({ candidateId: candidate._id, fileHash });
  if (!resume) {
    const storagePath = await storeResumeFile(fileHash, kind, file.buffer);
    const latest = await Resume.findOne({ candidateId: candidate._id }).sort({ version: -1 }).lean();
    resume = await Resume.create({
      candidateId: candidate._id,
      originalFileName: file.originalname,
      fileType: kind,
      fileHash,
      storagePath,
      extractedText: text,
      parsedResume: { ...parsed, name: candidate.fullName },
      version: (latest?.version ?? 0) + 1,
      parsingStatus: candidate.fullName && parsed.skills.length ? "parsed" : "partial",
    });
  }

  if (!candidate.resumeIds.some((id) => id.equals(resume._id))) candidate.resumeIds.push(resume._id);
  await candidate.save();

  return { candidate, resume, extractedText: text, parsed: { ...parsed, name: candidate.fullName ?? "" } };
}

async function findOrCreateJob(title: string, description: string) {
  const fingerprint = sha256(`${title.toLowerCase()}\n${description.replace(/\s+/g, " ").toLowerCase()}`);
  return Job.findOneAndUpdate(
    { fingerprint },
    { $setOnInsert: { title, description, fingerprint } },
    { upsert: true, returnDocument: "after" },
  );
}

export async function analyzeForJob(file: Express.Multer.File, jobTitle: string, jobDescription: string) {
  const ingested = await ingestResume(file);
  const { candidate, resume, extractedText } = ingested;
  const job = await findOrCreateJob(jobTitle, jobDescription);
  const key = { candidateId: candidate._id, jobId: job._id };

  await Application.updateOne(
    key,
    { $set: { resumeId: resume._id }, $setOnInsert: { applicationDate: new Date() } },
    { upsert: true },
  );

  try {
    const { data, meta } = await analyzeAgainstJob(extractedText, candidate.fullName ?? "", jobTitle, jobDescription);
    const assessment = await Assessment.create({ ...data, ...key, resumeId: resume._id, ai: meta });
    await Application.updateOne(key, { $set: { assessmentId: assessment._id } });
    await saveRankingSnapshot(String(candidate._id), String(job._id), String(resume._id), String(assessment._id));
    return {
      ...ingested, job, assessmentId: String(assessment._id),
      analysis: { ...data, ai: meta }, analysisStatus: "completed" as const, analysisError: null,
    };
  } catch (error) {
    if (!(error instanceof AiError)) throw error;
    // The candidate and resume are already saved; report the failure instead of inventing a score.
    return {
      ...ingested, job, assessmentId: null, analysis: null,
      analysisStatus: "failed" as const, analysisError: error.message,
    };
  }
}

async function saveRankingSnapshot(candidateId: string, jobId: string, resumeId: string, assessmentId: string) {
  const row = (await getRanking(jobId)).find((r) => r.candidateId === candidateId);
  if (!row) return;
  const previous = await RankingHistory.findOne({ candidateId, jobId }).sort({ createdAt: -1 }).lean();
  await RankingHistory.create({
    candidateId, jobId, resumeId, assessmentId,
    candidateName: row.candidateName,
    matchScore: row.matchScore,
    rank: row.rank,
    previousRank: previous?.rank ?? null,
    matchedSkills: row.matchedSkills,
    missingSkills: row.missingSkills,
    recommendation: row.recommendation,
  });
}
