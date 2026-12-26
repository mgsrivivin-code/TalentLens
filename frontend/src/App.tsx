import { useRef, useState } from "react";
import type { ChangeEvent, DragEvent, FormEvent } from "react";
import CandidateCard, { type SavedCandidate } from "./components/CandidateCard";
import { apiRequest } from "./services/api";

interface ResumeData {
  name: string;
  email: string;
  phone: string;
  degree: string;
  branch: string;
  skills: string[];
  education: string[];
  experience: string[];
  projects: string[];
}

interface JobData {
  title: string;
  description: string;
}

interface AnalysisData {
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  strengths: string[];
  weaknesses: string[];
  justification: string;
  suggestions: string[];
  resumeChanges: string[];
  recommendation?: string;
}

interface ApiResponse {
  success: boolean;
  message: string;
  fileName?: string;
  fileType?: string;
  candidateId?: string;
  candidateName?: string;
  resumeVersion?: number;
  jobId?: string;
  analysisError?: string | null;
  resume?: ResumeData;
  job?: JobData;
  analysis?: AnalysisData;
}

interface RankingCandidate {
  rank: number;
  candidateId: string;
  candidateName: string;
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  recommendation: string;
  jobTitle?: string;
}

interface RankingApiResponse {
  success: boolean;
  message: string;
  count?: number;
  candidates?: RankingCandidate[];
  error?: string;
}

const emptyResume: ResumeData = {
  name: "",
  email: "",
  phone: "",
  degree: "",
  branch: "",
  skills: [],
  education: [],
  experience: [],
  projects: [],
};

