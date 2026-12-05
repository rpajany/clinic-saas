import mongoose from "mongoose";
import tenantPlugin from "@/lib/db/tenant-plugin";
import { DOCUMENT_CATEGORIES } from "@/config/patient-options";

/**
 * PatientDocument = the details of one uploaded file (report, scan, letter...).
 * The file itself is kept by the storage layer (src/lib/storage); "storageKey" points to it.
 * Files are never public: they are only served through a signed-in, permission-checked API route.
 */
const PatientDocumentSchema = new mongoose.Schema(
  {
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "Patient", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    category: { type: String, enum: DOCUMENT_CATEGORIES.map((c) => c.value), default: "other" },
    fileName: { type: String, required: true, maxlength: 120 },
    // Real type found by looking inside the file (not the type the browser claimed).
    contentType: { type: String, required: true },
    size: { type: Number, required: true },
    storageKey: { type: String, required: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

PatientDocumentSchema.plugin(tenantPlugin, { branchScoped: true });

export default mongoose.models.PatientDocument || mongoose.model("PatientDocument", PatientDocumentSchema);
