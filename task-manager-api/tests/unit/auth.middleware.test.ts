import jwt from "jsonwebtoken";
import { authMiddleware } from "../../src/middleware/auth";
import { config } from "../../src/config/env";

describe("auth middleware", () => {
  it("sets user and session identifiers", () => {
    const token = jwt.sign({ sid: "session-1" }, config.accessSecret, { subject: "user-1" });
    const req = { header: () => `Bearer ${token}` } as any;
    const next = jest.fn();
    authMiddleware(req, {} as never, next);
    expect(req.userId).toBe("user-1");
    expect(req.sessionId).toBe("session-1");
    expect(next).toHaveBeenCalled();
  });

  it("rejects missing bearer header", () => {
    expect(() =>
      authMiddleware({ header: () => undefined } as any, {} as never, jest.fn())
    ).toThrow();
  });

  it("rejects invalid token", () => {
    expect(() =>
      authMiddleware({ header: () => "Bearer invalid" } as any, {} as never, jest.fn())
    ).toThrow();
  });
});
