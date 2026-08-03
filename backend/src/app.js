import "dotenv/config";
import express from "express";
import { createServer } from "node:http";
import mongoose from "mongoose";
import { connectToSocket } from "./controllers/SocketManger.js";
import cors from "cors";
import router from "./routes/user.routes.js";

import dns from "dns";
// Some corporate networks hijack DNS and break SRV-record lookups for
// MongoDB Atlas. Pinning to public resolvers keeps `mongoose.connect` from
// hanging on a flaky lookup.
dns.setServers(["1.1.1.1", "8.8.8.8"]);

const app = express();
const server = createServer(app);

// Mount CORS once, with permissive defaults that match the local dev setup.
// Tighten `origin` for production deployments.
app.use(
    cors({
        origin: true,
        credentials: true,
        methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request log so we can see each API hit during development.
app.use((req, _res, next) => {
    console.log(`${new Date().toISOString()} ${req.method} ${req.url}`);
    next();
});

app.use("/api/v1/users", router);

app.get("/", (_req, res) => {
    res.json({
        status: "ok",
        service: "MeetUp backend",
        timestamp: new Date().toISOString(),
    });
});

app.set("port", process.env.PORT || 3000);

// Last-resort error handler — keeps us from crashing on unhandled rejections
// and gives the client a structured 500 response.
app.use((err, _req, res, _next) => {
    console.error("Unhandled error:", err);
    res.status(500).json({ message: "Internal server error" });
});

const start = async () => {
    const mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) {
        throw new Error("MONGODB_URI is not set. Add it to your .env file before starting the server.");
    }

    const connectionDB = await mongoose.connect(mongoUri);
    console.log(`MongoDB Connected: ${connectionDB.connection.host}`);

    // Wire up the socket server *after* the http server exists, so the
    // WebRTC signalling channel shares the same port as the REST API.
    connectToSocket(server);

    server.listen(app.get("port"), () => {
        console.log(`Server running on port ${app.get("port")}`);
    });
};

start().catch((err) => {
    console.error("Failed to start server:", err);
    process.exit(1);
});
