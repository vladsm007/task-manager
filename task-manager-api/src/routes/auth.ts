import { Router } from "express";
import { authMiddleware } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import { loginSchema, refreshSchema, registerSchema } from "../validation/auth";
import { login, register } from "../services/auth.service";
import { logoutCurrentSession, refreshSession } from "../services/auth-session.service";
import { loginRateLimit } from "../middleware/rate-limit";

export const authRouter = Router();

authRouter.post("/register", validateBody(registerSchema), async (req, res, next) => {
  try {
    res.status(201).json(await register(req.body.email, req.body.password));
  } catch (error) {
    next(error);
  }
});

authRouter.post("/login", loginRateLimit, validateBody(loginSchema), async (req, res, next) => {
  try {
    res.json(await login(req.body.email, req.body.password));
  } catch (error) {
    next(error);
  }
});

authRouter.post("/refresh", validateBody(refreshSchema), async (req, res, next) => {
  try {
    res.json(await refreshSession(req.body.refreshToken));
  } catch (error) {
    next(error);
  }
});

authRouter.post("/logout", authMiddleware, async (req, res, next) => {
  try {
    await logoutCurrentSession(req.userId!, req.sessionId);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});
