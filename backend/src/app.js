import "dotenv/config";
import express from "express";
import { createServer } from "node:http";
import mongoose from "mongoose";
import { connectToSocket } from "./controllers/SocketManger.js";
import cors from "cors";
import router from "./routes/user.routes.js";

const app = express();
const server = createServer(app);

const origin = process.env.FRONTEND_URL?.trim().replace(/\/+$/, "");
app.use(cors({ origin: origin || true, methods: ["GET", "POST", "OPTIONS"] }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const ready = () => mongoose.connection.readyState === 1;
app.get("/", (_req, res) => {
  res.status(ready() ? 200 : 503).json({
    service: "MeetUp backend",
    status: ready() ? "ok" : "database unavailable",
    timestamp: new Date().toISOString(),
  });
});
app.use(
  "/api/v1/users",
  (_req, res, next) => {
    if (ready()) return next();
    res
      .set("Retry-After", "15")
      .status(503)
      .json({
        message:
          "MeetUp cannot connect to its database. Please try again shortly.",
      });
  },
  router,
);

// Last-resort error handler — keeps us from crashing on unhandled rejections
// and gives the client a structured 500 response.
app.use((err, _req, res, _next) => {
  if (err.statusCode >= 400 && err.statusCode < 500)
    return res
      .status(err.statusCode)
      .json({ message: err.type ? "Invalid request" : err.message });
  console.error("Unhandled error:", err.name);
  res.status(500).json({ message: "Internal server error" });
});

async function connectDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("MONGODB_URI is missing");
    return;
  }
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    console.log("MongoDB connected");
  } catch (error) {
    // Connection strings and driver messages can contain private data.
    console.error(
      "MongoDB unavailable; retrying in 15s",
      error.name,
      error.code,
      error.syscall,
    );
    setTimeout(connectDatabase, 15000);
  }
}

connectToSocket(server);
server.listen(Number(process.env.PORT || 3000), () => {
  console.log("Server listening on port", server.address().port);
  connectDatabase();
});
