import express from "express";

import {
  getUserUrls,
  getUserUrlByIdController,
  deleteUserUrlController,
  getUrlAnalyticsController,
  createShortUrlController
} from "../controllers/url.controller.js";
import {
  createUrlLimiter,
} from "../middleware/rateLimit.middleware.js";
import authMiddleware from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";
import { createUrlSchema } from "../validation/url.validation.js";

const router = express.Router();
router.post(
  "/",
  authMiddleware,
  createUrlLimiter,
  validate(createUrlSchema),
  createShortUrlController
);

router.get(
  "/",
  authMiddleware,
  getUserUrls
);

router.get(
  "/:id",
  authMiddleware,
  getUserUrlByIdController
);

router.delete(
  "/:id",
  authMiddleware,
  deleteUserUrlController
);
router.get(
  "/:id/analytics",
  authMiddleware,
  getUrlAnalyticsController
);

export default router;