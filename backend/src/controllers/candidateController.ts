import type { Request, Response } from "express";
import { z } from "zod";
import { Application } from "../models/Application.js";
import { Assessment } from "../models/Assessment.js";
import { Candidate } from "../models/Candidate.js";
import { Resume } from "../models/Resume.js";
import { HttpError, requireObjectId } from "../utils/http.js";

const listQuery = z.object({
  search: z.string().trim().max(100).default(""),
  page: z.coerce.number().int().min(1).catch(1),
  limit: z.coerce.number().int().min(1).max(100).catch(20),
});

export async function listCandidates(req: Request, res: Response): Promise<void> {
  const parsed = listQuery.safeParse(req.query);
  if (!parsed.success) throw new HttpError(400, "Invalid search parameters.");
  const { search, page, limit } = parsed.data;
  const pattern = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const filter = search ? { $or: [{ fullName: pattern }, { email: pattern }] } : {};
  const [candidates, total] = await Promise.all([
    Candidate.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Candidate.countDocuments(filter),
  ]);
  res.json({ success: true, candidates, total, page, limit });
}

async function mustExist(req: Request) {
  const id = requireObjectId(req.params.id, "candidate id");
  const candidate = await Candidate.findById(id);
  if (!candidate) throw new HttpError(404, "Candidate not found.");
  return candidate;
}

export async function getCandidate(req: Request, res: Response): Promise<void> {
  res.json({ success: true, candidate: await mustExist(req) });
}

const updateBody = z
  .object({
    fullName: z.string().trim().min(1).max(100),
    email: z.union([z.email(), z.literal("")]),
    phone: z.string().trim().max(30),
    location: z.string().trim().max(100),
    degree: z.string().trim().max(200),
    branch: z.string().trim().max(100),
  })
  .partial()
  .strict();

export async function updateCandidate(req: Request, res: Response): Promise<void> {
  const parsed = updateBody.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, "Invalid candidate details.");
  const candidate = await mustExist(req);
  const { email, fullName, ...rest } = parsed.data;
  candidate.set(rest);
  if (fullName !== undefined) candidate.set({ fullName, nameSource: "manual" });
  if (email !== undefined) {
    const value = email.toLowerCase();
    if (value && (await Candidate.exists({ email: value, _id: { $ne: candidate._id } }))) {
      throw new HttpError(409, "Another candidate already uses this email.");
    }
    candidate.set("email", value || undefined);
  }
  await candidate.save();
  res.json({ success: true, candidate });
}

export async function candidateResumes(req: Request, res: Response): Promise<void> {
  const candidate = await mustExist(req);
  const resumes = await Resume.find({ candidateId: candidate._id }).select("-extractedText").sort({ version: -1 }).lean();
  res.json({ success: true, resumes });
}

export async function candidateAssessments(req: Request, res: Response): Promise<void> {
  const candidate = await mustExist(req);
  const assessments = await Assessment.find({ candidateId: candidate._id }).sort({ createdAt: -1 }).lean();
  res.json({ success: true, assessments });
}

export async function candidateApplications(req: Request, res: Response): Promise<void> {
  const candidate = await mustExist(req);
  const applications = await Application.find({ candidateId: candidate._id }).populate("jobId", "title").lean();
  res.json({ success: true, applications });
}
