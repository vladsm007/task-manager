import request from "supertest";
import { app } from "../../src/app";

describe("health endpoint", () => {
  it("returns OK", async () => {
    const response = await request(app).get("/health");
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok" });
  });
  it("rejects unauthenticated task operations", async () => {
    const response = await request(app).get("/tasks");
    expect(response.status).toBe(401);
  });
  it("allows the configured local frontend origin", async () => {
    const response = await request(app)
      .options("/auth/login")
      .set("Origin", "http://localhost:5173")
      .set("Access-Control-Request-Method", "POST");
    expect(response.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
  });

  it("returns a client error for malformed JSON", async () => {
    const response = await request(app)
      .post("/auth/login")
      .set("Content-Type", "application/json")
      .send("{");
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("INVALID_JSON");
  });

  it("returns a client error for a blocked CORS origin", async () => {
    const response = await request(app).get("/health").set("Origin", "https://blocked.example");
    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("CORS_ORIGIN_DENIED");
  });
});
