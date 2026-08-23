import mongoose from "mongoose";
import RankingHistory from "../models/RankingHistory.js";

export interface RankingCandidate {
  rank: number;
  candidateId: string;
  candidateName: string;
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  recommendation: string;
}

function toNumber(value: unknown): number {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  if (typeof value === "string") {
    const parsed = Number(value);

    return Number.isFinite(parsed) ? parsed : 0;
  }

  return 0;
}

function toString(
  value: unknown,
  fallback = ""
): string {
  if (
    typeof value === "string" &&
    value.trim()
  ) {
    return value.trim();
  }

  return fallback;
}

function toStringArray(
  value: unknown
): string[] {
  if (Array.isArray(value)) {
    return value
      .filter(
        (item): item is string =>
          typeof item === "string"
      )
      .map((item) => item.trim())
      .filter(Boolean);
  }

  if (typeof value === "string") {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
}

function getRecommendation(
  recommendation: string,
  score: number
): string {
  if (recommendation) {
    return recommendation;
  }

  if (score >= 8.5) {
    return "Highly Recommended";
  }

  if (score >= 7) {
    return "Recommended";
  }

  if (score >= 5) {
    return "Consider for Screening";
  }

  return "Needs Improvement";
}

export async function generateCandidateRanking(
  jobId?: string
): Promise<RankingCandidate[]> {
  try {
    if (mongoose.connection.readyState !== 1) {
      throw new Error(
        "MongoDB is not connected."
      );
    }

    /*
     * RankingHistory contains the actual resume
     * analysis results.
     */
    const query: Record<string, unknown> = {};

    /*
     * Only use jobId if it exists in your
     * RankingHistory schema.
     */
    if (jobId) {
      query.jobId = jobId;
    }

    const history =
      await RankingHistory.find(query)
        .sort({
          matchScore: -1,
          createdAt: -1,
        })
        .lean();

    if (!history.length) {
      return [];
    }

    const ranking: RankingCandidate[] =
      history
        .map((item) => {
          /*
           * Keep matchScore on a 0-10 scale.
           *
           * Gemini:
           * 8.7 -> 8.7
           * 7.5 -> 7.5
           */
          let matchScore =
            toNumber(item.matchScore);

          matchScore = Math.max(
            0,
            Math.min(10, matchScore)
          );

          matchScore =
            Math.round(matchScore * 10) / 10;

          return {
            rank: 0,

            candidateId:
              toString(item.candidateId) ||
              String(item._id),

            candidateName:
              toString(
                item.candidateName,
                "Candidate"
              ),

            matchScore,

            matchedSkills:
              toStringArray(
                item.matchedSkills
              ),

            missingSkills:
              toStringArray(
                item.missingSkills
              ),

            recommendation:
              getRecommendation(
                toString(item.recommendation),
                matchScore
              ),
          };
        })
        .sort(
          (a, b) =>
            b.matchScore - a.matchScore
        );

    ranking.forEach(
      (candidate, index) => {
        candidate.rank = index + 1;
      }
    );

    return ranking;
  } catch (error) {
    console.error(
      "Candidate ranking generation error:",
      error
    );

    throw error;
  }
}

export async function getLatestCandidateRanking(): Promise<
  RankingCandidate[]
> {
  return generateCandidateRanking();
}