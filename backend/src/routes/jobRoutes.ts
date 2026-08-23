import { Router } from "express";
import { processJobDescription } from "../controllers/jobController.js";

const router = Router();

router.post("/", processJobDescription);

export default router;