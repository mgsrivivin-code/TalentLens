import { Request, Response } from "express";
import {
  extractResumeText,
  parseResumeText,
} from "../services/resumeService.js";
import { extractSkillsFromJobDescription } from "../services/jobService.js";
import { calculateMatch } from "../services/matchingService.js";

export const matchResumeWithJob = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.file) {
      res.status(400).json({
        success: false,
        message: "Please upload a resume PDF file.",
      });
      return;
    }

    const { jobTitle, jobDescription } = req.body;

    if (!jobDescription || typeof jobDescription !== "string") {
      res.status(400).json({
        success: false,
        message: "jobDescription is required and must be a string.",
      });
      return;
    }

    // 1. Extract text from resume PDF
    const resumeText = await extractResumeText(req.file.buffer);

    // 2. Parse resume
    const parsedResume = parseResumeText(resumeText);

    // 3. Extract required skills from job description
    const requiredSkills =
      extractSkillsFromJobDescription(jobDescription);

    // 4. Match resume skills with required job skills
    const matchResult = calculateMatch(
      parsedResume.skills,
      requiredSkills
    );

    res.status(200).json({
      success: true,
      message: "Resume matched with job successfully.",
      resume: {
        fileName: req.file.originalname,
        fileType: req.file.mimetype,
        skills: parsedResume.skills,
      },
      job: {
        jobTitle: jobTitle || "Untitled Job",
        requiredSkills,
      },
      match: matchResult,
    });
  } catch (error) {
    console.error("Combined matching error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to match resume with job.",
    });
  }
};