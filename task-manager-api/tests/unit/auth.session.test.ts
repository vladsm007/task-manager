jest.mock("../../src/lib/prisma", () => ({
  prisma: {
    refreshSession: {
      findUnique: jest.fn(),
      updateMany: jest.fn(),
      update: jest.fn(),
      create: jest.fn()
    },
    $transaction: jest.fn()
  }
}));

import jwt from "jsonwebtoken";
import { prisma } from "../../src/lib/prisma";
import { config } from "../../src/config/env";
import { logoutCurrentSession, refreshSession } from "../../src/services/auth-session.service";

const mockedPrisma = prisma as any;

describe("refresh sessions", () => {
  beforeEach(() => jest.clearAllMocks());

  it("rejects invalid refresh tokens", async () => {
    await expect(refreshSession("invalid")).rejects.toMatchObject({ status: 401 });
  });

  it("detects reuse and revokes the family", async () => {
    const jti = "jti-1";
    const token = jwt.sign({ sid: "session-1", familyId: "family-1", jti }, config.refreshSecret, {
      subject: "user-1",
      expiresIn: "7d"
    });
    mockedPrisma.refreshSession.findUnique.mockResolvedValue({
      id: "session-1",
      jti,
      familyId: "family-1",
      userId: "user-1",
      expiresAt: new Date(Date.now() + 60000),
      revokedAt: new Date()
    });
    mockedPrisma.refreshSession.updateMany.mockResolvedValue({ count: 1 });
    await expect(refreshSession(token)).rejects.toMatchObject({ code: "REFRESH_REUSE" });
  });

  it("rotates a valid refresh token", async () => {
    const jti = "jti-2";
    const token = jwt.sign({ sid: "session-2", familyId: "family-2", jti }, config.refreshSecret, {
      subject: "user-1",
      expiresIn: "7d"
    });
    mockedPrisma.refreshSession.findUnique.mockResolvedValue({
      id: "session-2",
      jti,
      familyId: "family-2",
      userId: "user-1",
      expiresAt: new Date(Date.now() + 60000),
      revokedAt: null
    });
    mockedPrisma.refreshSession.update.mockResolvedValue({});
    mockedPrisma.refreshSession.create.mockResolvedValue({});
    mockedPrisma.$transaction.mockResolvedValue([{}, {}]);
    const result = await refreshSession(token);
    expect(result.accessToken).toBeDefined();
    expect(result.refreshToken).toBeDefined();
  });

  it("revokes only the current session on logout", async () => {
    mockedPrisma.refreshSession.updateMany.mockResolvedValue({ count: 1 });
    await logoutCurrentSession("user-1", "session-1");
    expect(mockedPrisma.refreshSession.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: "session-1", userId: "user-1", revokedAt: null }
    }));
  });
});
