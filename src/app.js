import express from "express";
import helmet from "helmet";
import cors from "cors";
import { readFileSync } from "node:fs";
import swaggerUi from "swagger-ui-express";

import { env } from "./config/env.js";
import quizRoutes from "./routes/quizRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import contentRoutes from "./routes/contentRoutes.js";
import errorHandler from "./middlewares/errorHandler.js";
import { HttpError } from "./utils/httpError.js";
import { isOriginAllowed } from "./utils/origin.js";

const swaggerDocument = JSON.parse(
  readFileSync(new URL("./apidocs.json", import.meta.url), "utf-8")
);

const app = express();

// Di belakang proxy Vercel, agar req.ip berisi IP klien (dipakai rate limit).
app.set("trust proxy", 1);

app.use(
  cors((req, callback) => {
    const allowed = isOriginAllowed({
      origin: req.get("origin"),
      host: req.get("host"),
      allowed: env.allowedOrigins,
    });

    if (!allowed) {
      return callback(new HttpError(403, "Origin tidak diizinkan oleh CORS"));
    }

    return callback(null, {
      origin: true,
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", "x-admin-key"],
    });
  })
);

app.use(helmet({ crossOriginResourcePolicy: false, crossOriginEmbedderPolicy: false }));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok", message: "Server running normally" });
});

app.use("/api", quizRoutes);
app.use("/api", contentRoutes);
app.use("/api/users", userRoutes);

app.use(["/api-docs", "/api/docs"], swaggerUi.serve, swaggerUi.setup(swaggerDocument));

app.use((req, res) => {
  res.status(404).json({
    success: false,
    status: "error",
    message: `Route ${req.originalUrl} not found`,
  });
});

app.use(errorHandler);

export default app;
