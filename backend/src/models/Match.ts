import mongoose, { Document, Schema } from "mongoose";

export interface IMatch extends Document {
  candidateId: mongoose.Types.ObjectId;
  resumeId?: mongoose.Types.ObjectId;
  jobId: mongoose.Types.ObjectId;

  matchScore: number;

  matchedSkills: string[];
  missingSkills: string[];

  strengths: string[];
  weaknesses: string[];

  justification: string;
  recommendation: string;

  createdAt: Date;
  updatedAt: Date;
}

const matchSchema = new Schema<IMatch>(
  {
    candidateId: {
      type: Schema.Types.ObjectId,
      ref: "Candidate",
      required: true,
    },

    resumeId: {
      type: Schema.Types.ObjectId,
      ref: "Resume",
      required: false,
    },

    jobId: {
      type: Schema.Types.ObjectId,
      ref: "Job",
      required: true,
    },

    matchScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },

    matchedSkills: {
      type: [String],
      default: [],
    },

    missingSkills: {
      type: [String],
      default: [],
    },

    strengths: {
      type: [String],
      default: [],
    },

    weaknesses: {
      type: [String],
      default: [],
    },

    justification: {
      type: String,
      default: "",
    },

    recommendation: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

matchSchema.index({
  candidateId: 1,
  jobId: 1,
});

export const Match = mongoose.model<IMatch>(
  "Match",
  matchSchema
);