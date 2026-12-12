import { redis } from "../utils/redis.js";

/**
 * Pembatas laju berbasis Redis (cocok untuk serverless karena state dibagi).
 * Jika Redis bermasalah, request tetap diteruskan (fail-open).
 */
export const rateLimit = ({ name, limit, windowSec }) => async (req, res, next) => {
  try {
    const key = `rl:${name}:${req.ip}`;
    const count = await redis.incr(key);
    if (count === 1) await redis.expire(key, windowSec);

    res.setHeader("X-RateLimit-Limit", String(limit));
    res.setHeader("X-RateLimit-Remaining", String(Math.max(0, limit - count)));

    if (count > limit) {
      res.setHeader("Retry-After", String(windowSec));
      return res.status(429).json({
        success: false,
        status: "error",
        message: "Terlalu banyak permintaan. Coba lagi sebentar lagi.",
      });
    }
  } catch (err) {
    console.warn("Rate limit dilewati:", err.message);
  }

  return next();
};
