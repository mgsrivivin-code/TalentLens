import { Router, Request, Response } from "express";
import {
  generateCandidateRanking,
  getLatestCandidateRanking,
} from "../services/rankingService.js";

const router = Router();

/*
 * GET /api/ranking
 *
 * Generates a fresh ranking from the candidates
 * already stored in MongoDB.
 */
router.get(
  "/",
  async (
    _req: Request,
    res: Response
  ) => {
    try {
      const candidates =
        await generateCandidateRanking();

      return res.status(200).json({
        success: true,
        message:
          candidates.length > 0
            ? "Candidate ranking generated successfully."
            : "No candidates found.",
        count: candidates.length,
        candidates,
      });
    } catch (error) {
      console.error(
        "GET /api/ranking error:",
        error
      );

      return res.status(500).json({
        success: false,
        message:
          "Failed to generate candidate ranking.",
        error:
          error instanceof Error
            ? error.message
            : "Unknown ranking error.",
      });
    }
  }
);

/*
 * GET /api/ranking/latest
 *
 * Returns the latest saved ranking history.
 */
router.get(
  "/latest",
  async (
    _req: Request,
    res: Response
  ) => {
    try {
      const candidates =
        await getLatestCandidateRanking();

      return res.status(200).json({
        success: true,
        message:
          "Latest candidate ranking retrieved successfully.",
        count: candidates.length,
        candidates,
      });
    } catch (error) {
      console.error(
        "GET /api/ranking/latest error:",
        error
      );

      return res.status(500).json({
        success: false,
        message:
          "Failed to retrieve latest candidate ranking.",
        error:
          error instanceof Error
            ? error.message
            : "Unknown ranking error.",
      });
    }
  }
);

export default router;