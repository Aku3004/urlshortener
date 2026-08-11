import cleanupQueue from "../queue/cleanup.queue.js";
import logger from "../config/logger.js";

const scheduleCleanup = async () => {
  await cleanupQueue.upsertJobScheduler(
    "expired-url-cleanup-scheduler",
    {
      every: 10 * 1000,
    },
    {
      name: "cleanup-expired-urls",
      data: {},
      opts: {
        removeOnComplete: true,
        removeOnFail: false,
      },
    }
  );

  logger.info(
    "Expired URL cleanup scheduler started"
  );
};

export default scheduleCleanup;