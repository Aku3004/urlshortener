import { createClient } from "redis";
import logger from "../config/logger.js"

const redisClient = createClient({
  url: process.env.REDIS_URL,
});

redisClient.on("error", (error) => {
  logger.error(
    { error },
    "Redis Client Error"
  );
});

redisClient.on("connect", () => {
  logger.info("Redis connecting...");
});


redisClient.on("ready", () => {
  logger.info("Redis connected");
});

redisClient.on("reconnecting", () => {
  logger.warn("Redis reconnecting...");
});

export const connectRedis = async () => {
  if (!redisClient.isOpen) {
    await redisClient.connect();
  }
};

export default redisClient;