import { Application } from "../models/Application.js";
import { Assessment } from "../models/Assessment.js";
import { Candidate } from "../models/Candidate.js";
import { Job } from "../models/Job.js";

export interface RankingRow {
  rank: number;
  candidateId: string;
  candidateName: string;
  email: string;
  jobId: string;
  jobTitle: string;
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  recommendation: string;
  applicationStatus: string;
}

/** One row per application, using its latest assessment and the candidate's current name. */
export async function getRanking(jobId?: string): Promise<RankingRow[]> {
  const applications = await Application.find({ ...(jobId ? { jobId } : {}), assessmentId: { $ne: null } }).lean();
  const [assessments, candidates, jobs] = await Promise.all([
    Assessment.find({ _id: { $in: applications.map((a) => a.assessmentId) } }).lean(),
    Candidate.find({ _id: { $in: applications.map((a) => a.candidateId) } }).lean(),
    Job.find({ _id: { $in: applications.map((a) => a.jobId) } }).lean(),
  ]);
  const byId = <T extends { _id: unknown }>(docs: T[]) => new Map(docs.map((d) => [String(d._id), d]));
  const assessmentMap = byId(assessments);
  const candidateMap = byId(candidates);
  const jobMap = byId(jobs);

  const rows = applications.flatMap((application) => {
    const assessment = assessmentMap.get(String(application.assessmentId));
    const candidate = candidateMap.get(String(application.candidateId));
    if (!assessment || !candidate) return [];
    return [{
      rank: 0,
      candidateId: String(candidate._id),
      candidateName: candidate.fullName ?? "",
      email: candidate.email ?? "",
      jobId: String(application.jobId),
      jobTitle: jobMap.get(String(application.jobId))?.title ?? "",
      matchScore: assessment.matchScore,
      matchedSkills: assessment.matchedSkills,
      missingSkills: assessment.missingSkills,
      recommendation: assessment.recommendation ?? "",
      applicationStatus: application.applicationStatus,
      appliedAt: application.applicationDate.getTime(),
    }];
  });

  // Ties: more matched skills, fewer missing skills, then earlier application.
  rows.sort((a, b) =>
    b.matchScore - a.matchScore ||
    b.matchedSkills.length - a.matchedSkills.length ||
    a.missingSkills.length - b.missingSkills.length ||
    a.appliedAt - b.appliedAt ||
    a.candidateId.localeCompare(b.candidateId));

  return rows.map(({ appliedAt: _appliedAt, ...row }, index) => ({ ...row, rank: index + 1 }));
}
