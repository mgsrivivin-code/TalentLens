import cors from "cors";
import express from "express";
import { connectDatabase, disconnectDatabase } from "./config/database.js";
import { env } from "./config/env.js";
import candidateRoutes from "./routes/candidateRoutes.js";
import healthRoutes from "./routes/healthRoutes.js";
import jobRoutes from "./routes/jobRoutes.js";
import rankingHistoryRoutes from "./routes/rankingHistoryRoutes.js";
import rankingRoutes from "./routes/rankingRoutes.js";
import resumeRoutes from "./routes/resumeRoutes.js";
import { errorHandler, notFound } from "./utils/http.js";

const app = express();
app.disable("x-powered-by");
app.use(cors({ origin: env.frontendOrigins }));
app.use(express.json({ limit: "100kb" }));

app.get("/", (_req, res) => {
  res.json({ success: true, message: "TalentLens API is running." });
});
app.use("/api/health", healthRoutes);
app.use(["/api/resume", "/api/resumes"], resumeRoutes);
app.use("/api/candidates", candidateRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/ranking", rankingRoutes);
app.use("/api/ranking-history", rankingHistoryRoutes);
app.use(notFound);
app.use(errorHandler);

async function start(): Promise<void> {
  await connectDatabase();
  // Listens on this computer only: there is no login yet.
  const server = app.listen(env.port, env.host, () => {
    console.log(`TalentLens backend running on http://localhost:${env.port}`);
  });
  for (const signal of ["SIGINT", "SIGTERM"] as const) {
    process.once(signal, () => {
      server.close(() => void disconnectDatabase().then(() => process.exit(0)));
    });
  }
}

start().catch((error: Error) => {
  console.error("Failed to start TalentLens backend:", error.message);
  process.exit(1);
});

export default app;
