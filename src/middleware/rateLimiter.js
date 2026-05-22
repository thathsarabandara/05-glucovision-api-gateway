/**
 * GlucoVision API Gateway - Resilient Rate Limiter
 * 
 * Protects endpoints from abuse and brute-force.
 * Uses a Redis-based distributed counter to coordinate rate limiting across gateways.
 * Automatically falls back to a self-cleaning in-memory store if Redis is unavailable.
 */

const redis = require('redis');
const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';

let redisClient = null;
let isRedisConnected = false;

// 1. Establish Redis connection with auto-reconnections
(async () => {
  try {
    redisClient = redis.createClient({ url: REDIS_URL });

    redisClient.on('error', (err) => {
      console.warn(`[Gateway] [RateLimit] Redis Connection Error: ${err.message}`);
      isRedisConnected = false;
    });

    redisClient.on('ready', () => {
      console.log('[Gateway] [RateLimit] Redis connected. Distributed rate limiting activated.');
      isRedisConnected = true;
    });

    await redisClient.connect();
  } catch (err) {
    console.warn(`[Gateway] [RateLimit] Redis connection failed: ${err.message}. Falling back to memory-store rate limiting.`);
    redisClient = null;
    isRedisConnected = false;
  }
})();

// 2. In-Memory Store Fallback System
const memoryStore = new Map();

// Periodic memory store garbage collector (runs every 5 minutes to prevent memory leaks)
setInterval(() => {
  const now = Date.now();
  let evictedCount = 0;
  for (const [key, record] of memoryStore.entries()) {
    if (record.resetTime <= now) {
      memoryStore.delete(key);
      evictedCount++;
    }
  }
  if (evictedCount > 0) {
    console.log(`[Gateway] [RateLimit] Garbage Collector evicted ${evictedCount} expired memory-store rate limits.`);
  }
}, 5 * 60 * 1000).unref(); // .unref() ensures this timer does not block server shutdown

/**
 * Custom Rate Limiter Factory
 * @param {Object} options - Configuration options
 * @param {number} options.windowMs - Time duration of the window in ms (default: 15 mins)
 * @param {number} options.max - Max number of requests allowed in the window (default: 100)
 * @param {string} options.message - JSON error response message
 * @param {string} options.key - Custom path routing identifier
 */
const rateLimiter = (options = {}) => {
  const windowMs = options.windowMs || 15 * 60 * 1000;
  const max = options.max || 100;
  const message = options.message || 'Too many requests from this IP. Please try again later.';

  return async (req, res, next) => {
    // Generate a unique rate limit key based on client IP and service route
    const rawIp = req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    const ip = rawIp.replace(/^.*:/, ''); // Standardize IPv6 loopbacks (e.g. ::1 -> 1)
    
    const pathSegment = options.key || req.baseUrl || req.path;
    const rateLimitKey = `ratelimit:${ip}:${pathSegment}`;

    // A. Redis Mode (Distributed Counter)
    if (isRedisConnected && redisClient) {
      try {
        const count = await redisClient.incr(rateLimitKey);

        if (count === 1) {
          // First request, set expiration window
          await redisClient.expire(rateLimitKey, Math.ceil(windowMs / 1000));
        }

        const ttl = await redisClient.ttl(rateLimitKey);
        const resetTimeSeconds = Math.ceil(Date.now() / 1000) + (ttl > 0 ? ttl : 0);

        res.set({
          'X-RateLimit-Limit': max,
          'X-RateLimit-Remaining': Math.max(0, max - count),
          'X-RateLimit-Reset': resetTimeSeconds
        });

        if (count > max) {
          console.warn(`[Gateway] [RateLimit] [REDIS] Limit exceeded for IP ${ip} on route ${pathSegment} (${count}/${max})`);
          return res.status(429).json({
            status: 'fail',
            message: message
          });
        }

        return next();
      } catch (err) {
        console.warn(`[Gateway] [RateLimit] Redis query failed, switching to Memory Store fallback. Error: ${err.message}`);
        // Fall back to memory limit block below
      }
    }

    // B. In-Memory Store Fallback Mode
    const now = Date.now();
    let clientRecord = memoryStore.get(rateLimitKey);

    if (!clientRecord || clientRecord.resetTime <= now) {
      clientRecord = {
        count: 1,
        resetTime: now + windowMs
      };
      memoryStore.set(rateLimitKey, clientRecord);
    } else {
      clientRecord.count++;
    }

    const remaining = Math.max(0, max - clientRecord.count);
    const resetTimeSeconds = Math.ceil(clientRecord.resetTime / 1000);

    res.set({
      'X-RateLimit-Limit': max,
      'X-RateLimit-Remaining': remaining,
      'X-RateLimit-Reset': resetTimeSeconds
    });

    if (clientRecord.count > max) {
      console.warn(`[Gateway] [RateLimit] [MEMORY] Limit exceeded for IP ${ip} on route ${pathSegment} (${clientRecord.count}/${max})`);
      return res.status(429).json({
        status: 'fail',
        message: message
      });
    }

    return next();
  };
};

module.exports = rateLimiter;
