import { NextResponse } from "next/server";

/**
 * Small helpers so every API route answers in the same JSON shape:
 *   success -> { success: true,  data: ... }
 *   failure -> { success: false, error: "message", ...extra }
 * "extra" lets an error carry a machine-readable code, e.g. { code: "duplicate" }.
 */
export function ok(data, status = 200) {
  return NextResponse.json({ success: true, data }, { status });
}

export function fail(message, status = 400, extra = {}) {
  return NextResponse.json({ success: false, error: message, ...extra }, { status });
}
