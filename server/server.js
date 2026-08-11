import dotenv from "dotenv";
import mongoose from "mongoose";
import scheduleCleanup from "./src/job/cleanup.scheduler.js";
import "./src/workers/cleanup.worker.js";
import cleanupWorker from "./src/workers/cleanup.worker.js";
import app from "./app.js";
import connectDB from "./src/config/db.js";

import redisClient, {
  connectRedis,
} from "./src/config/redis.js";

import logger from "./src/config/logger.js";

import clickWorker from "./src/workers/click.worker.js";

dotenv.config();

const PORT = process.env.PORT || 5000;

let server;

const gracefulShutdown = async (signal) => {
  logger.info(
    { signal },
    "Graceful shutdown started"
  );

  try {
    // 1. Stop accepting new HTTP requests
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
          } else {
            resolve();
          }
        });
      });

      logger.info("HTTP server closed");
    }

    // 2. Stop BullMQ worker
    await clickWorker.close();

    logger.info("BullMQ worker closed");

    // 3. Close Redis
    if (redisClient.isOpen) {
      await redisClient.quit();

      logger.info("Redis connection closed");
    }

    // 4. Close MongoDB
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();

      logger.info("MongoDB connection closed");
    }

    logger.info("Graceful shutdown completed");

    await cleanupWorker.close();

   logger.info("Cleanup worker closed");

    process.exit(0);
  } catch (error) {
    logger.error(
      { error },
      "Error during graceful shutdown"
    );

    process.exit(1);
  }
};

const startServer = async () => {
  try {
    await connectDB();
    await connectRedis();
    await scheduleCleanup();

    server = app.listen(PORT, () => {
      logger.info(
        { port: PORT },
        "Server started successfully"
      );
    });
  } catch (error) {
    logger.error(
      { error },
      "Failed to start server"
    );

    process.exit(1);
  }
};

process.on("SIGTERM", () => {
  gracefulShutdown("SIGTERM");
});

process.on("SIGINT", () => {
  gracefulShutdown("SIGINT");
});

startServer();