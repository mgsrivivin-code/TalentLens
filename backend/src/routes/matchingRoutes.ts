import { Router } from "express";
import { matchResumeToJob } from "../controllers/matchingController.js";

const router = Router();

router.post("/", matchResumeToJob);

export default router;