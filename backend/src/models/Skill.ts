import mongoose, { Document, Schema } from "mongoose";

export interface ISkill extends Document {
  name: string;
  category: string;
  domains: string[];
  createdAt: Date;
  updatedAt: Date;
}

const skillSchema = new Schema<ISkill>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    category: {
      type: String,
      default: "General",
      trim: true,
    },

    domains: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

skillSchema.index(
  { name: 1 },
  { unique: true }
);

export const Skill = mongoose.model<ISkill>(
  "Skill",
  skillSchema
);