import mongoose, { Schema } from "mongoose";

const strings = { type: [String], default: [] };

// Keeps every field of the earlier schema, so seeded jobs stay readable.
const jobSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    companyName: { type: String, default: "" },
    department: { type: String, default: "" },
    domain: { type: String, default: "General", trim: true },
    description: { type: String, default: "" },
    education: strings,
    experience: strings,
    requiredSkills: strings,
    preferredSkills: strings,
    responsibilities: strings,
    skills: [{ _id: false, name: { type: String, required: true }, required: { type: Boolean, default: true } }],
    location: { type: String, default: "" },
    employmentType: { type: String, default: "" },
    status: { type: String, enum: ["active", "archived"], default: "active" },
    fingerprint: { type: String }, // identifies the same title + description on repeat analyses
  },
  { timestamps: true },
);

jobSchema.index({ title: 1, domain: 1 });
jobSchema.index({ fingerprint: 1 }, { name: "fingerprint_unique", unique: true, sparse: true });

export const Job = mongoose.model("Job", jobSchema);
