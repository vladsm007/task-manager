import { TaskStatus } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { ApiError } from "../middleware/error";

export async function createTask(userId: string, title: string, description?: string) {
  return prisma.task.create({
    data: { userId, title, description },
    select: {
      id: true,
      title: true,
      description: true,
      status: true,
      createdAt: true,
      updatedAt: true
    }
  });
}

export async function listTasks(userId: string, status?: TaskStatus) {
  return prisma.task.findMany({
    where: { userId, ...(status ? { status } : {}) },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      title: true,
      description: true,
      status: true,
      createdAt: true,
      updatedAt: true
    }
  });
}

export async function getTask(userId: string, taskId: string) {
  const task = await prisma.task.findFirst({
    where: { id: taskId, userId },
    select: {
      id: true,
      title: true,
      description: true,
      status: true,
      createdAt: true,
      updatedAt: true
    }
  });
  if (!task) throw new ApiError(404, "TASK_NOT_FOUND", "Task not found");
  return task;
}

export async function updateTask(
  userId: string,
  taskId: string,
  data: { title?: string; description?: string; status?: TaskStatus }
) {
  const result = await prisma.task.updateMany({
    where: { id: taskId, userId },
    data
  });
  if (result.count === 0) throw new ApiError(404, "TASK_NOT_FOUND", "Task not found");
  return getTask(userId, taskId);
}

export async function deleteTask(userId: string, taskId: string) {
  const result = await prisma.task.deleteMany({ where: { id: taskId, userId } });
  if (result.count === 0) throw new ApiError(404, "TASK_NOT_FOUND", "Task not found");
}
