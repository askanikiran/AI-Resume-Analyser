import path from "node:path";
import analysisRoutes from "./routes/analyses";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import { rateLimit } from "express-rate-limit";

import { env } from "./config/env";
import authRoutes from "./routes/auth";

import {
  notFound,
  errorHandler,
} from "./middleware/errorHandler";

const app = express();

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 200,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

app.disable("x-powered-by");

if (process.env.RENDER === "true") app.set("trust proxy", 1);
app.use(helmet());

app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json({ limit: "1mb" }));

app.use(
  express.urlencoded({
    extended: false,
    limit: "1mb",
  })
);

app.use(cookieParser());

// Session polling has its own limit. Keep the aggregate cap on other requests.
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (req.method === "GET" && ["/auth/me", "/health"].includes(req.path)) return next();
  return apiLimiter(req, res, next);
});
app.use("/api/auth", authRoutes);
app.use("/api/analyses", analysisRoutes);

app.get("/api/health", (_req, res) => {
  const connected =
    mongoose.connection.readyState === 1;

  res.status(connected ? 200 : 503).json({
    success: connected,
    service: "ResumeAI API",
    version: "1.0.0",
    status: connected ? "running" : "unavailable",
    database: connected ? "connected" : "disconnected",
    timestamp: new Date().toISOString(),
  });
});

if (env.NODE_ENV === "production") {
  const frontend = path.resolve(__dirname, "../../frontend/dist");
  app.use(express.static(frontend));
  app.get(["/", "/verify-email", "/reset-password","/dashboard","/analyse","/reports","/reports/:id","/reports/:id/review","/about","/faq","/profile","/settings"], (_req, res) => {
    res.sendFile(path.join(frontend, "index.html"));
  });
} else {
  app.get("/", (_req, res) => res.json({ success: true, message: "ResumeAI API" }));
}
app.use(notFound);
app.use(errorHandler);

export default app;