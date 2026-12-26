import { Router, type Response } from "express";
import mongoose from "mongoose";
import { getProvider } from "../services/ai/providers.js";

const router = Router();
const connected = () => mongoose.connection.readyState === 1;

function database(res: Response) {
  res.status(connected() ? 200 : 503).json({
    success: connected(),
    message: connected() ? "TalentLens backend is running." : "Database is not connected.",
    mongodb: connected() ? "connected" : "disconnected",
  });
}

router.get("/", (_req, res) => database(res));
router.get("/database", (_req, res) => database(res));
router.get("/ai", (_req, res) => {
  const provider = getProvider();
  // Reports configuration only; it does not spend quota by calling the model.
  res.json({ success: true, configured: Boolean(provider), provider: provider?.name ?? null, model: provider?.model ?? null });
});

export default router;
