import mongoose, { Schema, type InferSchemaType } from "mongoose";

const text = { type: String, default: "", trim: true };
const strings = { type: [String], default: [] };

const candidateSchema = new Schema(
  {
    fullName: text, // empty means "Name not detected"
    nameSource: { type: String, enum: ["parsed", "ai", "manual", "none"], default: "none" },
    // Left unset (not "") when unknown, so the unique index only covers real addresses.
    email: { type: String, trim: true, lowercase: true },
    phone: text,
    location: text,
    profileSummary: text,
    degree: text,
    branch: text,
    university: text,
    graduationYear: { type: Number, default: null },
    cgpa: { type: Number, default: null, min: 0, max: 10 },
    technicalSkills: strings,
    softSkills: strings,
    education: strings,
    experience: strings,
    projects: strings,
    certifications: strings,
    linkedin: text,
    github: text,
    portfolio: text,
    resumeIds: [{ type: Schema.Types.ObjectId, ref: "Resume" }],
  },
  { timestamps: true },
);

candidateSchema.index(
  { email: 1 },
  { name: "email_unique", unique: true, partialFilterExpression: { email: { $gt: "" } } },
);
candidateSchema.index({ createdAt: -1 });

export type CandidateData = InferSchemaType<typeof candidateSchema>;
export const Candidate = mongoose.model("Candidate", candidateSchema);
