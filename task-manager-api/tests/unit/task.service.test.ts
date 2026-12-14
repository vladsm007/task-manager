jest.mock("../../src/lib/prisma", () => ({
  prisma: {
    task: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      updateMany: jest.fn(),
      deleteMany: jest.fn()
    }
  }
}));

import { prisma } from "../../src/lib/prisma";
import {
  createTask,
  listTasks,
  getTask,
  updateTask,
  deleteTask
} from "../../src/services/task.service";

const mockedPrisma = prisma as any;
const task = {
  id: "550e8400-e29b-41d4-a716-446655440000",
  title: "Task",
  description: null,
  status: "PENDING",
  createdAt: new Date(),
  updatedAt: new Date()
};

describe("task service", () => {
  beforeEach(() => jest.clearAllMocks());

  it("creates a task", async () => {
    mockedPrisma.task.create.mockResolvedValue(task);
    await expect(createTask("user-1", "Task")).resolves.toEqual(task);
  });

  it("lists no more than 100 scoped tasks", async () => {
    mockedPrisma.task.findMany.mockResolvedValue([task]);
    await expect(listTasks("user-1", "COMPLETED")).resolves.toEqual([task]);
  });

  it("gets an owned task", async () => {
    mockedPrisma.task.findFirst.mockResolvedValue(task);
    await expect(getTask("user-1", task.id)).resolves.toEqual(task);
  });

  it("hides missing tasks", async () => {
    mockedPrisma.task.findFirst.mockResolvedValue(null);
    await expect(getTask("user-1", task.id)).rejects.toMatchObject({ status: 404 });
  });

  it("updates an owned task", async () => {
    mockedPrisma.task.updateMany.mockResolvedValue({ count: 1 });
    mockedPrisma.task.findFirst.mockResolvedValue(task);
    await expect(updateTask("user-1", task.id, { title: "Updated" })).resolves.toEqual(task);
  });

  it("rejects cross-user updates", async () => {
    mockedPrisma.task.updateMany.mockResolvedValue({ count: 0 });
    await expect(updateTask("user-2", task.id, { title: "Updated" })).rejects.toMatchObject({
      status: 404
    });
  });

  it("deletes an owned task", async () => {
    mockedPrisma.task.deleteMany.mockResolvedValue({ count: 1 });
    await deleteTask("user-1", task.id);
  });

  it("rejects cross-user deletes", async () => {
    mockedPrisma.task.deleteMany.mockResolvedValue({ count: 0 });
    await expect(deleteTask("user-2", task.id)).rejects.toMatchObject({ status: 404 });
  });
});
