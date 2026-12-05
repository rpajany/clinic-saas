import { Schema } from "mongoose";

/**
 * Multi-tenant / multi-branch helper (a "Mongoose plugin").
 *
 * Every business record (patient, appointment, invoice...) belongs to ONE clinic
 * (the "tenant") and usually to ONE branch of that clinic. This plugin adds
 * those fields so every model is built the same way.
 *
 * How to use it in a model:
 *   import tenantPlugin from "@/lib/db/tenant-plugin";
 *   PatientSchema.plugin(tenantPlugin, { branchScoped: true });
 *
 * Options:
 *   branchScoped   -> also add a "branchId" field.
 *   clinicRequired -> default true. Set false only for the User model, because
 *                     the Super Admin does not belong to any clinic.
 *
 * Then ALWAYS query through the helper so one clinic can never see another's data:
 *   await Patient.forClinic(clinicId, { name: /ali/i });
 */
export default function tenantPlugin(schema, options = {}) {
  const clinicRequired = options.clinicRequired !== false;

  schema.add({
    clinicId: { type: Schema.Types.ObjectId, ref: "Clinic", required: clinicRequired, index: true },
  });

  if (options.branchScoped) {
    schema.add({
      branchId: { type: Schema.Types.ObjectId, ref: "Branch", index: true },
    });
  }

  // Safe finder: the clinicId filter is always applied.
  // The clinicId is placed LAST so a caller can never override it by accident.
  schema.statics.forClinic = function (clinicId, filter = {}) {
    if (!clinicId) throw new Error("forClinic() needs a clinicId.");
    return this.find({ ...filter, clinicId });
  };
}
