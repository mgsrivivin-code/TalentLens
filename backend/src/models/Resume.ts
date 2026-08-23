import mongoose, { Document, Schema } from "mongoose";

export interface IResume extends Document {
  fileName: string;
  fileType: string;
  rawText: string;

  name: string;
  email: string;
  phone: string;
  degree: string;
  branch: string;

  skills: string[];
  education: string[];
  experience: string[];
  projects: string[];

  candidateId?: mongoose.Types.ObjectId;

  createdAt: Date;
  updatedAt: Date;
}

const resumeSchema = new Schema<IResume>(
  {
    fileName: {
      type: String,
      required: true,
      trim: true,
    },

    fileType: {
      type: String,
      default: "",
      trim: true,
    },

    rawText: {
      type: String,
      default: "",
    },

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

    candidateId: {
      type: Schema.Types.ObjectId,
      ref: "Candidate",
      required: false,
    },
  },
  {
    timestamps: true,
  }
);

resumeSchema.index({ email: 1 });

export const Resume = mongoose.model<IResume>(
  "Resume",
  resumeSchema
);