import { Worker } from "bullmq";

import Url from "../models/Url.js";
import { deleteCache } from "../services/cache.service.js";
import logger from "../config/logger.js";

const cleanupWorker = new Worker(
  "expired-url-cleanup",
  async (job) => {
    logger.info(
      { jobId: job.id },
      "Starting expired URL cleanup"
    );

    const expiredUrls = await Url.find({
      expiresAt: {
        $ne: null,
        $lte: new Date(),
      },
    }).select("_id shortCode");

    logger.info(
      {
        jobId: job.id,
        count: expiredUrls.length,
      },
      "Expired URLs found"
    );

    for (const url of expiredUrls) {
      await Url.deleteOne({
        _id: url._id,
      });

      try {
        await deleteCache(
          `url:${url.shortCode}`
        );

        logger.info(
          {
            urlId: url._id,
            shortCode: url.shortCode,
          },
          "Expired URL removed"
        );
      } catch (error) {
        logger.error(
          {
            error,
            urlId: url._id,
            shortCode: url.shortCode,
          },
          "Failed to remove expired URL from Redis"
        );
      }
    }

    logger.info(
      {
        jobId: job.id,
        deletedCount: expiredUrls.length,
      },
      "Expired URL cleanup completed"
    );
  },
  {
    connection: {
      url: process.env.REDIS_URL,
    },
  }
);

cleanupWorker.on("failed", (job, error) => {
  logger.error(
    {
      jobId: job?.id,
      error,
    },
    "Expired URL cleanup job failed"
  );
});

export default cleanupWorker;