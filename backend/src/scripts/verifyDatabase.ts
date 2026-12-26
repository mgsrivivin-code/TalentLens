/** Read-only report: npm run verify:db */
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { Application } from "../models/Application.js";
import { Assessment } from "../models/Assessment.js";
import { Candidate } from "../models/Candidate.js";
import { Job } from "../models/Job.js";
import RankingHistory from "../models/RankingHistory.js";
import { Resume } from "../models/Resume.js";

await connectDatabase();
const models = { Candidate, Resume, Job, Application, Assessment, RankingHistory };
for (const [name, model] of Object.entries(models)) {
  console.log(`${name.padEnd(16)} ${await (model as typeof Candidate).countDocuments()}`);
}
console.log("\nLatest candidates:");
for (const c of await Candidate.find().sort({ createdAt: -1 }).limit(20).lean()) {
  const [resumes, assessments] = await Promise.all([
    Resume.countDocuments({ candidateId: c._id }),
    Assessment.countDocuments({ candidateId: c._id }),
  ]);
  console.log(`${c._id}  ${c.fullName || "Name not detected"}  <${c.email ?? "no email"}>  resumes=${resumes} assessments=${assessments}`);
}
const orphans = (await Resume.find().select("candidateId").lean());
const known = new Set((await Candidate.find().select("_id").lean()).map((c) => String(c._id)));
console.log(`\nResumes without a candidate: ${orphans.filter((r) => !known.has(String(r.candidateId))).length}`);
await disconnectDatabase();
