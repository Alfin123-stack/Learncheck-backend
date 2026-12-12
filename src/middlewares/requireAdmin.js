import { timingSafeEqual } from "node:crypto";
import { env } from "../config/env.js";

const safeEqual = (a, b) => {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
};

export default function requireAdmin(req, res, next) {
  if (!env.adminApiKey) {
    return res.status(403).json({
      success: false,
      status: "error",
      message: "Endpoint admin dinonaktifkan (ADMIN_API_KEY belum diset).",
    });
  }

  const provided = String(req.get("x-admin-key") || "");
  if (!safeEqual(provided, env.adminApiKey)) {
    return res.status(401).json({
      success: false,
      status: "error",
      message: "Unauthorized",
    });
  }

  return next();
}
