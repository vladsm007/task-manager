import { Router } from "express";
import { authMiddleware } from "../middleware/auth";
import { validateBody, validateParams, validateQuery } from "../middleware/validate";
import {
  createTaskSchema,
  updateTaskSchema,
  taskParamsSchema,
  taskQuerySchema
} from "../validation/tasks";
import { createTask, deleteTask, getTask, listTasks, updateTask } from "../services/task.service";
import { TaskStatus } from "@prisma/client";

export const tasksRouter = Router();
tasksRouter.use(authMiddleware);

tasksRouter.get("/", validateQuery(taskQuerySchema), async (req, res, next) => {
  try {
    res.json(await listTasks(req.userId!, req.query.status as TaskStatus | undefined));
  } catch (error) {
    next(error);
  }
});

tasksRouter.post("/", validateBody(createTaskSchema), async (req, res, next) => {
  try {
    res.status(201).json(await createTask(req.userId!, req.body.title, req.body.description));
  } catch (error) {
    next(error);
  }
});

tasksRouter.get("/:taskId", validateParams(taskParamsSchema), async (req, res, next) => {
  try {
    res.json(await getTask(req.userId!, String(req.params.taskId)));
  } catch (error) {
    next(error);
  }
});

tasksRouter.patch(
  "/:taskId",
  validateParams(taskParamsSchema),
  validateBody(updateTaskSchema),
  async (req, res, next) => {
    try {
      res.json(await updateTask(req.userId!, String(req.params.taskId), req.body));
    } catch (error) {
      next(error);
    }
  }
);

tasksRouter.delete("/:taskId", validateParams(taskParamsSchema), async (req, res, next) => {
  try {
    await deleteTask(req.userId!, String(req.params.taskId));
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});
