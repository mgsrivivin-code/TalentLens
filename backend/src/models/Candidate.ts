import mongoose, { Document, Schema } from "mongoose";

export interface ICandidate extends Document {
  name: string;
  email: string;
  phone: string;
  degree: string;
  branch: string;
  skills: string[];
  education: string[];
  experience: string[];
  projects: string[];
  resumeId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const candidateSchema = new Schema<ICandidate>(
  {
    name: {
      type: String,
      default: "",
      trim: true,
    },

    email: {
      type: String,
      default: "",
      trim: true,
      lowercase: true,
    },

    phone: {
      type: String,
      default: "",
      trim: true,
    },

    degree: {
      type: String,
      default: "",
      trim: true,
    },

    branch: {
      type: String,
      default: "",
      trim: true,
    },

    skills: {
      type: [String],
      default: [],
    },

    education: {
      type: [String],
      default: [],
    },

    experience: {
      type: [String],
      default: [],
    },

    projects: {
      type: [String],
      default: [],
    },

    resumeId: {
      type: Schema.Types.ObjectId,
      ref: "Resume",
      required: false,
    },
  },
  {
    timestamps: true,
  }
);

candidateSchema.index({ email: 1 });

export const Candidate = mongoose.model<ICandidate>(
  "Candidate",
  candidateSchema
);