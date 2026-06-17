const Redis = require("ioredis");

let redisClient;
let isRedisConnected = false;

// Mock in-memory Redis client fallback
class InMemoryCache {
  constructor() {
    this.store = {};
  }
  async get(key) {
    return this.store[key] || null;
  }
  async set(key, value, mode, duration) {
    this.store[key] = value;
    if (mode === "EX" && duration) {
      setTimeout(() => {
        delete this.store[key];
      }, duration * 1000);
    }
    return "OK";
  }
  async del(key) {
    delete this.store[key];
    return 1;
  }
  async keys(pattern) {
    const regex = new RegExp("^" + pattern.replace("*", ".*") + "$");
    return Object.keys(this.store).filter(key => regex.test(key));
  }
}

const redisUrl = process.env.REDIS_URL;

if (redisUrl) {
  try {
    console.log("Redis: Connecting to Redis server...");
    redisClient = new Redis(redisUrl, {
      maxRetriesPerRequest: 1,
      retryStrategy(times) {
        if (times > 3) {
          console.warn("Redis: Connection failed. Switching to in-memory fallback cache.");
          redisClient = new InMemoryCache();
          isRedisConnected = false;
          return null; // Stop retrying
        }
        return Math.min(times * 100, 2000);
      }
    });

    redisClient.on("connect", () => {
      console.log("Redis: Connected successfully.");
      isRedisConnected = true;
    });

    redisClient.on("error", (err) => {
      // Catch connection errors gracefully so node process doesn't exit
      if (!isRedisConnected) {
        // Switch to memory cache immediately on first error
        redisClient = new InMemoryCache();
      }
    });
  } catch (err) {
    console.warn("Redis: Error initializing connection, using in-memory cache.", err);
    redisClient = new InMemoryCache();
  }
} else {
  console.log("Redis: REDIS_URL not configured. Using in-memory cache.");
  redisClient = new InMemoryCache();
}

module.exports = {
  redisClient,
  checkConnection: () => isRedisConnected,
};
