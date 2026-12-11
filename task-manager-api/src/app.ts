import express from "express";
import cors from "cors";
import { config } from "./config/env";
import { authRouter } from "./routes/auth";
import { tasksRouter } from "./routes/tasks";
import { healthRouter } from "./routes/health";
import { errorMiddleware } from "./middleware/error";

export const app = express();
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || config.webOrigins.includes(origin)) {
      callback(null, true);
      return;
    }
    callback(new Error("Origin is not allowed by CORS"));
  }
}));
app.use(express.json({ limit: "1mb" }));
app.use("/health", healthRouter);
app.use("/auth", authRouter);
app.use("/tasks", tasksRouter);
app.use(errorMiddleware);
