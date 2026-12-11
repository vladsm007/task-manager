import jwt from "jsonwebtoken";
import { randomUUID } from "crypto";
import { prisma } from "../lib/prisma";
import { config } from "../config/env";
import { ApiError } from "../middleware/error";
import { issueTokens } from "./auth.service";

export async function refreshSession(refreshToken: string) {
  let payload: jwt.JwtPayload;
  try {
    payload = jwt.verify(refreshToken, config.refreshSecret) as jwt.JwtPayload;
  } catch {
    throw new ApiError(401, "UNAUTHORIZED", "Invalid or expired refresh token");
  }
  if (!payload.sub || typeof payload.sid !== "string" || typeof payload.familyId !== "string" ||
      typeof payload.jti !== "string") {
    throw new ApiError(401, "UNAUTHORIZED", "Invalid refresh token");
  }

  const session = await prisma.refreshSession.findUnique({ where: { jti: payload.jti } });
  if (!session || session.userId !== payload.sub || session.id !== payload.sid ||
      session.familyId !== payload.familyId) {
    throw new ApiError(401, "UNAUTHORIZED", "Invalid refresh token");
  }
  if (session.revokedAt) {
    await prisma.refreshSession.updateMany({
      where: { familyId: session.familyId, revokedAt: null },
      data: { revokedAt: new Date() }
    });
    throw new ApiError(401, "REFRESH_REUSE", "Refresh token reuse detected");
  }
  if (session.expiresAt.getTime() <= Date.now()) {
    throw new ApiError(401, "UNAUTHORIZED", "Refresh token expired");
  }

  const successorJti = randomUUID();
  const successorSid = randomUUID();
  const [rotated] = await prisma.$transaction([
    prisma.refreshSession.update({
      where: { jti: payload.jti },
      data: { revokedAt: new Date(), replacedByJti: successorJti }
    }),
    prisma.refreshSession.create({
      data: {
        id: successorSid,
        jti: successorJti,
        familyId: payload.familyId,
        userId: payload.sub,
        expiresAt: session.expiresAt
      }
    })
  ]);
  void rotated;
  return issueTokens(payload.sub, successorSid, payload.familyId, successorJti);
}

export async function logoutCurrentSession(userId: string, sid?: string) {
  if (!sid) throw new ApiError(401, "UNAUTHORIZED", "Invalid session");
  await prisma.refreshSession.updateMany({
    where: { id: sid, userId, revokedAt: null },
    data: { revokedAt: new Date() }
  });
}
