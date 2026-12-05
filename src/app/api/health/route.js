import { ok } from "@/lib/api-response";
import { connectDB } from "@/lib/db/connect";
import { env } from "@/config/env";
import { APP_VERSION } from "@/config/version";

// Always run on request (never cache a health check).
export const dynamic = "force-dynamic";

/**
 * GET /api/health
 * Use it to confirm the app is running and the database is reachable.
 * Hosting platforms and Docker can also call it as a "health check".
 */
export async function GET() {
  let database = "not_configured";

  if (env.mongoUri) {
    try {
      const mongoose = await connectDB();
      database = mongoose.connection.readyState === 1 ? "connected" : "disconnected";
    } catch {
      database = "error";
    }
  }

  const body = {
    status: database === "error" ? "degraded" : "ok",
    version: APP_VERSION,
    mode: env.deploymentMode,
    database,
    time: new Date().toISOString(),
  };

  // Same JSON format as other routes; 503 tells monitors something is wrong.
  const response = ok(body, database === "error" ? 503 : 200);
  return response;
}
