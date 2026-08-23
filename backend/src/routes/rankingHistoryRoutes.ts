import express, {
  Request,
  Response,
} from "express";

import mongoose from "mongoose";

import RankingHistory from "../models/RankingHistory.js";

const router = express.Router();

/*
 * GET /api/ranking-history
 *
 * Get all ranking history records.
 */
router.get(
  "/",
  async (
    _req: Request,
    res: Response
  ): Promise<void> => {
    try {
      const history =
        await RankingHistory.find({})
          .sort({
            createdAt: -1,
          })
          .lean();

      res.status(200).json({
        success: true,
        count: history.length,
        history,
      });
    } catch (error) {
      console.error(
        "Ranking history error:",
        error
      );

      res.status(500).json({
        success: false,
        message:
          "Failed to retrieve ranking history.",
      });
    }
  }
);

/*
 * GET /api/ranking-history/:id
 *
 * Get one ranking history record.
 */
router.get(
  "/:id",
  async (
    req: Request,
    res: Response
  ): Promise<void> => {
    try {
      const id = req.params.id;

      /*
       * Express can type route parameters as
       * string | string[] | undefined.
       *
       * We only accept a normal string here.
       */
      if (
        typeof id !== "string" ||
        !id.trim()
      ) {
        res.status(400).json({
          success: false,
          message:
            "Ranking history ID is required.",
        });

        return;
      }

      /*
       * Validate MongoDB ObjectId before querying.
       */
      if (
        !mongoose.Types.ObjectId.isValid(id)
      ) {
        res.status(400).json({
          success: false,
          message:
            "Invalid ranking history ID.",
        });

        return;
      }

      const history =
        await RankingHistory.findById(id)
          .lean();

      if (!history) {
        res.status(404).json({
          success: false,
          message:
            "Ranking history not found.",
        });

        return;
      }

      res.status(200).json({
        success: true,
        history,
      });
    } catch (error) {
      console.error(
        "Ranking history lookup error:",
        error
      );

      res.status(500).json({
        success: false,
        message:
          "Failed to retrieve ranking history.",
      });
    }
  }
);

export default router;