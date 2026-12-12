import { redis } from "../utils/redis.js";

/**
 * Penghitung kuota berbasis Redis. Fail-open: bila Redis bermasalah, permintaan
 * diteruskan (batas laju per IP tetap berlaku di middleware).
 */
export const hit = async (key, limit, ttlSec) => {
  try {
    const count = await redis.incr(key);
    if (count === 1) await redis.expire(key, ttlSec);
    return { ok: count <= limit, count };
  } catch (err) {
    console.warn("Kuota dilewati:", err.message);
    return { ok: true, count: 0 };
  }
};

export const dayStamp = (now = new Date()) => now.toISOString().slice(0, 10);
