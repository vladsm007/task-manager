import request from "supertest";
import { app } from "../../src/app";

describe("login rate limit", () => {
  it("rejects login attempts beyond the configured limit", async () => {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await request(app).post("/auth/login").send({});
      expect(response.status).toBe(422);
    }

    const limitedResponse = await request(app).post("/auth/login").send({});
    expect(limitedResponse.status).toBe(429);
    expect(limitedResponse.body.error.code).toBe("TOO_MANY_REQUESTS");
  });
});
