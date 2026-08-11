import { Queue } from "bullmq";

const clickQueue = new Queue("click-processing", {
  connection: {
    url: process.env.REDIS_URL,
  },
  defaultJobOptions: {
    removeOnComplete: true,
    removeOnFail: false,
  },
});

export default clickQueue;