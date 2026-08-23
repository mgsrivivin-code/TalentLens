import mongoose, { Document, Schema } from "mongoose";

export interface IJobSkill {
  name: string;
  required: boolean;
}

export interface IJob extends Document {
  title: string;
  domain: string;
  description: string;
  education: string[];
  experience: string[];
  requiredSkills: string[];
  preferredSkills: string[];
  responsibilities: string[];
  skills: IJobSkill[];
  createdAt: Date;
  updatedAt: Date;
}

const jobSkillSchema = new Schema<IJobSkill>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    required: {
      type: Boolean,
      default: true,
    },
  },
  {
    _id: false,
  }
);

const jobSchema = new Schema<IJob>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    domain: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      default: "",
    },

    education: {
      type: [String],
      default: [],
    },

    experience: {
      type: [String],
      default: [],
    },

    requiredSkills: {
      type: [String],
      default: [],
    },

    preferredSkills: {
      type: [String],
      default: [],
    },

    responsibilities: {
      type: [String],
      default: [],
    },

    skills: {
      type: [jobSkillSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

jobSchema.index({
  title: 1,
  domain: 1,
});

export const Job = mongoose.model<IJob>(
  "Job",
  jobSchema
);