import { Request, Response } from "express";
import { calculateMatch } from "../services/matchingService.js";

export const matchResumeToJob = (req: Request, res: Response) => {
  try {
    const { resumeSkills, requiredSkills } = req.body;

    if (!Array.isArray(resumeSkills) || !Array.isArray(requiredSkills)) {
      return res.status(400).json({
        success: false,
        message: "resumeSkills and requiredSkills must be arrays.",
      });
    }

    const result = calculateMatch(resumeSkills, requiredSkills);

    return res.status(200).json({
      success: true,
      message: "Resume matched successfully.",
      result,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Matching failed.",
    });
  }
};