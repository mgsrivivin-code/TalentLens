import { Router } from "express";
import multer from "multer";
import { analyzeResume, uploadResume } from "../controllers/resumeController.js";
import { Resume } from "../models/Resume.js";
import { HttpError, requireObjectId } from "../utils/http.js";

// File type is verified from the file's bytes during text extraction.
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, files: 1, fields: 5 } });

/** Mounted at /api/resume (used by the current UI) and /api/resumes. */
const router = Router();

router.get("/", (_req, res) => {
  res.json({ success: true, message: "Resume API is working." });
});
router.post("/upload", upload.single("resume"), uploadResume);
router.post("/analyze", upload.single("resume"), analyzeResume);
router.get("/:id", async (req, res) => {
  const resume = await Resume.findById(requireObjectId(req.params.id, "resume id")).lean();
  if (!resume) throw new HttpError(404, "Resume not found.");
  res.json({ success: true, resume });
});

export default router;
