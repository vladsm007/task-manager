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
  const userId: unknown = payload.sub;
  const sessionId: unknown = payload.sid;
  const familyId: unknown = payload.familyId;
  const jti: unknown = payload.jti;
  if (
    typeof userId !== "string" ||
    typeof sessionId !== "string" ||
    typeof familyId !== "string" ||
    typeof jti !== "string"
  ) {
    throw new ApiError(401, "UNAUTHORIZED", "Invalid refresh token");
  }

  const session = await prisma.refreshSession.findUnique({ where: { jti } });
  if (
    !session ||
    session.userId !== userId ||
    session.id !== sessionId ||
    session.familyId !== familyId
  ) {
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
  const rotated = await prisma.$transaction(async (transaction) => {
    const result = await transaction.refreshSession.updateMany({
      where: { jti, revokedAt: null },
      data: { revokedAt: new Date(), replacedByJti: successorJti }
    });
    if (result.count !== 1) {
      return false;
    }
    await transaction.refreshSession.create({
      data: {
        id: successorSid,
        jti: successorJti,
        familyId,
        userId,
        expiresAt: session.expiresAt
      }
    });
    return true;
  });
  if (!rotated) {
    await prisma.refreshSession.updateMany({
      where: { familyId, revokedAt: null },
      data: { revokedAt: new Date() }
    });
    throw new ApiError(401, "REFRESH_REUSE", "Refresh token reuse detected");
  }
  return issueTokens(userId, successorSid, familyId, successorJti);
}

export async function logoutCurrentSession(userId: string, sid?: string) {
  if (!sid) throw new ApiError(401, "UNAUTHORIZED", "Invalid session");
  await prisma.refreshSession.updateMany({
    where: { id: sid, userId, revokedAt: null },
    data: { revokedAt: new Date() }
  });
}
