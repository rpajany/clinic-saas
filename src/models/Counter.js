import mongoose from "mongoose";
import tenantPlugin from "@/lib/db/tenant-plugin";

/**
 * Counter = a running number per clinic (for example the last patient number used).
 * Each clinic counts on its own, so every clinic starts at P-000001.
 */
const CounterSchema = new mongoose.Schema({
  name: { type: String, required: true },
  seq: { type: Number, default: 0 },
});

CounterSchema.plugin(tenantPlugin);
CounterSchema.index({ clinicId: 1, name: 1 }, { unique: true });

export default mongoose.models.Counter || mongoose.model("Counter", CounterSchema);
