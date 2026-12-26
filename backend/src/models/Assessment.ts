import mongoose, { Schema } from "mongoose";

const strings = { type: [String], default: [] };

const assessmentSchema = new Schema(
  {
    candidateId: { type: Schema.Types.ObjectId, ref: "Candidate", required: true },
    jobId: { type: Schema.Types.ObjectId, ref: "Job", required: true },
    resumeId: { type: Schema.Types.ObjectId, ref: "Resume", required: true },
    matchScore: { type: Number, required: true, min: 0, max: 10 },
    scoreScale: { type: Number, default: 10 },
    matchedSkills: strings,
    missingSkills: strings,
    strengths: strings,
    weaknesses: strings,
    justification: { type: String, default: "" },
    suggestions: strings,
    resumeChanges: strings,
    recommendation: { type: String, default: "" },
    ai: { provider: String, model: String, status: String, assessedAt: Date },
  },
  { timestamps: true, suppressReservedKeysWarning: true },
);

assessmentSchema.index({ candidateId: 1, createdAt: -1 });
assessmentSchema.index({ jobId: 1, matchScore: -1 });

export const Assessment = mongoose.model("Assessment", assessmentSchema);
