import mongoose from "mongoose";
import { env, requireEnv } from "@/config/env";

/**
 * MongoDB connection with caching.
 *
 * Next.js can reload code many times in development, and serverless hosting
 * starts new instances often. Without caching we would open a new database
 * connection on every request. We store the connection on "globalThis"
 * so it is reused.
 *
 * Usage (inside an API route or server action):
 *   import { connectDB } from "@/lib/db/connect";
 *   await connectDB();
 */
const cache = globalThis.__mongooseCache || (globalThis.__mongooseCache = { conn: null, promise: null });

export async function connectDB() {
  // Already connected? Reuse it.
  if (cache.conn) return cache.conn;

  if (!cache.promise) {
    const uri = requireEnv("MONGODB_URI");
    cache.promise = mongoose
      .connect(uri, {
        dbName: env.mongoDbName,
        bufferCommands: false,
        serverSelectionTimeoutMS: 5000, // fail fast if the database is unreachable
      })
      .then((m) => m);
  }

  try {
    cache.conn = await cache.promise;
  } catch (error) {
    cache.promise = null; // allow a retry on the next request
    throw error;
  }
  return cache.conn;
}
