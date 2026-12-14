import { registerSchema, loginSchema, refreshSchema } from "../../src/validation/auth";
import {
  createTaskSchema,
  updateTaskSchema,
  taskParamsSchema,
  taskQuerySchema
} from "../../src/validation/tasks";

describe("Zod validation", () => {
  it("normalizes and validates registration", () => {
    expect(registerSchema.parse({ email: " User@Example.com ", password: "password" }).email).toBe(
      "user@example.com"
    );
  });
  it("rejects short passwords and invalid email", () => {
    expect(() => registerSchema.parse({ email: "bad", password: "short" })).toThrow();
  });
  it("validates login and refresh", () => {
    expect(loginSchema.parse({ email: "user@example.com", password: "password" }).email).toBe(
      "user@example.com"
    );
    expect(refreshSchema.parse({ refreshToken: "token" }).refreshToken).toBe("token");
  });
  it("validates task fields", () => {
    expect(createTaskSchema.parse({ title: " Task ", description: "Description" }).title).toBe(
      "Task"
    );
    expect(() => createTaskSchema.parse({ title: " " })).toThrow();
  });
  it("rejects empty task updates and invalid status", () => {
    expect(() => updateTaskSchema.parse({})).toThrow();
    expect(() => updateTaskSchema.parse({ status: "UNKNOWN" })).toThrow();
  });
  it("validates UUID params and status query", () => {
    expect(taskParamsSchema.safeParse({ taskId: "not-a-uuid" }).success).toBe(false);
    expect(taskQuerySchema.parse({ status: "COMPLETED" }).status).toBe("COMPLETED");
  });
});
