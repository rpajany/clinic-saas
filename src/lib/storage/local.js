import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { isSafeKey } from "@/lib/storage/file-type";

/**
 * Storage driver "local": files live in a folder on this server's disk.
 * The folder must be writable and must survive restarts (use a volume in Docker).
 */
export function createLocalDriver(baseDir) {
  const root = path.resolve(baseDir);

  function fullPath(key) {
    if (!isSafeKey(key)) throw new Error("Unsafe storage key.");
    const target = path.join(root, key);
    if (!target.startsWith(root + path.sep)) throw new Error("Unsafe storage path.");
    return target;
  }

  return {
    name: "local",
    async put(key, buffer) {
      const target = fullPath(key);
      await fs.promises.mkdir(path.dirname(target), { recursive: true });
      await fs.promises.writeFile(target, buffer, { flag: "wx" }); // "wx" = never overwrite
    },
    async getStream(key) {
      const target = fullPath(key);
      await fs.promises.access(target);
      return Readable.toWeb(fs.createReadStream(target));
    },
    async remove(key) {
      try {
        await fs.promises.unlink(fullPath(key));
      } catch (error) {
        if (error.code !== "ENOENT") throw error; // already gone is fine
      }
    },
  };
}
