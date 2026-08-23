import { Router } from "express";
import multer from "multer";

import { matchResumeWithJob } from "../controllers/combinedController.js";

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
});

router.post("/", upload.single("resume"), matchResumeWithJob);

export default router;