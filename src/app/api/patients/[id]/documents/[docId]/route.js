import { ok } from "@/lib/api-response";
import { apiRoute, ApiError, parseObjectId } from "@/lib/api-handler";
import { INLINE_TYPES } from "@/lib/storage/file-type";
import { getStorage } from "@/lib/storage";
import { scopeToClinic } from "@/lib/tenant/scope";
import PatientDocument from "@/models/PatientDocument";

export const dynamic = "force-dynamic";

// Finds a document that belongs to this patient AND this clinic.
async function findDocument(user, params) {
  const patientId = parseObjectId(params.id, "patient id");
  const docId = parseObjectId(params.docId, "document id");
  const doc = await PatientDocument.findOne(scopeToClinic(user, { _id: docId, patientId }));
  if (!doc) throw new ApiError("Document not found.", 404);
  return doc;
}

/**
 * GET /api/patients/:id/documents/:docId          download
 * GET /api/patients/:id/documents/:docId?inline=1 open in the browser (PDF and images only)
 * Files are never public. Only a signed-in user with access to the patient can read them.
 */
export const GET = apiRoute(async ({ request, user, params }) => {
  const doc = await findDocument(user, params);

  let stream;
  try {
    stream = await getStorage().getStream(doc.storageKey);
  } catch {
    throw new ApiError("The file could not be found in storage.", 404);
  }

  const inline = new URL(request.url).searchParams.get("inline") === "1" && INLINE_TYPES.has(doc.contentType);
  return new Response(stream, {
    headers: {
      "Content-Type": doc.contentType,
      "Content-Length": String(doc.size),
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(doc.fileName)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}, { permission: "patients:view" });

// DELETE /api/patients/:id/documents/:docId  - remove the file and its record.
export const DELETE = apiRoute(async ({ user, params }) => {
  const doc = await findDocument(user, params);
  await getStorage().remove(doc.storageKey);
  await doc.deleteOne();
  return ok({ deleted: true });
}, { permission: "patients:update" });
