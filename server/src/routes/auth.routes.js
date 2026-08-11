import express from "express";
import {
  register,
  login,
  getCurrentUser,
  logout
} from "../controllers/auth.controller.js";
import authMiddleware from "../middleware/auth.middleware.js";
import { authLimiter } from "../middleware/rateLimit.middleware.js";
import validate from "../middleware/validate.middleware.js";
import {
  registerSchema,
  loginSchema,
} from "../validation/auth.validation.js";
const router = express.Router();

router.post(
  "/register",
  authLimiter,
  validate(registerSchema),
  register
);

router.post(
  "/login",
  authLimiter,
  validate(loginSchema),
  login
);
router.post("/logout", logout);

router.get(
  "/me",
  authMiddleware,
  getCurrentUser
);

export default router;