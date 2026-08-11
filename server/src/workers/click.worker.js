import { Worker } from "bullmq";
import logger from "../config/logger.js";

import recordClick from "../services/click.service.js";
import { recordUrlClick } from "../services/url.service.js";

const clickWorker = new Worker(
  "click-processing",
  async (job) => {
    logger.info(
      {
        jobId: job.id,
        jobName: job.name,
      },
      "Processing click job"
    );

    const {
      urlId,
      ipAddress,
      userAgent,
      referrer,
    } = job.data;

    await recordClick({
      urlId,
      ipAddress,
      userAgent,
      referrer,
    });

    await recordUrlClick(urlId);

    logger.info(
      {
        jobId: job.id,
        urlId,
      },
      "Click job completed"
    );
  },
  {
    connection: {
      url: process.env.REDIS_URL,
    },
  }
);

clickWorker.on("completed", (job) => {
  logger.info(
    {
      jobId: job.id,
      jobName: job.name,
    },
    "Job completed"
  );
});

clickWorker.on("failed", (job, error) => {
  logger.error(
    {
      jobId: job?.id,
      jobName: job?.name,
      attempts: job?.attemptsMade,
      error,
    },
    "Job failed"
  );
});

export default clickWorker;