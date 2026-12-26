import type { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function requireObjectId(value: unknown, label = "id"): string {
  if (typeof value !== "string" || !/^[a-f0-9]{24}$/i.test(value)) {
    throw new HttpError(400, `Invalid ${label}.`);
  }
  return value;
}

export function notFound(_req: Request, res: Response): void {
  res.status(404).json({ success: false, message: "Route not found" });
}

export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction): void {
  let status = 500;
  let message = "Internal server error";
  const e = error as { status?: number; code?: unknown; name?: string; message?: string };

  if (error instanceof HttpError) {
    status = error.status;
    message = error.message;
  } else if (e.name === "MulterError") {
    status = e.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    message = e.code === "LIMIT_FILE_SIZE" ? "Resume must be smaller than 10 MB." : "Invalid upload.";
  } else if (error instanceof mongoose.Error.ValidationError) {
    status = 400;
    message = error.message;
  } else if (e.code === 11000) {
    status = 409;
    message = "A record with these details already exists.";
  } else if (typeof e.status === "number" && e.status >= 400 && e.status < 500) {
    status = e.status;
    message = "Invalid request.";
  }

  // Log the error type and message only: never request bodies or resume text.
  if (status >= 500) console.error("Server error:", e.name, e.message);
  res.status(status).json({ success: false, message });
}
