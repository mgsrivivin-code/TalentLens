/**
 * End-to-end test against a real MongoDB. It only uses (and drops) a database whose name ends
 * in "_test". Set MONGODB_TEST_URI to run it elsewhere.
 */
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import mongoose from "mongoose";
import { body, makePdf } from "./fixtures.js";

const uri = process.env.MONGODB_TEST_URI ?? "mongodb://127.0.0.1:27017/talentlens_test";
const base = "http://127.0.0.1:5199";
let server: ChildProcess;
let storage = "";
const db = () => mongoose.connection.db!;
const count = (name: string) => db().collection(name).countDocuments();
const job = { jobTitle: "Full Stack Developer", jobDescription: "React and Docker" };

async function send(route: string, file: Buffer, fields: Record<string, string> = {}, name = "resume.pdf") {
  const form = new FormData();
  form.append("resume", new Blob([new Uint8Array(file)]), name);
  for (const [k, v] of Object.entries(fields)) form.append(k, v);
  const response = await fetch(base + route, { method: "POST", body: form });
  return { status: response.status, json: (await response.json()) as any };
}
const get = async (route: string) => (await (await fetch(base + route)).json()) as any;
const resume = (name: string, email: string, extra: string[] = []) =>
  makePdf([name, `${email} | +91 98765 43210`, ...body, ...extra].filter(Boolean));

before(async () => {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  assert.ok(mongoose.connection.name.endsWith("_test"), "refusing to drop a non-test database");
  await db().dropDatabase();
  // A row in the old format must survive untouched.
  await db().collection("rankinghistories").insertOne({ candidateId: "a2c7bb73-uuid", candidateName: "Old Row", matchScore: 8, createdAt: new Date() });
  storage = await mkdtemp(path.join(tmpdir(), "tl-"));
  server = spawn(process.execPath, ["--import", "tsx", "--import", "./tests/aiMock.mjs", "src/app.ts"], {
    env: { ...process.env, PORT: "5199", HOST: "127.0.0.1", MONGODB_URI: uri, GEMINI_API_KEY: "test-key", STORAGE_DIR: storage },
    stdio: "ignore",
  });
  for (let i = 0; i < 80; i++) {
    if ((await fetch(`${base}/api/health`).catch(() => null))?.ok) return;
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("server did not start");
});

after(async () => {
  server?.kill();
  await db().dropDatabase();
  await mongoose.disconnect();
  await rm(storage, { recursive: true, force: true });
});

let id = "";

test("analysis saves candidate, resume, job, application, assessment and snapshot", async () => {
  const { status, json } = await send("/api/resume/analyze", resume("Asha Verma", "asha.verma@example.com"), job);
  assert.equal(status, 200);
  assert.equal(json.analysisStatus, "completed", json.analysisError);
  assert.equal(json.candidateName, "Asha Verma");
  assert.equal(json.analysis.strengths.length, 1);
  assert.equal(json.analysis.ai.provider, "gemini");
  id = json.candidateId;
  const stored = await db().collection("candidates").findOne({ _id: new mongoose.Types.ObjectId(id) });
  assert.equal(stored?.fullName, "Asha Verma");
  assert.equal(stored?.email, "asha.verma@example.com");
  for (const name of ["candidates", "resumes", "jobs", "applications", "assessments"]) assert.equal(await count(name), 1, name);
  const savedResume = await db().collection("resumes").findOne({});
  assert.equal(String(savedResume?.candidateId), id);
});

test("same file again adds no candidate or resume; an updated resume adds a version", async () => {
  await send("/api/resume/analyze", resume("Asha Verma", "asha.verma@example.com"), job);
  assert.deepEqual([await count("candidates"), await count("resumes"), await count("applications")], [1, 1, 1]);
  const updated = await send("/api/resume/upload", resume("Asha Verma", "ASHA.VERMA@example.com", ["Kubernetes basics"]));
  assert.equal(updated.json.candidateId, id);
  assert.equal(updated.json.resumeVersion, 2);
  assert.equal((await get(`/api/candidates/${id}/resumes`)).resumes.length, 2);
});

test("same name with a different email is a different person", async () => {
  const other = await send("/api/resume/analyze", resume("Asha Verma", "another.asha@example.com", ["STRONG"]), job);
  assert.notEqual(other.json.candidateId, id);
});

test("ranking is per job, uses candidate documents and leaves old rows alone", async () => {
  const { jobs } = await get("/api/jobs");
  const ranking = await get(`/api/ranking?jobId=${jobs[0]._id}`);
  assert.deepEqual(ranking.candidates.map((c: any) => [c.rank, c.matchScore]), [[1, 9], [2, 7]]);
  assert.equal((await get("/api/ranking?jobId=000000000000000000000000")).count, 0);
  assert.equal((await db().collection("rankinghistories").findOne({ candidateName: "Old Row" }))?.candidateId, "a2c7bb73-uuid");
  assert.ok((await get("/api/ranking-history")).history.some((h: any) => h.candidateName === "Old Row"));
});

test("AI supplies a name only when it is really in the resume", async () => {
  const found = await send("/api/resume/upload", makePdf(["ravi@example.com", "profile of Ravi Kumar", ...body]));
  assert.equal(found.json.candidateName, "Ravi Kumar");
  const none = await send("/api/resume/upload", makePdf(["x1@example.com", ...body]));
  assert.equal(none.json.candidateName, "");
  assert.equal(none.json.nameDetected, false);
});

test("a corrected name is kept on the next upload", async () => {
  const put = await fetch(`${base}/api/candidates/${id}`, {
    method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fullName: "Asha R. Verma" }),
  });
  assert.equal(put.status, 200);
  const again = await send("/api/resume/upload", resume("Asha Verma", "asha.verma@example.com"));
  assert.equal(again.json.candidateName, "Asha R. Verma");
  assert.equal((await get("/api/candidates?search=asha%20r.")).total, 1);
});

test("AI failure still saves the candidate and invents no score", async () => {
  const before = await count("assessments");
  const { status, json } = await send("/api/resume/analyze", resume("Meera Nair", "meera.nair@example.com"), {
    jobTitle: "Tester", jobDescription: "FORCE_QUOTA",
  });
  assert.equal(status, 200);
  assert.equal(json.analysis, null);
  assert.equal(json.analysisStatus, "failed");
  assert.match(json.analysisError, /quota/i);
  assert.equal(await count("assessments"), before);
  assert.ok((await get("/api/candidates?search=meera")).candidates[0]);
});

test("bad input gives 4xx, not 500", async () => {
  assert.equal((await send("/api/resume/upload", Buffer.from("hello"), {}, "a.pdf")).status, 400);
  assert.equal((await send("/api/resume/upload", Buffer.alloc(11 * 1024 * 1024, 1))).status, 413);
  assert.equal((await fetch(`${base}/api/candidates/abc`)).status, 400);
  assert.equal((await fetch(`${base}/api/candidates/000000000000000000000000`)).status, 404);
});
