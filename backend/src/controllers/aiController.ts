import { Request, Response } from "express";
import {
  extractResumeText,
  parseResumeText,
} from "../services/resumeService.js";
import { analyzeResumeWithAI } from "../services/aiService.js";

export const analyzeResume = async (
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

    const allowedTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/msword",
    ];

    const isPdf =
      req.file.mimetype === "application/pdf" ||
      req.file.originalname
        .toLowerCase()
        .endsWith(".pdf");

    const isWord =
      req.file.mimetype ===
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      req.file.mimetype === "application/msword";

    if (
      !allowedTypes.includes(req.file.mimetype) &&
      !isPdf &&
      !isWord
    ) {
      res.status(400).json({
        success: false,
        message:
          "Please upload a PDF or Word resume file.",
      });

      return;
    }

    const jobTitle =
      typeof req.body.jobTitle === "string"
        ? req.body.jobTitle.trim()
        : "";

    const jobDescription =
      typeof req.body.jobDescription === "string"
        ? req.body.jobDescription.trim()
        : "";

    if (!jobTitle && !jobDescription) {
      res.status(400).json({
        success: false,
        message:
          "Please provide a job title or job description.",
      });

      return;
    }

    const resumeText = await extractResumeText(
      req.file.buffer
    );

    if (!resumeText.trim()) {
      res.status(400).json({
        success: false,
        message:
          "Could not extract text from the uploaded resume.",
      });

      return;
    }

    const parsedResume =
      parseResumeText(resumeText);

    const aiAnalysis =
      await analyzeResumeWithAI({
        resumeText,
        jobTitle,
        jobDescription,
      });

    res.status(200).json({
      success: true,

      message:
        "Resume analyzed successfully.",

      fileName: req.file.originalname,

      fileType: req.file.mimetype,

      resume: parsedResume,

      job: {
        title: jobTitle,
        description: jobDescription,
      },

      analysis: aiAnalysis,
    });
  } catch (error) {
    console.error(
      "AI resume analysis error:",
      error
    );

    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to analyze resume.",
    });
  }
};