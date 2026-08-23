# TalentLens

AI-powered Smart Resume Screener and Candidate Matching Platform.

## Overview

TalentLens is a full-stack resume screening application that helps recruiters analyze resumes against job descriptions.

The system:

- Accepts PDF and DOCX resumes
- Extracts candidate information
- Extracts skills, education, experience, and projects
- Analyzes resumes against job descriptions
- Uses Google Gemini for semantic resume-job matching
- Generates a match score from 1–10
- Identifies matched and missing skills
- Provides a concise hiring recommendation
- Stores candidate and ranking information in MongoDB
- Provides candidate ranking and ranking history
- Provides a frontend dashboard for interacting with the system

## Assignment Objective

Intelligently parse resumes, extract skills, and match them with job descriptions using an LLM.

## Architecture

```text
                    TalentLens
                        |
          +-------------+-------------+
          |                           |
      Frontend                     Backend
      React + Vite             Node.js + Express
          |                           |
          |                    Resume Processing
          |                           |
          |                 PDF / DOCX Extraction
          |                           |
          |                    Resume Parser
          |                           |
          |                    Gemini LLM API
          |                           |
          |                    Match Analysis
          |                           |
          |                    Candidate Ranking
          |                           |
          +---------- API ------------+
                                      |
                                   MongoDB
