import { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown
  ) {
    super(message);
  }
}

function getBodyParserError(
  error: unknown
): { status: number; code: string; message: string } | null {
  if (!error || typeof error !== "object" || !("type" in error)) {
    return null;
  }
  const type = error.type;
  if (type === "entity.parse.failed") {
    return { status: 400, code: "INVALID_JSON", message: "Request body contains invalid JSON" };
  }
  if (type === "entity.too.large") {
    return { status: 413, code: "PAYLOAD_TOO_LARGE", message: "Request body is too large" };
  }
  return null;
}

export function errorMiddleware(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  const bodyParserError = getBodyParserError(error);
  if (bodyParserError) {
    return res.status(bodyParserError.status).json({
      error: { code: bodyParserError.code, message: bodyParserError.message }
    });
  }
  if (error instanceof ZodError) {
    return res.status(422).json({
      error: { code: "VALIDATION_ERROR", message: "Invalid input", details: error.flatten() }
    });
  }
  if (error instanceof ApiError) {
    return res.status(error.status).json({
      error: {
        code: error.code,
        message: error.message,
        ...(error.details ? { details: error.details } : {})
      }
    });
  }
  console.error(error);
  return res.status(500).json({
    error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" }
  });
}
