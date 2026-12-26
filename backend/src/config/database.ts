import mongoose from "mongoose";
import { env } from "./env.js";

/** The only place the application opens a MongoDB connection. */
export async function connectDatabase(uri: string = env.mongoUri): Promise<void> {
  mongoose.connection.on("error", (error: Error) => console.error("MongoDB error:", error.message));
  mongoose.connection.on("disconnected", () => console.warn("MongoDB disconnected"));
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  console.log(`MongoDB connected (database: ${mongoose.connection.name})`);
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}
