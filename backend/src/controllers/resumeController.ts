import type { Request, Response } from "express";
import { analyzeForJob, ingestResume } from "../services/resumeService.js";
import { HttpError } from "../utils/http.js";

type Ingested = Awaited<ReturnType<typeof ingestResume>>;

function payload({ candidate, resume, parsed, extractedText }: Ingested, fileName: string) {
  return {
    candidateId: String(candidate._id),
    candidateName: candidate.fullName ?? "",
    nameDetected: Boolean(candidate.fullName),
    resumeId: String(resume._id),
    resumeVersion: resume.version,
    fileName,
    resume: { ...parsed, email: candidate.email ?? "" },
    extractedText,
  };
}

export async function uploadResume(req: Request, res: Response): Promise<void> {
  if (!req.file) throw new HttpError(400, "Please upload a resume file.");
  const result = await ingestResume(req.file);
  res.status(201).json({ success: true, message: "Resume saved.", ...payload(result, req.file.originalname) });
}

export async function analyzeResume(req: Request, res: Response): Promise<void> {
  if (!req.file) throw new HttpError(400, "Please upload a resume file.");
  const jobTitle = String(req.body?.jobTitle ?? "").trim();
  const jobDescription = String(req.body?.jobDescription ?? "").trim();
  if (!jobTitle) throw new HttpError(400, "Job title is required.");
  if (!jobDescription) throw new HttpError(400, "Job description is required.");
  if (jobTitle.length > 200 || jobDescription.length > 20000) throw new HttpError(400, "Job details are too long.");

  const result = await analyzeForJob(req.file, jobTitle, jobDescription);
  res.status(200).json({
    success: true,
    message: result.analysis
      ? "Resume analyzed and saved."
      : `Resume saved, but AI analysis failed: ${result.analysisError}`,
    ...payload(result, req.file.originalname),
    jobId: String(result.job._id),
    job: { title: jobTitle, description: jobDescription },
    assessmentId: result.assessmentId,
    analysis: result.analysis,
    analysisStatus: result.analysisStatus,
    analysisError: result.analysisError,
  });
}
