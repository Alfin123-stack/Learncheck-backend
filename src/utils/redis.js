import { Redis } from "@upstash/redis";

export const redis = Redis.fromEnv();

/** Menjalankan operasi Redis tanpa menjatuhkan request jika Redis bermasalah. */
export const safeRedis = async (fn, fallback = null) => {
  try {
    return await fn(redis);
  } catch (err) {
    console.warn("Redis error:", err.message);
    return fallback;
  }
};
