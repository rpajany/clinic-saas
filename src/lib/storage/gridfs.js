import mongoose from "mongoose";
import { Readable } from "node:stream";
import { isSafeKey } from "@/lib/storage/file-type";

/**
 * Storage driver "gridfs": files are kept inside MongoDB (GridFS), in the same database.
 * Works on any host (including ones with no writable disk) and is included in database backups.
 * The database connection must already be open (apiRoute does that).
 */
const BUCKET_NAME = "patient_files";
const bucket = () => new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: BUCKET_NAME });

export function createGridFsDriver() {
  return {
    name: "gridfs",
    async put(key, buffer) {
      if (!isSafeKey(key)) throw new Error("Unsafe storage key.");
      await new Promise((resolve, reject) => {
        const upload = bucket().openUploadStream(key);
        upload.on("error", reject);
        upload.on("finish", resolve);
        upload.end(buffer);
      });
    },
    async getStream(key) {
      if (!isSafeKey(key)) throw new Error("Unsafe storage key.");
      const files = await bucket().find({ filename: key }).limit(1).toArray();
      if (files.length === 0) throw new Error("File not found in storage.");
      return Readable.toWeb(bucket().openDownloadStream(files[0]._id));
    },
    async remove(key) {
      if (!isSafeKey(key)) throw new Error("Unsafe storage key.");
      const b = bucket();
      const files = await b.find({ filename: key }).toArray();
      for (const file of files) await b.delete(file._id);
    },
  };
}
