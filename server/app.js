import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import errorMiddleware from "./src/middleware/error.middleware.js";
import urlRoutes from "./src/routes/url.routes.js";
import {
  redirectToOriginalUrl,
} from "./src/controllers/url.controller.js";
import authRoutes from "./src/routes/auth.routes.js";
import {
  redirectLimiter,
} from "./src/middleware/ratelimit.middleware.js";
import pinoHttp from "pino-http";
import logger from "./src/config/logger.js";
import healthCheck from "./src/controllers/health.controller.js";

const app = express();



app.use(
  pinoHttp({
    logger,
  })
);



// Middleware
app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Health check
app.get("/api/health", healthCheck);
app.use("/api/urls", urlRoutes);
app.get(
  "/:shortCode",
  redirectLimiter,
  redirectToOriginalUrl
);
app.use("/api/auth", authRoutes);
app.use(errorMiddleware);

export default app;