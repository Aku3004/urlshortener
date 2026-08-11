import { Queue } from "bullmq";

const cleanupQueue = new Queue(
  "expired-url-cleanup",
  {
    connection: {
      url: process.env.REDIS_URL,
    },
  }
);

export default cleanupQueue;