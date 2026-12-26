import { Router, type Request, type Response } from "express";
import RankingHistory from "../models/RankingHistory.js";
import { getRanking } from "../services/rankingService.js";
import { requireObjectId } from "../utils/http.js";

const router = Router();

async function send(res: Response, jobId?: string) {
  const candidates = await getRanking(jobId);
  res.json({
    success: true,
    message: candidates.length ? "Candidate ranking generated." : "No candidates found.",
    count: candidates.length,
    candidates,
  });
}

const list = async (req: Request, res: Response) => {
  const jobId = req.query.jobId ? requireObjectId(req.query.jobId, "jobId") : undefined;
  await send(res, jobId);
};

router.get("/", list);
router.get("/latest", list);
router.get("/jobs/:jobId", async (req, res) => send(res, requireObjectId(req.params.jobId, "jobId")));
router.get("/jobs/:jobId/history", async (req, res) => {
  const jobId = requireObjectId(req.params.jobId, "jobId");
  const history = await RankingHistory.find({ jobId }).sort({ createdAt: -1 }).limit(500).lean();
  res.json({ success: true, history });
});

export default router;
