import { ok } from "@/lib/api-response";
import { apiRoute, ApiError, parseObjectId } from "@/lib/api-handler";
import { env } from "@/config/env";
import { DOCUMENT_CATEGORIES } from "@/config/patient-options";
import { buildStorageKey, resolveUpload, safeFileName } from "@/lib/storage/file-type";
import { getStorage } from "@/lib/storage";
import { scopeToClinic } from "@/lib/tenant/scope";
import { cleanText } from "@/lib/validators";
import Patient from "@/models/Patient";
import PatientDocument from "@/models/PatientDocument";

export const dynamic = "force-dynamic";

const MAX_DOCUMENTS_PER_PATIENT = 200;

/**
 * POST /api/patients/:id/documents   (multipart form: file, title?, category?)
 * Saves a report, scan or letter for the patient.
 */
export const POST = apiRoute(async ({ request, user, params }) => {
  const patientId = parseObjectId(params.id, "patient id");
  const maxBytes = env.storageMaxBytes;

  const patient = await Patient.findOne(scopeToClinic(user, { _id: patientId })).select("isActive").lean();
  if (!patient) throw new ApiError("Patient not found.", 404);
  if (!patient.isActive) throw new ApiError("This patient is archived. Restore the patient to add documents.", 409);

  // Refuse very large uploads before reading them.
  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > maxBytes + 1024 * 1024) {
    throw new ApiError(`The file is too large. The limit is ${Math.floor(maxBytes / 1024 / 1024)} MB.`, 413);
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!file || typeof file === "string" || typeof file.arrayBuffer !== "function") {
    throw new ApiError("Choose a file to upload.", 400);
  }
  if (file.size === 0) throw new ApiError("The file is empty.", 400);
  if (file.size > maxBytes) {
    throw new ApiError(`The file is too large. The limit is ${Math.floor(maxBytes / 1024 / 1024)} MB.`, 413);
  }

  const count = await PatientDocument.countDocuments(scopeToClinic(user, { patientId }));
  if (count >= MAX_DOCUMENTS_PER_PATIENT) {
    throw new ApiError(`A patient can have up to ${MAX_DOCUMENTS_PER_PATIENT} documents.`, 409);
  }

  // Look inside the file to find its real type.
  const buffer = Buffer.from(await file.arrayBuffer());
  const fileName = safeFileName(file.name);
  const resolved = resolveUpload(fileName, buffer);
  if (resolved.error) throw new ApiError(resolved.error, 415);

  const category = DOCUMENT_CATEGORIES.some((c) => c.value === form.get("category")) ? form.get("category") : "other";
  const title = cleanText(form.get("title"), 100) || fileName.replace(/\.[^.]+$/, "").slice(0, 100) || "Document";

  const storage = getStorage();
  const storageKey = buildStorageKey(user.clinicId, patientId, resolved.ext);
  await storage.put(storageKey, buffer);

  try {
    const doc = await PatientDocument.create({
      clinicId: user.clinicId,
      branchId: user.currentBranchId || undefined,
      patientId,
      title,
      category,
      fileName,
      contentType: resolved.contentType,
      size: buffer.length,
      storageKey,
      uploadedBy: user.id,
    });
    return ok({ document: { id: String(doc._id), title: doc.title } }, 201);
  } catch (error) {
    await storage.remove(storageKey).catch(() => {}); // do not leave an orphan file behind
    throw error;
  }
}, { permission: "patients:update" });
