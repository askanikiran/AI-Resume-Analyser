import mongoose from "mongoose";

import { env } from "./env";

async function connectDatabase(): Promise<void> {
  if (!env.MONGODB_URI) {
    if (env.NODE_ENV === "production") {
      throw new Error("MongoDB URI is required.");
    }

    console.warn(
      "MongoDB is not configured. Running without database."
    );

    return;
  }

  await mongoose.connect(env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
  });

  console.log("MongoDB connected successfully.");
}

async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}

export { connectDatabase, disconnectDatabase };