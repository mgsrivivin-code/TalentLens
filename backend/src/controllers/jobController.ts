import { Request, Response } from "express";
import { extractSkillsFromJobDescription } from "../services/jobService.js";

export const processJobDescription = (req: Request, res: Response) => {
  try {
    const { jobTitle, jobDescription } = req.body;

    if (!jobDescription || typeof jobDescription !== "string") {
      return res.status(400).json({
        success: false,
        message: "jobDescription is required and must be a string.",
      });
    }

    const requiredSkills =
      extractSkillsFromJobDescription(jobDescription);

    return res.status(200).json({
      success: true,
      message: "Job description processed successfully.",
      job: {
        jobTitle: jobTitle || "Untitled Job",
        requiredSkills,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to process job description.",
    });
  }
};