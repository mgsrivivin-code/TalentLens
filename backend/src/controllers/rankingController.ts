import { Request, Response } from "express";
import {
  generateCandidateRanking,
} from "../services/rankingService.js";

export async function getRanking(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const jobId =
      typeof req.query.jobId === "string"
        ? req.query.jobId.trim()
        : undefined;

    console.log("Ranking request:", {
      jobId,
    });

    const ranking =
      await generateCandidateRanking(jobId);

    console.log(
      "Ranking result:",
      ranking
    );

    res.status(200).json({
      success: true,
      message:
        "Candidate ranking generated successfully.",
      count: ranking.length,
      candidates: ranking,
    });
  } catch (error) {
    console.error(
      "CANDIDATE RANKING ERROR:",
      error
    );

    res.status(500).json({
      success: false,
      message:
        "Failed to generate candidate ranking.",
      error:
        error instanceof Error
          ? error.message
          : "Unknown error",
    });
  }
}