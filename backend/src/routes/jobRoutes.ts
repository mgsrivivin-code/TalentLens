import { Router } from "express";
import { Job } from "../models/Job.js";
import { HttpError, requireObjectId } from "../utils/http.js";

const router = Router();

router.get("/", async (_req, res) => {
  const jobs = await Job.find().sort({ createdAt: -1 }).limit(200).lean();
  res.json({ success: true, jobs });
});
router.get("/:id", async (req, res) => {
  const job = await Job.findById(requireObjectId(req.params.id, "job id")).lean();
  if (!job) throw new HttpError(404, "Job not found.");
  res.json({ success: true, job });
});

export default router;
