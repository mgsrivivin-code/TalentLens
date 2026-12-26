import mongoose, { Schema } from "mongoose";

const applicationSchema = new Schema(
  {
    candidateId: { type: Schema.Types.ObjectId, ref: "Candidate", required: true },
    jobId: { type: Schema.Types.ObjectId, ref: "Job", required: true },
    resumeId: { type: Schema.Types.ObjectId, ref: "Resume", required: true },
    applicationStatus: {
      type: String,
      enum: ["new", "reviewing", "shortlisted", "interview", "offered", "hired", "rejected"],
      default: "new",
    },
    applicationDate: { type: Date, default: Date.now },
    recruiterNotes: { type: String, default: "" },
    assignedRecruiter: { type: String, default: "" },
    assessmentId: { type: Schema.Types.ObjectId, ref: "Assessment" },
  },
  { timestamps: true },
);

applicationSchema.index({ candidateId: 1, jobId: 1 }, { name: "candidate_job", unique: true });
applicationSchema.index({ jobId: 1 });

export const Application = mongoose.model("Application", applicationSchema);
