import { Router } from "express";
import multer from "multer";
import {
  uploadResume,
  analyzeResume,
} from "../controllers/resumeController.js";

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
  fileFilter: (_req, file, callback) => {
    const isPdf =
      file.mimetype === "application/pdf" ||
      file.originalname.toLowerCase().endsWith(".pdf");

    const isDocx =
      file.mimetype ===
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      file.originalname.toLowerCase().endsWith(".docx");

    if (isPdf || isDocx) {
      callback(null, true);
      return;
    }

    callback(new Error("Only PDF and DOCX files are allowed."));
  },
});

router.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Resume API is working.",
  });
});

router.post(
  "/upload",
  upload.single("resume"),
  uploadResume
);

router.post(
  "/analyze",
  upload.single("resume"),
  analyzeResume
);

export default router;