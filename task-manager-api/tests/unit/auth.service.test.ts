jest.mock("../../src/lib/prisma", () => ({
  prisma: {
    user: {
      create: jest.fn(),
      findUnique: jest.fn()
    },
    refreshSession: {
      create: jest.fn()
    }
  }
}));

import bcrypt from "bcryptjs";
import { prisma } from "../../src/lib/prisma";
import { createSession, login, register } from "../../src/services/auth.service";

const mockedPrisma = prisma as any;

describe("auth service", () => {
  beforeEach(() => jest.clearAllMocks());

  it("registers a public user", async () => {
    mockedPrisma.user.create.mockResolvedValue({
      id: "user-1",
      email: "user@example.com",
      createdAt: new Date()
    });
    const user = await register("user@example.com", "password");
    expect(user.email).toBe("user@example.com");
  });

  it("rejects duplicate email errors", async () => {
    mockedPrisma.user.create.mockRejectedValue({ code: "P2002" });
    await expect(register("same@example.com", "password")).rejects.toBeDefined();
  });

  it("returns generic failure for unknown or wrong credentials", async () => {
    mockedPrisma.user.findUnique.mockResolvedValue(null);
    await expect(login("missing@example.com", "password")).rejects.toMatchObject({ status: 401 });
  });

  it("logs in with valid credentials", async () => {
    const hash = await bcrypt.hash("password", 4);
    mockedPrisma.user.findUnique.mockResolvedValue({
      id: "user-1",
      email: "user@example.com",
      passwordHash: hash
    });
    mockedPrisma.refreshSession.create.mockResolvedValue({});
    const tokens = await login("user@example.com", "password");
    expect(tokens.accessToken).toBeDefined();
    expect(tokens.refreshToken).toBeDefined();
  });

  it("creates a refresh session", async () => {
    mockedPrisma.refreshSession.create.mockResolvedValue({});
    const tokens = await createSession("user-1");
    expect(tokens.accessToken).toBeDefined();
  });
});
