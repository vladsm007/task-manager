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
});
