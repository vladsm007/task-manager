import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config/env";
import { ApiError } from "./error";

declare global {
  namespace Express {
    interface Request {
      userId?: string;
      sessionId?: string;
    }
  }
}

export function authMiddleware(req: Request, _res: Response, next: NextFunction) {
  const header = req.header("authorization");
  if (!header?.startsWith("Bearer ")) {
    throw new ApiError(401, "UNAUTHORIZED", "Authentication required");
  }
  try {
    const payload = jwt.verify(header.slice(7), config.accessSecret) as jwt.JwtPayload;
    if (!payload.sub) throw new Error("Missing subject");
    req.userId = payload.sub;
    req.sessionId = typeof payload.sid === "string" ? payload.sid : undefined;
    next();
  } catch {
    throw new ApiError(401, "UNAUTHORIZED", "Invalid or expired access token");
  }
}
