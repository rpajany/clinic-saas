import { env } from "@/config/env";
import { createGridFsDriver } from "@/lib/storage/gridfs";
import { createLocalDriver } from "@/lib/storage/local";

/**
 * The storage layer. The rest of the app only calls these three functions:
 *   await storage.put(key, buffer)    save a file
 *   await storage.getStream(key)      read a file (a web stream)
 *   await storage.remove(key)         delete a file
 * Which driver does the work is chosen by STORAGE_DRIVER in .env.
 * To add another one later (for example S3), write a driver with the same three functions.
 */
export function getStorage() {
  const wanted = env.storageDriver;
  const cached = globalThis.__storage;
  if (cached && cached.name === wanted) return cached;

  const driver = wanted === "local" ? createLocalDriver(env.storageLocalDir) : createGridFsDriver();
  globalThis.__storage = driver;
  return driver;
}
