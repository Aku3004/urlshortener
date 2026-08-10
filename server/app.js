import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import urlRoutes from "./src/routes/url.routes.js";
import {
  redirectToOriginalUrl,
} from "./src/controllers/url.controller.js";

const app = express();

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
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "URL Shortener API is running",
  });
});

app.use("/api/urls", urlRoutes);
app.get("/:shortCode", redirectToOriginalUrl);

export default app;