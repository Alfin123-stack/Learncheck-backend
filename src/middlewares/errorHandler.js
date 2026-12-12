import { env } from "../config/env.js";

// Express mengenali error handler hanya jika fungsi punya 4 parameter.
// eslint-disable-next-line no-unused-vars
export default function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  let status = err.status || err.statusCode || 500;
  if (err.type === "entity.parse.failed") status = 400;

  if (status >= 500) console.error("ERROR:", err);
  else console.warn(`WARN ${status}:`, err.message);

  const message =
    status === 500 && env.nodeEnv === "production"
      ? "An unexpected server error occurred."
      : err.message || "An unexpected server error occurred.";

  res.status(status).json({
    success: false,
    status: "error",
    message,
    ...(env.nodeEnv === "development" && { stack: err.stack }),
  });
}
