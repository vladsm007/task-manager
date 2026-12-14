import { z } from "zod";

export const createTaskSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().max(1000).optional()
});

export const updateTaskSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    description: z.string().max(1000).optional(),
    status: z.enum(["PENDING", "IN_PROGRESS", "COMPLETED"]).optional()
  })
  .refine((value) => Object.keys(value).length > 0, "At least one field is required");

export const taskParamsSchema = z.object({
  taskId: z.string().uuid()
});

export const taskQuerySchema = z.object({
  status: z.enum(["PENDING", "IN_PROGRESS", "COMPLETED"]).optional()
});
