import { env } from "./config/env.js";
import app from "./app.js";

const server = app.listen(env.port, () => {
  console.log(`Server is running at http://localhost:${env.port}`);
});

server.on("error", (err) => {
  console.error("Server failed to start:", err.message);

  if (err.code === "EADDRINUSE") {
    console.error(`Port ${env.port} is already in use.`);
  }

  process.exit(1);
});

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled Rejection:", reason);
});

process.on("uncaughtException", (err) => {
  console.error("Uncaught Exception:", err);
  process.exit(1);
});
