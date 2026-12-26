import mongoose, { Schema } from "mongoose";

const resumeSchema = new Schema(
  {
    candidateId: { type: Schema.Types.ObjectId, ref: "Candidate", required: true },
    originalFileName: { type: String, required: true, trim: true },
    fileType: { type: String, enum: ["pdf", "docx"], required: true },
    fileHash: { type: String, required: true },
    storagePath: { type: String, default: "" },
    extractedText: { type: String, default: "" },
    parsedResume: { type: Schema.Types.Mixed, default: {} },
    uploadDate: { type: Date, default: Date.now },
    version: { type: Number, required: true, min: 1 },
    parsingStatus: { type: String, enum: ["parsed", "partial"], default: "parsed" },
  },
  { timestamps: true },
);

resumeSchema.index({ candidateId: 1, version: 1 }, { name: "candidate_version", unique: true });
resumeSchema.index({ fileHash: 1 });

export const Resume = mongoose.model("Resume", resumeSchema);
