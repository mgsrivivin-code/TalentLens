import { Router } from "express";
import multer from "multer";
import { analyzeResume } from "../controllers/aiController.js";

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 10 * 1024 * 1024,
  },

  fileFilter: (_req, file, callback) => {
    const isPdf =
      file.mimetype === "application/pdf" ||
      file.originalname
        .toLowerCase()
        .endsWith(".pdf");

    const isWord =
      file.mimetype ===
        "application/msword" ||
      file.mimetype ===
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

    if (isPdf || isWord) {
      callback(null, true);
      return;
    }

    callback(
      new Error(
        "Only PDF or Word resume files are allowed."
      )
    );
  },
});

router.post(
  "/analyze",
  upload.single("resume"),
  analyzeResume
);

export default router;