function App() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [jobTitle, setJobTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");

  const [resume, setResume] =
    useState<ResumeData>(emptyResume);

  const [analysis, setAnalysis] =
    useState<AnalysisData | null>(null);

  const [fileName, setFileName] = useState("");
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [ranking, setRanking] =
    useState<RankingCandidate[]>([]);

  const [rankingLoading, setRankingLoading] =
    useState(false);

  const [rankingError, setRankingError] =
    useState("");

  const [showRanking, setShowRanking] =
    useState(false);

  const [candidate, setCandidate] =
    useState<SavedCandidate | null>(null);
  const [analysisError, setAnalysisError] = useState("");
  const [jobs, setJobs] = useState<{ _id: string; title: string }[]>([]);
  const [rankingJobId, setRankingJobId] = useState("");

  const selectFile = (selectedFile: File | null) => {
    setError("");
    setSuccessMessage("");

    if (!selectedFile) {
      return;
    }

    if (!/\.(pdf|docx)$/i.test(selectedFile.name)) {
      setError("Please upload a PDF or DOCX resume.");
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      setError("Resume must be smaller than 10 MB.");
      return;
    }

    setFile(selectedFile);
    setFileName(selectedFile.name);
  };

  const handleFileChange = (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const selectedFile =
      event.target.files?.[0] ?? null;

    selectFile(selectedFile);
  };

  const handleDrop = (
    event: DragEvent<HTMLDivElement>
  ) => {
    event.preventDefault();
    setDragging(false);

    const droppedFile =
      event.dataTransfer.files?.[0] ?? null;

    selectFile(droppedFile);
  };

  const handleDragOver = (
    event: DragEvent<HTMLDivElement>
  ) => {
    event.preventDefault();
    setDragging(true);
  };

  const handleDragLeave = () => {
    setDragging(false);
  };

  const removeFile = () => {
    setFile(null);
    setFileName("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const normalizeAnalysis = (
    apiAnalysis: AnalysisData
  ): AnalysisData => {
    return {
      matchScore: Number(
        apiAnalysis.matchScore ?? 0
      ),

      matchedSkills:
        Array.isArray(apiAnalysis.matchedSkills)
          ? apiAnalysis.matchedSkills
          : [],

      missingSkills:
        Array.isArray(apiAnalysis.missingSkills)
          ? apiAnalysis.missingSkills
          : [],

      strengths:
        Array.isArray(apiAnalysis.strengths)
          ? apiAnalysis.strengths
          : [],

      weaknesses:
        Array.isArray(apiAnalysis.weaknesses)
          ? apiAnalysis.weaknesses
          : [],

      justification:
        apiAnalysis.justification ??
        apiAnalysis.recommendation ??
        "No AI recommendation available.",

      suggestions:
        Array.isArray(apiAnalysis.suggestions)
          ? apiAnalysis.suggestions
          : [],

      resumeChanges:
        Array.isArray(apiAnalysis.resumeChanges)
          ? apiAnalysis.resumeChanges
          : [],

      recommendation:
        apiAnalysis.recommendation ?? "",
    };
  };

  const analyzeResume = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setError("");
    setSuccessMessage("");

    if (!file) {
      setError(
        "Please upload your resume first."
      );
      return;
    }

    if (!jobTitle.trim()) {
      setError("Please enter a job title.");
      return;
    }

    if (!jobDescription.trim()) {
      setError(
        "Please enter the job description."
      );
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();

      formData.append("resume", file);
      formData.append(
        "jobTitle",
        jobTitle.trim()
      );
      formData.append(
        "jobDescription",
        jobDescription.trim()
      );

      const data = await apiRequest<ApiResponse>("/resume/analyze", {
        method: "POST",
        body: formData,
      });

      setCandidate({
        id: data.candidateId ?? "",
        name: data.candidateName ?? "",
        email: data.resume?.email ?? "",
        resumeVersion: data.resumeVersion ?? 1,
      });
      setAnalysisError(data.analysisError ?? "");

      setResume(
        data.resume
          ? {
              name: data.resume.name ?? "",
              email: data.resume.email ?? "",
              phone: data.resume.phone ?? "",
              degree: data.resume.degree ?? "",
              branch: data.resume.branch ?? "",
              skills: Array.isArray(
                data.resume.skills
              )
                ? data.resume.skills
                : [],
              education: Array.isArray(
                data.resume.education
              )
                ? data.resume.education
                : [],
              experience: Array.isArray(
                data.resume.experience
              )
                ? data.resume.experience
                : [],
              projects: Array.isArray(
                data.resume.projects
              )
                ? data.resume.projects
                : [],
            }
          : emptyResume
      );

      if (data.analysis) {
        setAnalysis(
          normalizeAnalysis(data.analysis)
        );
      } else {
        setAnalysis(null);
      }

      if (data.fileName) {
        setFileName(data.fileName);
      }

      if (!data.analysisError) {
        setSuccessMessage(data.message);
      }

      // Show the ranking for the job that was just analyzed.
      await loadCandidateRanking(data.jobId ?? "", false);

      setTimeout(() => {
        document
          .getElementById(data.analysisError ? "saved-candidate" : "results")
          ?.scrollIntoView({
            behavior: "smooth",
          });
      }, 100);
    } catch (err) {
      console.error(
        "Resume analysis error:",
        err
      );

      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to the backend."
      );
    } finally {
      setLoading(false);
    }
  };

  const loadCandidateRanking = async (
    jobId: string = rankingJobId,
    reveal = true
  ) => {
    setRankingError("");
    setRankingLoading(true);
    setRankingJobId(jobId);
    if (reveal) setShowRanking(true);

    try {
      const [data, jobData] = await Promise.all([
        apiRequest<RankingApiResponse>(
          jobId ? `/ranking?jobId=${jobId}` : "/ranking"
        ),
        apiRequest<{ jobs: { _id: string; title: string }[] }>("/jobs"),
      ]);

      setRanking(data.candidates ?? []);
      setJobs(jobData.jobs);

      if (reveal) {
        setTimeout(() => {
          document
            .getElementById("candidate-ranking")
            ?.scrollIntoView({ behavior: "smooth" });
        }, 100);
      }
    } catch (err) {
      setRankingError(
        err instanceof Error
          ? err.message
          : "Unable to load candidate ranking."
      );
    } finally {
      setRankingLoading(false);
    }
  };

  const clearAll = () => {
    setFile(null);
    setFileName("");
    setJobTitle("");
    setJobDescription("");
    setResume(emptyResume);
    setAnalysis(null);
    setError("");
    setSuccessMessage("");

    setCandidate(null);
    setAnalysisError("");
    setRanking([]);
    setRankingJobId("");
    setRankingError("");
    setShowRanking(false);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const score =
    analysis?.matchScore ?? 0;

  const scoreLabel =
    score >= 8
      ? "Excellent Match"
      : score >= 6
        ? "Good Match"
        : score >= 4
          ? "Moderate Match"
          : "Needs Improvement";

  return (
    <>
      <style>{`
        * {
          box-sizing: border-box;
        }

        html {
          scroll-behavior: smooth;
        }

        body {
          margin: 0;
          font-family:
            Inter,
            ui-sans-serif,
            system-ui,
            -apple-system,
            BlinkMacSystemFont,
            "Segoe UI",
            sans-serif;
          background: #f5f7fb;
          color: #172033;
        }

        button,
        input,
        textarea {
          font: inherit;
        }

        button {
          cursor: pointer;
        }

        .app {
          min-height: 100vh;
        }

        .navbar {
          height: 72px;
          background: rgba(255,255,255,0.92);
          backdrop-filter: blur(16px);
          border-bottom: 1px solid #e8ebf2;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 6%;
          position: sticky;
          top: 0;
          z-index: 20;
        }

        .brand {
          display: flex;
          align-items: center;
          gap: 12px;
          font-weight: 800;
          font-size: 21px;
          color: #111827;
        }

        .brandIcon {
          width: 40px;
          height: 40px;
          border-radius: 12px;
          display: grid;
          place-items: center;
          color: white;
          background: linear-gradient(135deg, #6366f1, #8b5cf6);
          box-shadow: 0 8px 20px rgba(99,102,241,0.28);
        }

        .navBadge {
          padding: 8px 14px;
          border-radius: 999px;
          background: #eef2ff;
          color: #4f46e5;
          font-size: 13px;
          font-weight: 700;
        }

        .hero {
          background:
            radial-gradient(circle at 15% 10%, rgba(99,102,241,.18), transparent 30%),
            radial-gradient(circle at 90% 20%, rgba(139,92,246,.15), transparent 28%),
            linear-gradient(135deg, #111827, #1e1b4b);
          color: white;
          padding: 76px 6% 100px;
        }

        .heroInner {
          max-width: 1150px;
          margin: auto;
        }

        .heroEyebrow {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 8px 13px;
          border: 1px solid rgba(255,255,255,.15);
          border-radius: 999px;
          background: rgba(255,255,255,.08);
          color: #c7d2fe;
          font-size: 13px;
          font-weight: 700;
          margin-bottom: 20px;
        }

        .hero h1 {
          font-size: clamp(36px, 6vw, 68px);
          line-height: 1.02;
          margin: 0 0 20px;
          max-width: 850px;
          letter-spacing: -2px;
        }

        .hero h1 span {
          background: linear-gradient(90deg, #a5b4fc, #c4b5fd, #f0abfc);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
        }

        .hero p {
          max-width: 720px;
          margin: 0;
          color: #cbd5e1;
          font-size: 18px;
          line-height: 1.7;
        }

        .container {
          width: 88%;
          max-width: 1150px;
          margin: -50px auto 80px;
          position: relative;
          z-index: 2;
        }

        .mainCard {
          background: white;
          border: 1px solid #e8ebf2;
          border-radius: 24px;
          box-shadow: 0 25px 70px rgba(15,23,42,.12);
          overflow: hidden;
        }

        .cardHeader {
          padding: 28px 32px;
          border-bottom: 1px solid #edf0f5;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
        }

        .cardHeader h2 {
          margin: 0 0 5px;
          font-size: 22px;
        }

        .cardHeader p {
          margin: 0;
          color: #64748b;
          font-size: 14px;
        }

        .step {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #64748b;
          font-size: 13px;
          font-weight: 700;
        }

        .stepDot {
          width: 28px;
          height: 28px;
          border-radius: 50%;
          display: grid;
          place-items: center;
          background: #eef2ff;
          color: #4f46e5;
        }

        .form {
          padding: 32px;
        }

        .grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 28px;
        }

        .sectionTitle {
          font-size: 15px;
          font-weight: 800;
          margin-bottom: 12px;
          color: #1e293b;
        }

        .uploadBox {
          min-height: 300px;
          border: 2px dashed #cbd5e1;
          border-radius: 18px;
          display: flex;
          align-items: center;
          justify-content: center;
          text-align: center;
          padding: 30px;
          transition: .2s ease;
          background: #fafbff;
        }

        .uploadBox.dragging {
          border-color: #6366f1;
          background: #eef2ff;
          transform: scale(1.01);
        }

        .uploadIcon {
          width: 68px;
          height: 68px;
          border-radius: 20px;
          display: grid;
          place-items: center;
          margin: 0 auto 16px;
          background: #eef2ff;
          color: #4f46e5;
          font-size: 30px;
        }

        .uploadBox h3 {
          margin: 0 0 8px;
          font-size: 18px;
        }

        .uploadBox p {
          color: #64748b;
          font-size: 14px;
          line-height: 1.6;
          margin: 0 auto 18px;
          max-width: 360px;
        }

        .browseButton {
          border: none;
          background: #4f46e5;
          color: white;
          padding: 11px 20px;
          border-radius: 10px;
          font-weight: 700;
          box-shadow: 0 8px 18px rgba(79,70,229,.22);
        }

        .browseButton:hover {
          background: #4338ca;
        }

        .fileCard {
          width: 100%;
          max-width: 420px;
          margin: auto;
          border: 1px solid #dbeafe;
          background: #f8fbff;
          border-radius: 16px;
          padding: 18px;
          display: flex;
          align-items: center;
          gap: 14px;
          text-align: left;
        }

        .pdfIcon {
          width: 48px;
          height: 48px;
          border-radius: 12px;
          display: grid;
          place-items: center;
          background: #fee2e2;
          color: #dc2626;
          font-size: 21px;
          flex-shrink: 0;
        }

        .fileInfo {
          flex: 1;
          min-width: 0;
        }

        .fileName {
          font-weight: 800;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .fileMeta {
          color: #64748b;
          font-size: 12px;
          margin-top: 4px;
        }

        .removeButton {
          border: none;
          background: #fff;
          color: #ef4444;
          width: 34px;
          height: 34px;
          border-radius: 9px;
          font-size: 18px;
        }

        .removeButton:hover {
          background: #fee2e2;
        }

        .field {
          margin-bottom: 20px;
        }

        .label {
          display: block;
          font-size: 14px;
          font-weight: 800;
          margin-bottom: 8px;
          color: #334155;
        }

        .input,
        .textarea {
          width: 100%;
          border: 1px solid #dbe1ea;
          border-radius: 12px;
          padding: 13px 15px;
          outline: none;
          color: #172033;
          background: #fff;
          transition: .2s;
        }

        .input:focus,
        .textarea:focus {
          border-color: #6366f1;
          box-shadow: 0 0 0 4px rgba(99,102,241,.10);
        }

        .textarea {
          min-height: 185px;
          resize: vertical;
          line-height: 1.6;
        }

        .formFooter {
          margin-top: 5px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          flex-wrap: wrap;
        }

        .hint {
          color: #64748b;
          font-size: 13px;
        }

        .analyzeButton {
          border: none;
          border-radius: 12px;
          padding: 14px 25px;
          color: white;
          background: linear-gradient(135deg, #4f46e5, #7c3aed);
          font-weight: 800;
          box-shadow: 0 10px 25px rgba(79,70,229,.25);
          min-width: 190px;
        }

        .analyzeButton:hover:not(:disabled) {
          transform: translateY(-1px);
        }

        .analyzeButton:disabled {
          opacity: .65;
          cursor: not-allowed;
        }

        .clearButton {
          border: 1px solid #dbe1ea;
          background: white;
          color: #475569;
          border-radius: 12px;
          padding: 13px 18px;
          font-weight: 700;
        }

        .alert {
          margin: 0 32px 25px;
          border-radius: 12px;
          padding: 14px 16px;
          font-size: 14px;
          line-height: 1.5;
        }

        .error {
          background: #fef2f2;
          color: #b91c1c;
          border: 1px solid #fecaca;
        }

        .success {
          background: #f0fdf4;
          color: #15803d;
          border: 1px solid #bbf7d0;
        }

        .results {
          margin-top: 60px;
        }

        .resultsHeading {
          margin-bottom: 24px;
        }

        .resultsHeading h2 {
          margin: 0 0 7px;
          font-size: 30px;
        }

        .resultsHeading p {
          margin: 0;
          color: #64748b;
        }

        .rankingButton {
          border: none;
          border-radius: 12px;
          padding: 14px 25px;
          color: white;
          background: linear-gradient(135deg, #4f46e5, #7c3aed);
          font-weight: 800;
          box-shadow: 0 10px 25px rgba(79,70,229,.25);
          margin-top: 20px;
          font-size: 16px;
        }

        .rankingButton:hover:not(:disabled) {
          transform: translateY(-1px);
        }

        .rankingButton:disabled {
          opacity: .65;
          cursor: not-allowed;
        }

        .resultGrid {
          display: grid;
          grid-template-columns: 340px 1fr;
          gap: 24px;
        }

        .resultCard {
          background: white;
          border: 1px solid #e8ebf2;
          border-radius: 20px;
          box-shadow: 0 12px 35px rgba(15,23,42,.07);
          overflow: hidden;
        }

        .scoreCard {
          padding: 30px;
          text-align: center;
        }

        .scoreCircle {
          width: 175px;
          height: 175px;
          margin: 10px auto 24px;
          border-radius: 50%;
          display: grid;
          place-items: center;
          background:
            radial-gradient(circle at center, white 61%, transparent 62%),
            conic-gradient(
              #6366f1 ${Math.max(
                0,
                Math.min(score * 10, 100)
              )}%,
              #e8eaf0 0
            );
        }

        .scoreNumber {
          font-size: 48px;
          font-weight: 900;
          color: #1e1b4b;
          line-height: 1;
        }

        .scoreOutOf {
          font-size: 13px;
          color: #64748b;
          margin-top: 4px;
        }

        .scoreLabel {
          display: inline-block;
          padding: 8px 13px;
          border-radius: 999px;
          background: #eef2ff;
          color: #4f46e5;
          font-weight: 800;
          font-size: 13px;
        }

        .candidateName {
          font-size: 20px;
          font-weight: 900;
          margin: 18px 0 6px;
        }

        .candidateContact {
          color: #64748b;
          font-size: 13px;
          line-height: 1.8;
        }

        .resultContent {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .panel {
          background: white;
          border: 1px solid #e8ebf2;
          border-radius: 20px;
          padding: 26px;
          box-shadow: 0 12px 35px rgba(15,23,42,.06);
        }

        .panelTitle {
          display: flex;
          align-items: center;
          gap: 10px;
          margin: 0 0 18px;
          font-size: 18px;
        }

        .titleIcon {
          width: 34px;
          height: 34px;
          border-radius: 10px;
          display: grid;
          place-items: center;
          background: #eef2ff;
          color: #4f46e5;
        }

        .skills {
          display: flex;
          flex-wrap: wrap;
          gap: 9px;
        }

        .skill {
          padding: 8px 12px;
          border-radius: 999px;
          background: #f1f5f9;
          color: #334155;
          font-size: 13px;
          font-weight: 700;
        }

        .matched {
          background: #dcfce7;
          color: #166534;
        }

        .missing {
          background: #fee2e2;
          color: #b91c1c;
        }

        .twoColumn {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
        }

        .list {
          display: flex;
          flex-direction: column;
          gap: 11px;
          padding: 0;
          margin: 0;
          list-style: none;
        }

        .list li {
          position: relative;
          padding-left: 23px;
          color: #475569;
          line-height: 1.6;
          font-size: 14px;
        }

        .list li::before {
          content: "✓";
          position: absolute;
          left: 0;
          top: 0;
          color: #16a34a;
          font-weight: 900;
        }

        .weaknessList li::before {
          content: "!";
          color: #f59e0b;
        }

        .aiPanel {
          background:
            linear-gradient(135deg, #f5f3ff, #faf5ff);
          border: 1px solid #ddd6fe;
        }

        .aiHeader {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          margin-bottom: 15px;
        }

        .aiBadge {
          padding: 6px 10px;
          border-radius: 999px;
          background: #ede9fe;
          color: #6d28d9;
          font-size: 11px;
          font-weight: 900;
          text-transform: uppercase;
          letter-spacing: .05em;
        }

        .justification {
          color: #475569;
          line-height: 1.7;
          margin: 0;
        }

        .changeItem {
          display: flex;
          gap: 12px;
          padding: 14px;
          border-radius: 12px;
          background: #fafafa;
          border: 1px solid #eef0f4;
          margin-bottom: 10px;
        }

        .changeNumber {
          width: 27px;
          height: 27px;
          flex-shrink: 0;
          display: grid;
          place-items: center;
          border-radius: 8px;
          background: #4f46e5;
          color: white;
          font-size: 12px;
          font-weight: 900;
        }

        .changeText {
          color: #475569;
          font-size: 14px;
          line-height: 1.6;
        }

        .resumeSection {
          margin-top: 20px;
        }

        .resumeSection h4 {
          margin: 0 0 10px;
          font-size: 14px;
        }

        .resumeItem {
          padding: 12px 14px;
          background: #f8fafc;
          border-radius: 10px;
          color: #475569;
          font-size: 13px;
          line-height: 1.6;
          margin-bottom: 8px;
          border: 1px solid #eef2f7;
        }

        .infoGrid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 12px;
        }

        .infoBox {
          background: #f8fafc;
          padding: 14px;
          border-radius: 12px;
        }

        .infoLabel {
          color: #94a3b8;
          font-size: 11px;
          font-weight: 800;
          text-transform: uppercase;
          margin-bottom: 4px;
        }

        .infoValue {
          color: #334155;
          font-weight: 700;
          font-size: 14px;
          word-break: break-word;
        }

        .rankingSection {
          margin-top: 60px;
        }

        .rankingHeader {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          margin-bottom: 24px;
          flex-wrap: wrap;
        }

        .rankingHeader h2 {
          margin: 0 0 7px;
          font-size: 30px;
        }

        .rankingHeader p {
          margin: 0;
          color: #64748b;
        }

        .rankingCard {
          background: white;
          border: 1px solid #e8ebf2;
          border-radius: 20px;
          box-shadow: 0 12px 35px rgba(15,23,42,.07);
          overflow: hidden;
        }

        .rankingTable {
          width: 100%;
          border-collapse: collapse;
        }

        .rankingTable th {
          background: #f8fafc;
          color: #475569;
          font-size: 12px;
          font-weight: 900;
          text-transform: uppercase;
          letter-spacing: .04em;
          padding: 17px 20px;
          text-align: left;
          border-bottom: 1px solid #e8ebf2;
        }

        .rankingTable td {
          padding: 18px 20px;
          border-bottom: 1px solid #edf0f5;
          vertical-align: top;
          color: #334155;
          font-size: 14px;
        }

        .rankingTable tr:last-child td {
          border-bottom: none;
        }

        .rankingTable tbody tr:hover {
          background: #fafbff;
        }

        .rankNumber {
          width: 38px;
          height: 38px;
          border-radius: 12px;
          display: grid;
          place-items: center;
          background: #eef2ff;
          color: #4f46e5;
          font-weight: 900;
        }

        .rankOne {
          background: #fef3c7;
          color: #92400e;
        }

        .rankTwo {
          background: #e2e8f0;
          color: #334155;
        }

        .rankThree {
          background: #fed7aa;
          color: #9a3412;
        }

        .rankCandidateName {
          font-weight: 900;
          color: #172033;
          font-size: 15px;
          margin-bottom: 5px;
        }

        .rankingScore {
          font-weight: 900;
          font-size: 18px;
          color: #4f46e5;
        }

        .recommendation {
          display: inline-block;
          padding: 7px 11px;
          border-radius: 999px;
          background: #eef2ff;
          color: #4f46e5;
          font-size: 12px;
          font-weight: 900;
        }

        .rankingSkills {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          max-width: 260px;
        }

        .rankingSkill {
          padding: 5px 8px;
          border-radius: 999px;
          background: #dcfce7;
          color: #166534;
          font-size: 11px;
          font-weight: 800;
        }

        .rankingMissingSkill {
          padding: 5px 8px;
          border-radius: 999px;
          background: #fee2e2;
          color: #b91c1c;
          font-size: 11px;
          font-weight: 800;
        }

        .noRanking {
          padding: 50px 30px;
          text-align: center;
          color: #64748b;
        }

        .rankingError {
          padding: 18px 20px;
          background: #fef2f2;
          color: #b91c1c;
          border: 1px solid #fecaca;
          border-radius: 12px;
          margin-bottom: 20px;
        }

        .footer {
          text-align: center;
          color: #94a3b8;
          font-size: 13px;
          padding: 0 20px 50px;
        }

        @media (max-width: 900px) {
          .grid,
          .resultGrid,
          .twoColumn {
            grid-template-columns: 1fr;
          }

          .resultGrid {
            gap: 18px;
          }

          .navbar {
            padding: 0 4%;
          }

          .container {
            width: 94%;
          }

          .hero {
            padding-left: 4%;
            padding-right: 4%;
          }

          .rankingCard {
            overflow-x: auto;
          }

          .rankingTable {
            min-width: 850px;
          }
        }

        @media (max-width: 600px) {
          .hero {
            padding-top: 55px;
            padding-bottom: 80px;
          }

          .hero h1 {
            font-size: 40px;
          }

          .hero p {
            font-size: 15px;
          }

          .form,
          .cardHeader,
          .panel,
          .scoreCard {
            padding: 20px;
          }

          .alert {
            margin-left: 20px;
            margin-right: 20px;
          }

          .formFooter {
            align-items: stretch;
          }

          .analyzeButton,
          .clearButton {
            width: 100%;
          }

          .infoGrid {
            grid-template-columns: 1fr;
          }

          .navBadge {
            display: none;
          }
        }
        .savedCandidate {
          background: #fff;
          border: 1px solid #e8ebf2;
          border-radius: 14px;
          padding: 18px 20px;
          margin: 24px 0;
        }

        .savedRow {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          align-items: center;
          justify-content: space-between;
        }

        .savedRow label {
          display: flex;
          flex-direction: column;
          gap: 4px;
          font-size: 13px;
          flex: 1 1 200px;
        }

        .savedRow input,
        .rankingSection select {
          padding: 9px 10px;
          border: 1px solid #d7dce6;
          border-radius: 8px;
          background: #fff;
        }

        .savedMeta {
          color: #64748b;
          font-size: 12px;
          overflow-wrap: anywhere;
        }

        .rankingCard {
          overflow-x: auto;
        }
      `}</style>

      <div className="app">

        <nav className="navbar">
          <div className="brand">
            <div className="brandIcon">
              ✦
            </div>

            TalentLens
          </div>

          <div className="navBadge">
            AI Resume Screener
          </div>
        </nav>

        <section className="hero">
          <div className="heroInner">

            <div className="heroEyebrow">
              ✨ AI-Powered Resume Intelligence
            </div>

            <h1>
              Turn your resume into{" "}
              <span>
                a job-winning profile.
              </span>
            </h1>

            <p>
              Upload your resume, add the target
              job, and let TalentLens identify
              your strengths, missing skills,
              match score, and personalized
              resume improvements.
            </p>

          </div>
        </section>

        <main className="container">

          <section className="mainCard">

            <div className="cardHeader">

              <div>
                <h2>
                  Analyze your resume
                </h2>

                <p>
                  Give TalentLens your resume
                  and target role.
                </p>
              </div>

              <div className="step">

                <span className="stepDot">
                  1
                </span>

                Upload

                <span>
                  →
                </span>

                <span className="stepDot">
                  2
                </span>

                Analyze

              </div>

            </div>

            <form
              className="form"
              onSubmit={analyzeResume}
            >

              <div className="grid">

                <div>

                  <div className="sectionTitle">
                    Resume
                  </div>

                  <div
                    className={`uploadBox ${
                      dragging ? "dragging" : ""
                    }`}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                  >

                    {!file ? (

                      <div>

                        <div className="uploadIcon">
                          ↑
                        </div>

                        <h3>
                          Drop your resume here
                        </h3>

                        <p>
                          Upload a PDF or DOCX resume up
                          to 10 MB. TalentLens
                          will extract your
                          education, skills,
                          experience and projects.
                        </p>

                        <button
                          type="button"
                          className="browseButton"
                          onClick={() =>
                            fileInputRef.current?.click()
                          }
                        >
                          Choose file
                        </button>

                        <input
                          ref={fileInputRef}
                          type="file"
                          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                          onChange={handleFileChange}
                          style={{
                            display: "none",
                          }}
                        />

                      </div>

                    ) : (

                      <div className="fileCard">

                        <div className="pdfIcon">
                          {fileName.toLowerCase().endsWith(".docx") ? "DOC" : "PDF"}
                        </div>

                        <div className="fileInfo">

                          <div className="fileName">
                            {fileName}
                          </div>

                          <div className="fileMeta">
                            {(
                              file.size /
                              1024 /
                              1024
                            ).toFixed(2)}{" "}
                            MB • resume
                          </div>

                        </div>

                        <button
                          type="button"
                          className="removeButton"
                          onClick={removeFile}
                          title="Remove resume"
                        >
                          ×
                        </button>

                      </div>

                    )}

                  </div>

                </div>

                <div>

                  <div className="sectionTitle">
                    Target Job
                  </div>

                  <div className="field">

                    <label className="label">
                      Job Title
                    </label>

                    <input
                      className="input"
                      type="text"
                      value={jobTitle}
                      onChange={(event) =>
                        setJobTitle(
                          event.target.value
                        )
                      }
                      placeholder="e.g. Full Stack Developer"
                    />

                  </div>

                  <div className="field">

                    <label className="label">
                      Job Description
                    </label>

                    <textarea
                      className="textarea"
                      value={jobDescription}
                      onChange={(event) =>
                        setJobDescription(
                          event.target.value
                        )
                      }
                      placeholder="Paste the job description here. Example: React developer with Node.js, MongoDB and Docker experience..."
                    />

                  </div>

                </div>

              </div>

              <div className="formFooter">

                <div className="hint">
                  🔒 Your resume is processed
                  by your local TalentLens backend.
                </div>

                <div
                  style={{
                    display: "flex",
                    gap: "10px",
                    flexWrap: "wrap",
                  }}
                >

                  {(file ||
                    jobTitle ||
                    jobDescription) && (

                    <button
                      type="button"
                      className="clearButton"
                      onClick={clearAll}
                    >
                      Clear
                    </button>

                  )}

                  <button
                    className="analyzeButton"
                    type="submit"
                    disabled={loading}
                  >
                    {loading
                      ? "Analyzing..."
                      : "Analyze Resume →"}
                  </button>

                </div>

              </div>

            </form>

            {error && (
              <div className="alert error">
                ⚠️ {error}
              </div>
            )}

            {successMessage && (
              <div className="alert success">
                ✓ {successMessage}
              </div>
            )}

          </section>

          {candidate && (
            <CandidateCard
              key={candidate.id}
              candidate={candidate}
              analysisError={analysisError}
              onSaved={(saved) => {
                setCandidate(saved);
                setResume((r) => ({ ...r, name: saved.name, email: saved.email }));
                void loadCandidateRanking(rankingJobId, false);
              }}
              onViewRanking={() => loadCandidateRanking()}
            />
          )}

          {analysis && (

            <section
              className="results"
              id="results"
            >

              <div className="resultsHeading">

                <h2>
                  AI Screening Results
                </h2>

                <p>
                  Here is how your resume
                  compares with the target
                  position.
                </p>

                <button
                  type="button"
                  className="rankingButton"
                  onClick={() => loadCandidateRanking()}
                  disabled={rankingLoading}
                >
                  {rankingLoading
                    ? "Loading Ranking..."
                    : "View Candidate Ranking →"}
                </button>

              </div>

              <div className="resultGrid">

                <div className="resultCard">

                  <div className="scoreCard">

                    <div className="scoreCircle">

                      <div>

                        <div className="scoreNumber">
                          {score}
                        </div>

                        <div className="scoreOutOf">
                          out of 10
                        </div>

                      </div>

                    </div>

                    <div className="scoreLabel">
                      {scoreLabel}
                    </div>

                    <div className="candidateName">
                      {resume.name ||
                        "Name not detected"}
                    </div>

                    <div className="candidateContact">

                      {resume.email && (
                        <div>
                          ✉ {resume.email}
                        </div>
                      )}

                      {resume.phone && (
                        <div>
                          ☎ {resume.phone}
                        </div>
                      )}

                      {resume.degree && (
                        <div>
                          🎓 {resume.degree}
                        </div>
                      )}

                      {resume.branch && (
                        <div>
                          💻 {resume.branch}
                        </div>
                      )}

                    </div>

                  </div>

                </div>

                <div className="resultContent">

                  <div className="panel">

                    <h3 className="panelTitle">

                      <span className="titleIcon">
                        ✓
                      </span>

                      Skill Match

                    </h3>

                    <div className="twoColumn">

                      <div>

                        <div
                          style={{
                            fontWeight: 800,
                            marginBottom: 10,
                            fontSize: 14,
                          }}
                        >
                          Matched Skills
                        </div>

                        <div className="skills">

                          {analysis.matchedSkills.length >
                          0 ? (

                            analysis.matchedSkills.map(
                              (skill, index) => (

                                <span
                                  className="skill matched"
                                  key={`${skill}-${index}`}
                                >
                                  ✓ {skill}
                                </span>

                              )
                            )

                          ) : (

                            <span className="skill">
                              No matching skills found
                            </span>

                          )}

                        </div>

                      </div>

                      <div>

                        <div
                          style={{
                            fontWeight: 800,
                            marginBottom: 10,
                            fontSize: 14,
                          }}
                        >
                          Missing Skills
                        </div>

                        <div className="skills">

                          {analysis.missingSkills.length >
                          0 ? (

                            analysis.missingSkills.map(
                              (skill, index) => (

                                <span
                                  className="skill missing"
                                  key={`${skill}-${index}`}
                                >
                                  + {skill}
                                </span>

                              )
                            )

                          ) : (

                            <span className="skill matched">
                              ✓ No major missing skills
                            </span>

                          )}

                        </div>

                      </div>

                    </div>

                  </div>

                  <div className="twoColumn">

                    <div className="panel">

                      <h3 className="panelTitle">

                        <span className="titleIcon">
                          ✓
                        </span>

                        Strengths

                      </h3>

                      <ul className="list">

                        {analysis.strengths.length >
                        0 ? (

                          analysis.strengths.map(
                            (item, index) => (
                              <li key={index}>
                                {item}
                              </li>
                            )
                          )

                        ) : (

                          <li>
                            {analysis.recommendation ||
                              "No specific strengths were returned by the AI."}
                          </li>

                        )}

                      </ul>

                    </div>

                    <div className="panel">

                      <h3 className="panelTitle">

                        <span className="titleIcon">
                          !
                        </span>

                        Areas to Improve

                      </h3>

                      <ul className="list weaknessList">

                        {analysis.weaknesses.length >
                        0 ? (

                          analysis.weaknesses.map(
                            (item, index) => (
                              <li key={index}>
                                {item}
                              </li>
                            )
                          )

                        ) : analysis.missingSkills.length >
                          0 ? (

                          analysis.missingSkills.map(
                            (item, index) => (
                              <li key={index}>
                                Improve knowledge of {item}.
                              </li>
                            )
                          )

                        ) : (

                          <li>
                            No major weaknesses
                            were identified.
                          </li>

                        )}

                      </ul>

                    </div>

                  </div>

                  <div className="panel aiPanel">

                    <div className="aiHeader">

                      <h3
                        className="panelTitle"
                        style={{ margin: 0 }}
                      >

                        <span className="titleIcon">
                          ✦
                        </span>

                        AI Recommendation

                      </h3>

                      <span className="aiBadge">
                        AI Analysis
                      </span>

                    </div>

                    <p className="justification">
                      {analysis.justification ||
                        analysis.recommendation ||
                        "No AI recommendation available."}
                    </p>

                  </div>

                  <div className="panel">

                    <h3 className="panelTitle">

                      <span className="titleIcon">
                        ✦
                      </span>

                      AI Resume Suggestions

                    </h3>

                    {analysis.suggestions.length >
                    0 ? (

                      analysis.suggestions.map(
                        (suggestion, index) => (

                          <div
                            className="changeItem"
                            key={index}
                          >

                            <div className="changeNumber">
                              {index + 1}
                            </div>

                            <div className="changeText">
                              {suggestion}
                            </div>

                          </div>

                        )
                      )

                    ) : (

                      <p className="justification">
                        {analysis.recommendation ||
                          "No additional AI resume suggestions were returned."}
                      </p>

                    )}

                  </div>

                  <div className="panel">

                    <h3 className="panelTitle">

                      <span className="titleIcon">
                        ✎
                      </span>

                      Recommended Resume Changes

                    </h3>

                    {analysis.resumeChanges.length >
                    0 ? (

                      analysis.resumeChanges.map(
                        (change, index) => (

                          <div
                            className="changeItem"
                            key={index}
                          >

                            <div className="changeNumber">
                              {index + 1}
                            </div>

                            <div className="changeText">
                              {change}
                            </div>

                          </div>

                        )
                      )

                    ) : (

                      <p className="justification">
                        No additional resume changes
                        were returned by the AI.
                      </p>

                    )}

                  </div>

                </div>

              </div>

              <div
                className="panel"
                style={{ marginTop: 24 }}
              >

                <h3 className="panelTitle">

                  <span className="titleIcon">
                    👤
                  </span>

                  Parsed Resume

                </h3>

                <div className="infoGrid">

                  <div className="infoBox">

                    <div className="infoLabel">
                      Name
                    </div>

                    <div className="infoValue">
                      {resume.name ||
                        "Not detected"}
                    </div>

                  </div>

                  <div className="infoBox">

                    <div className="infoLabel">
                      Email
                    </div>

                    <div className="infoValue">
                      {resume.email ||
                        "Not detected"}
                    </div>

                  </div>

                  <div className="infoBox">

                    <div className="infoLabel">
                      Phone
                    </div>

                    <div className="infoValue">
                      {resume.phone ||
                        "Not detected"}
                    </div>

                  </div>

                  <div className="infoBox">

                    <div className="infoLabel">
                      Degree
                    </div>

                    <div className="infoValue">
                      {resume.degree ||
                        "Not detected"}
                    </div>

                  </div>

                  <div className="infoBox">

                    <div className="infoLabel">
                      Branch
                    </div>

                    <div className="infoValue">
                      {resume.branch ||
                        "Not detected"}
                    </div>

                  </div>

                </div>

                <div className="resumeSection">

                  <h4>
                    Technical Skills
                  </h4>

                  <div className="skills">

                    {resume.skills.length > 0 ? (

                      resume.skills.map(
                        (skill, index) => (

                          <span
                            className="skill"
                            key={`${skill}-${index}`}
                          >
                            {skill}
                          </span>

                        )
                      )

                    ) : (

                      <span className="skill">
                        No skills detected
                      </span>

                    )}

                  </div>

                </div>

                <div className="resumeSection">

                  <h4>
                    Education
                  </h4>

                  {resume.education.length > 0 ? (

                    resume.education.map(
                      (item, index) => (

                        <div
                          className="resumeItem"
                          key={index}
                        >
                          {item}
                        </div>

                      )
                    )

                  ) : (

                    <div className="resumeItem">
                      No education information
                      detected.
                    </div>

                  )}

                </div>

                <div className="resumeSection">

                  <h4>
                    Experience
                  </h4>

                  {resume.experience.length > 0 ? (

                    resume.experience.map(
                      (item, index) => (

                        <div
                          className="resumeItem"
                          key={index}
                        >
                          {item}
                        </div>

                      )
                    )

                  ) : (

                    <div className="resumeItem">
                      No experience information
                      detected.
                    </div>

                  )}

                </div>

                <div className="resumeSection">

                  <h4>
                    Projects
                  </h4>

                  {resume.projects.length > 0 ? (

                    resume.projects.map(
                      (item, index) => (

                        <div
                          className="resumeItem"
                          key={index}
                        >
                          {item}
                        </div>

                      )
                    )

                  ) : (

                    <div className="resumeItem">
                      No project information
                      detected.
                    </div>

                  )}

                </div>

              </div>

            </section>

          )}

          {showRanking && (

            <section
              className="rankingSection"
              id="candidate-ranking"
            >

              <div className="rankingHeader">

                <div>

                  <h2>
                    Candidate Ranking
                  </h2>

                  <p>
                    Candidates ranked from highest
                    to lowest AI match score.
                  </p>

                  <select
                    aria-label="Filter ranking by job"
                    value={rankingJobId}
                    onChange={(event) => loadCandidateRanking(event.target.value)}
                  >
                    <option value="">All jobs</option>
                    {jobs.map((job) => (
                      <option key={job._id} value={job._id}>{job.title}</option>
                    ))}
                  </select>

                </div>

                <button
                  type="button"
                  className="clearButton"
                  onClick={() => loadCandidateRanking()}
                  disabled={rankingLoading}
                >
                  {rankingLoading
                    ? "Refreshing..."
                    : "Refresh Ranking"}
                </button>

              </div>

              {rankingError && (

                <div className="rankingError">
                  ⚠️ {rankingError}
                </div>

              )}

              <div className="rankingCard">

                {rankingLoading ? (

                  <div className="noRanking">
                    Loading candidate ranking...
                  </div>

                ) : ranking.length === 0 ? (

                  <div className="noRanking">

                    <h3>
                      No candidates found
                    </h3>

                    <p>
                      Analyze resumes first so
                      candidate matches are stored
                      in the database and can be
                      ranked.
                    </p>

                  </div>

                ) : (

                  <table className="rankingTable">

                    <thead>

                      <tr>

                        <th>
                          Rank
                        </th>

                        <th>
                          Candidate
                        </th>

                        <th>
                          Score
                        </th>

                        <th>
                          Matched Skills
                        </th>

                        <th>
                          Missing Skills
                        </th>

                        <th>
                          Recommendation
                        </th>

                      </tr>

                    </thead>

                    <tbody>

                      {ranking.map(
                        (candidate, index) => {

                          const rank =
                            candidate.rank ||
                            index + 1;

                          const rankClass =
                            rank === 1
                              ? "rankNumber rankOne"
                              : rank === 2
                                ? "rankNumber rankTwo"
                                : rank === 3
                                  ? "rankNumber rankThree"
                                  : "rankNumber";

                          return (

                            <tr
                              key={`${candidate.candidateId}-${rank}`}
                            >

                              <td>

                                <div
                                  className={
                                    rankClass
                                  }
                                >

                                  {rank === 1
                                    ? "🥇"
                                    : rank === 2
                                      ? "🥈"
                                      : rank === 3
                                        ? "🥉"
                                        : rank}

                                </div>

                              </td>

                              <td>

                                <div className="rankCandidateName">
                                  {candidate.candidateName ||
                                    "Name not detected"}
                                </div>

                                <div
                                  style={{
                                    color: "#94a3b8",
                                    fontSize: "12px",
                                  }}
                                >
                                  {candidate.jobTitle}
                                  <br />
                                  Candidate ID:{" "}
                                  {candidate.candidateId ||
                                    "N/A"}
                                </div>

                              </td>

                              <td>

                                <div className="rankingScore">
                                  {Number(
                                    candidate.matchScore
                                  ).toFixed(1)}
                                  /10
                                </div>

                              </td>

                              <td>

                                <div className="rankingSkills">

                                  {candidate.matchedSkills
                                    ?.length > 0 ? (

                                    candidate.matchedSkills.map(
                                      (
                                        skill,
                                        skillIndex
                                      ) => (

                                        <span
                                          className="rankingSkill"
                                          key={`${skill}-${skillIndex}`}
                                        >
                                          ✓ {skill}
                                        </span>

                                      )
                                    )

                                  ) : (

                                    <span
                                      style={{
                                        color:
                                          "#94a3b8",
                                        fontSize:
                                          "12px",
                                      }}
                                    >
                                      None
                                    </span>

                                  )}

                                </div>

                              </td>

                              <td>

                                <div className="rankingSkills">

                                  {candidate.missingSkills
                                    ?.length > 0 ? (

                                    candidate.missingSkills.map(
                                      (
                                        skill,
                                        skillIndex
                                      ) => (

                                        <span
                                          className="rankingMissingSkill"
                                          key={`${skill}-${skillIndex}`}
                                        >
                                          + {skill}
                                        </span>

                                      )
                                    )

                                  ) : (

                                    <span
                                      style={{
                                        color:
                                          "#16a34a",
                                        fontSize:
                                          "12px",
                                        fontWeight:
                                          700,
                                      }}
                                    >
                                      ✓ None
                                    </span>

                                  )}

                                </div>

                              </td>

                              <td>

                                <span className="recommendation">
                                  {candidate.recommendation ||
                                    "Review Candidate"}
                                </span>

                              </td>

                            </tr>

                          );
                        }
                      )}

                    </tbody>

                  </table>

                )}

              </div>

            </section>

          )}

        </main>

        <footer className="footer">
          TalentLens • Smart Resume Screener •
          AI-powered resume analysis
        </footer>

      </div>
    </>
  );
}

export default App;