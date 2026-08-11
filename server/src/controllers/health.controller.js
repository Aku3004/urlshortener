import mongoose from "mongoose";
import redisClient from "../config/redis.js";

const healthCheck = async (req, res) => {
  const mongoHealthy =
    mongoose.connection.readyState === 1;

  const redisHealthy =
    redisClient.isReady;

  const isHealthy =
    mongoHealthy && redisHealthy;

  return res.status(
    isHealthy ? 200 : 503
  ).json({
    success: isHealthy,
    status: isHealthy
      ? "healthy"
      : "unhealthy",

    services: {
      mongodb: mongoHealthy
        ? "connected"
        : "disconnected",

      redis: redisHealthy
        ? "connected"
        : "disconnected",
    },
  });
};

export default healthCheck;