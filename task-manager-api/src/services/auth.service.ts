import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { randomUUID } from "crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { config } from "../config/env";
import { ApiError } from "../middleware/error";

export async function register(email: string, password: string) {
  const passwordHash = await bcrypt.hash(password, 12);
  try {
    const user = await prisma.user.create({
      data: { email, passwordHash },
      select: { id: true, email: true, createdAt: true }
    });
    return user;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new ApiError(409, "EMAIL_EXISTS", "Email is already registered");
    }
    throw error;
  }
}

export async function login(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new ApiError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }
  return createSession(user.id);
}

export async function createSession(userId: string) {
  const sid = randomUUID();
  const familyId = randomUUID();
  const jti = randomUUID();
  await prisma.refreshSession.create({
    data: {
      id: sid,
      jti,
      familyId,
      userId,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    }
  });
  return issueTokens(userId, sid, familyId, jti);
}

export function issueTokens(userId: string, sid: string, familyId: string, jti: string) {
  const accessToken = jwt.sign({ sid, familyId }, config.accessSecret, {
    subject: userId,
    expiresIn: "15m"
  });
  const refreshToken = jwt.sign({ sid, familyId, jti }, config.refreshSecret, {
    subject: userId,
    expiresIn: "7d"
  });
  return { accessToken, refreshToken };
}
