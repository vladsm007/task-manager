import express from "express";
import cors from "cors";
import { config } from "./config/env";
import { authRouter } from "./routes/auth";
import { tasksRouter } from "./routes/tasks";
import { healthRouter } from "./routes/health";
import { ApiError, errorMiddleware } from "./middleware/error";

export const app = express();
app.set("trust proxy", 1);
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || config.webOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new ApiError(403, "CORS_ORIGIN_DENIED", "Origin is not allowed"));
    }
  })
);
app.use(express.json({ limit: "1mb" }));
app.use("/health", healthRouter);
app.use("/auth", authRouter);
app.use("/tasks", tasksRouter);
app.use(errorMiddleware);
