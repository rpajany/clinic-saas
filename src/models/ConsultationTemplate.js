import mongoose from "mongoose";
import tenantPlugin from "@/lib/db/tenant-plugin";
import { TEMPLATE_FIELD_TYPES } from "@/config/consultation-options";

/**
 * ConsultationTemplate = a specialty form: extra fields shown on the consultation screen.
 * Every clinic starts with a standard set (src/lib/consultations/templates.js) and can edit them
 * or add its own. Templates are switched off rather than deleted.
 */
const TemplateSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    specialty: { type: String, trim: true, maxlength: 60, default: "" },
    description: { type: String, trim: true, maxlength: 200, default: "" },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 100 },
    fields: [
      {
        _id: false,
        key: { type: String, required: true },
        label: { type: String, required: true },
        type: { type: String, enum: TEMPLATE_FIELD_TYPES.map((t) => t.value), required: true },
        unit: { type: String, default: "" },
        options: [String],
      },
    ],
  },
  { timestamps: true }
);

TemplateSchema.plugin(tenantPlugin);
TemplateSchema.index({ clinicId: 1, name: 1 }, { unique: true });

export default mongoose.models.ConsultationTemplate || mongoose.model("ConsultationTemplate", TemplateSchema);
