import { Router } from "express";
import RankingHistory from "../models/RankingHistory.js";
import { HttpError, requireObjectId } from "../utils/http.js";

/** All saved snapshots, including rows written by the earlier version (read-only). */
const router = Router();

router.get("/", async (_req, res) => {
  const history = await RankingHistory.find().sort({ createdAt: -1 }).limit(500).lean();
  res.json({ success: true, count: history.length, history });
});
router.get("/:id", async (req, res) => {
  const history = await RankingHistory.findById(requireObjectId(req.params.id, "history id")).lean();
  if (!history) throw new HttpError(404, "Ranking history not found.");
  res.json({ success: true, history });
});

export default router;
