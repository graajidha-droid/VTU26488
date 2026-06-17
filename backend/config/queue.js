const { Queue, Worker } = require("bullmq");
const { checkConnection } = require("./redis");

let notificationQueue = null;
let useRedisQueue = false;

// Mock in-memory queue fallback for BullMQ
class InMemoryQueue {
  constructor(name) {
    this.name = name;
    this.jobs = [];
    this.workers = [];
  }

  async add(name, data) {
    const job = {
      id: Math.random().toString(36).substring(7),
      name,
      data,
      attempts: 0,
      maxAttempts: 3,
    };
    this.jobs.push(job);
    
    // Trigger workers asynchronously
    setTimeout(() => this._processNextJob(), 100);
    return job;
  }

  registerWorker(processFn) {
    this.workers.push(processFn);
  }

  async _processNextJob() {
    if (this.jobs.length === 0 || this.workers.length === 0) return;
    const job = this.jobs.shift();
    const worker = this.workers[0];

    try {
      console.log(`InMemoryQueue: Processing job ${job.id} (${job.name})`);
      await worker(job);
      console.log(`InMemoryQueue: Successfully processed job ${job.id}`);
    } catch (err) {
      job.attempts++;
      console.error(`InMemoryQueue: Error processing job ${job.id} (Attempt ${job.attempts}/${job.maxAttempts}):`, err.message);
      if (job.attempts < job.maxAttempts) {
        // Re-queue for retry with backoff
        this.jobs.push(job);
        console.log(`InMemoryQueue: Re-queued job ${job.id} for retry.`);
      } else {
        console.error(`InMemoryQueue: Job ${job.id} failed permanently after max attempts.`);
      }
    }
  }
}

const initializeQueue = () => {
  const isRedisAvailable = checkConnection();

  if (isRedisAvailable && process.env.REDIS_URL) {
    console.log("Queue: Initializing BullMQ with Redis connection...");
    // Connect to Redis for BullMQ
    const connection = {
      url: process.env.REDIS_URL,
    };
    notificationQueue = new Queue("notification-jobs", { connection });
    useRedisQueue = true;
  } else {
    console.log("Queue: Redis not available. Falling back to In-Memory asynchronous worker queue...");
    notificationQueue = new InMemoryQueue("notification-jobs");
    useRedisQueue = false;
  }
  return notificationQueue;
};

module.exports = {
  initializeQueue,
  getQueue: () => notificationQueue,
  isUsingRedisQueue: () => useRedisQueue,
};
