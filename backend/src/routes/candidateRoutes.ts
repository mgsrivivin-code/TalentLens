import { Router } from "express";
import * as c from "../controllers/candidateController.js";

const router = Router();

router.get("/", c.listCandidates);
router.get("/:id", c.getCandidate);
router.put("/:id", c.updateCandidate);
router.get("/:id/resumes", c.candidateResumes);
router.get("/:id/assessments", c.candidateAssessments);
router.get("/:id/applications", c.candidateApplications);

export default router;
