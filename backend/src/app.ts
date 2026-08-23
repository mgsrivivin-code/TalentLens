import dotenv from "dotenv";
dotenv.config();

import express, {
  Request,
  Response,
  NextFunction,
} from "express";
import cors from "cors";
import mongoose from "mongoose";

import resumeRoutes from "./routes/resumeRoutes.js";
import rankingRoutes from "./routes/rankingRoutes.js";

const app = express();

const PORT = Number(process.env.PORT) || 5000;

const MONGODB_URI =
  process.env.MONGODB_URI ||
  "mongodb://127.0.0.1:27017/talentlens";

/* =========================================================
   MIDDLEWARE
   ========================================================= */

app.use(
  cors({
    origin: "http://localhost:5173",
    methods: [
      "GET",
      "POST",
      "PUT",
      "DELETE",
      "OPTIONS",
    ],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
    ],
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/* =========================================================
   ROOT ROUTE
   ========================================================= */

app.get(
  "/",
  (_req: Request, res: Response) => {
    res.status(200).json({
      success: true,
      message: "TalentLens API is running.",
    });
  }
);

/* =========================================================
   HEALTH CHECK
   ========================================================= */

app.get(
  "/api/health",
  (_req: Request, res: Response) => {
    res.status(200).json({
      success: true,
      message: "TalentLens backend is running.",
      mongodb:
        mongoose.connection.readyState === 1
          ? "connected"
          : "disconnected",
    });
  }
);

/* =========================================================
   RESUME ROUTES
   ========================================================= */

app.use(
  "/api/resume",
  resumeRoutes
);

/* =========================================================
   CANDIDATE RANKING ROUTES
   ========================================================= */

app.use(
  "/api/ranking",
  rankingRoutes
);

/* =========================================================
   404 ROUTE
   ========================================================= */

app.use(
  (
    _req: Request,
    res: Response
  ) => {
    res.status(404).json({
      success: false,
      message: "Route not found",
    });
  }
);

/* =========================================================
   ERROR HANDLER
   ========================================================= */

app.use(
  (
    error: any,
    _req: Request,
    res: Response,
    _next: NextFunction
  ) => {
    console.error(
      "Server error:",
      error
    );

    res.status(
      error?.status || 500
    ).json({
      success: false,
      message:
        error?.message ||
        "Internal server error",
    });
  }
);

/* =========================================================
   MONGODB CONNECTION
   ========================================================= */

const connectMongoDB =
  async (): Promise<void> => {
    try {
      if (!MONGODB_URI) {
        throw new Error(
          "MONGODB_URI is not defined in .env"
        );
      }

      await mongoose.connect(
        MONGODB_URI
      );

      console.log(
        "MongoDB connected successfully"
      );

      console.log(
        `MongoDB database: ${
          mongoose.connection.name
        }`
      );
    } catch (error) {
      console.error(
        "MongoDB connection failed:",
        error
      );

      throw error;
    }
  };

/* =========================================================
   MONGOOSE EVENTS
   ========================================================= */

mongoose.connection.on(
  "connected",
  () => {
    console.log(
      "Mongoose connection established"
    );
  }
);

mongoose.connection.on(
  "error",
  (error) => {
    console.error(
      "MongoDB error:",
      error
    );
  }
);

mongoose.connection.on(
  "disconnected",
  () => {
    console.log(
      "MongoDB disconnected"
    );
  }
);

/* =========================================================
   START SERVER
   ========================================================= */

const startServer =
  async (): Promise<void> => {
    try {
      await connectMongoDB();

      app.listen(
        PORT,
        () => {
          console.log(
            `TalentLens backend running on http://localhost:${PORT}`
          );
        }
      );
    } catch (error) {
      console.error(
        "Failed to start TalentLens backend."
      );

      process.exit(1);
    }
  };

startServer();

export default app;