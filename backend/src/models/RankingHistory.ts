import mongoose, { Schema } from "mongoose";

/**
 * Ranking snapshots. Rows written by the earlier version have a UUID string candidateId and
 * no jobId. They are left untouched and are only ever read with lean().
 */
const rankingHistorySchema = new Schema(
  {
    candidateId: { type: Schema.Types.ObjectId, ref: "Candidate", required: true },
    jobId: { type: Schema.Types.ObjectId, ref: "Job" },
    resumeId: { type: Schema.Types.ObjectId, ref: "Resume" },
    assessmentId: { type: Schema.Types.ObjectId, ref: "Assessment" },
    candidateName: { type: String, default: "" },
    matchScore: { type: Number, required: true, default: 0 },
    scoreScale: { type: Number, default: 10 },
    rank: Number,
    previousRank: { type: Number, default: null },
    matchedSkills: { type: [String], default: [] },
    missingSkills: { type: [String], default: [] },
    recommendation: { type: String, default: "" },
  },
  { timestamps: true },
);

rankingHistorySchema.index({ jobId: 1, createdAt: -1 });

export default mongoose.model("RankingHistory", rankingHistorySchema);
