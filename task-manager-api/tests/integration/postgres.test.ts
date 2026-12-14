import { randomUUID } from "crypto";
import jwt, { JwtPayload } from "jsonwebtoken";
import request from "supertest";
import { app } from "../../src/app";
import { prisma } from "../../src/lib/prisma";

const createdUserIds: string[] = [];

afterAll(async () => {
  if (createdUserIds.length > 0) {
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
  }
  await prisma.$disconnect();
});

describe("PostgreSQL-backed API flows", () => {
  it("persists users and tasks, isolates ownership, and rejects concurrent token reuse", async () => {
    const suffix = randomUUID();
    const firstEmail = `integration-${suffix}@example.com`;
    const secondEmail = `integration-other-${suffix}@example.com`;

    const registration = await request(app)
      .post("/auth/register")
      .send({ email: firstEmail, password: "secure-password" });
    expect(registration.status).toBe(201);
    expect(registration.body.email).toBe(firstEmail);
    expect(registration.body).not.toHaveProperty("password");
    expect(registration.body).not.toHaveProperty("passwordHash");
    createdUserIds.push(registration.body.id);

    const firstLogin = await request(app)
      .post("/auth/login")
      .send({ email: firstEmail, password: "secure-password" });
    expect(firstLogin.status).toBe(200);
    const firstAuthorization = `Bearer ${firstLogin.body.accessToken}`;

    const createdTask = await request(app)
      .post("/tasks")
      .set("Authorization", firstAuthorization)
      .send({ title: "Persisted task" });
    expect(createdTask.status).toBe(201);

    const secondRegistration = await request(app)
      .post("/auth/register")
      .send({ email: secondEmail, password: "secure-password" });
    expect(secondRegistration.status).toBe(201);
    createdUserIds.push(secondRegistration.body.id);
    const secondLogin = await request(app)
      .post("/auth/login")
      .send({ email: secondEmail, password: "secure-password" });
    expect(secondLogin.status).toBe(200);

    const secondUserTasks = await request(app)
      .get("/tasks")
      .set("Authorization", `Bearer ${secondLogin.body.accessToken}`);
    expect(secondUserTasks.status).toBe(200);
    expect(secondUserTasks.body).toEqual([]);

    const refreshPayload = jwt.decode(firstLogin.body.refreshToken) as JwtPayload;
    const refreshResponses = await Promise.all([
      request(app).post("/auth/refresh").send({ refreshToken: firstLogin.body.refreshToken }),
      request(app).post("/auth/refresh").send({ refreshToken: firstLogin.body.refreshToken })
    ]);
    expect(refreshResponses.map((response) => response.status).sort()).toEqual([200, 401]);

    const familySessions = await prisma.refreshSession.findMany({
      where: { familyId: refreshPayload.familyId }
    });
    expect(familySessions.length).toBeGreaterThan(1);
    expect(familySessions.every((session) => session.revokedAt !== null)).toBe(true);
  });
});
