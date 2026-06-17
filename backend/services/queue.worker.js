const { Worker } = require("bullmq");
const { Notification } = require("../models");
const { invalidateStudentCache } = require("./redis.service");
const { sendEmail } = require("./email.service");
const { sendPushNotification } = require("./push.service");
const { isUsingRedisQueue, getQueue } = require("../config/queue");

// Helper weights and score calculation (similar to CLI engine)
const TYPE_WEIGHTS = { Placement: 3, Result: 2, Event: 1 };
function computeScore(type, timestamp) {
  const weight = TYPE_WEIGHTS[type] || 1;
  const hoursOld = (Date.now() - new Date(timestamp).getTime()) / (1000 * 60 * 60);
  return weight * Math.exp(-0.05 * hoursOld);
}

/**
 * Core business logic for processing a single student's notification job.
 */
async function processNotificationJob(job) {
  const { studentId, type, message, email } = job.data;

  console.log(`Worker: Processing job [${job.id}] for student [${studentId}]`);

  // 1. Create notification in database (ensure idempotency if id is supplied)
  const timestamp = new Date();
  const priority_score = computeScore(type, timestamp);
  
  const [notification, created] = await Notification.findOrCreate({
    where: {
      student_id: studentId,
      type,
      message,
      timestamp,
    },
    defaults: {
      priority_score,
      is_read: false,
    }
  });

  if (created) {
    console.log(`Worker: Saved notification to database | ID: ${notification.id}`);
  }

  // 2. Invalidate student's cache
  await invalidateStudentCache(studentId);

  // 3. Dispatch Push Notification
  try {
    await sendPushNotification({
      studentId,
      title: `New ${type} Update`,
      message,
    });
  } catch (err) {
    console.error(`Worker: Push Notification failed for student [${studentId}]`, err.message);
    // Soft error: don't fail the whole job just for push notifications
  }

  // 4. Dispatch Email (Hard requirement - throw on failure to trigger queue retry)
  if (email) {
    await sendEmail({
      to: email,
      subject: `[Campus Portal] New ${type} Alert`,
      body: message,
    });
  }
}

/**
 * Initialize worker processes.
 */
const startWorker = () => {
  const isRedis = isUsingRedisQueue();

  if (isRedis) {
    console.log("Worker: Starting BullMQ worker...");
    const connection = {
      url: process.env.REDIS_URL,
    };
    
    const worker = new Worker("notification-jobs", processNotificationJob, {
      connection,
      concurrency: 5, // Process up to 5 jobs concurrently
      limiter: {
        max: 10,
        duration: 1000, // Limit to 10 jobs per second to prevent SMTP rate limits
      },
    });

    worker.on("completed", (job) => {
      console.log(`Worker: Job [${job.id}] completed successfully.`);
    });

    worker.on("failed", (job, err) => {
      console.error(`Worker: Job [${job.id}] failed: ${err.message}`);
    });
  } else {
    console.log("Worker: Registering process handler in In-Memory Queue worker...");
    const queue = getQueue();
    queue.registerWorker(processNotificationJob);
  }
};

module.exports = {
  startWorker,
};
