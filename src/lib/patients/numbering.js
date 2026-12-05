import Counter from "@/models/Counter";
import { formatPatientNumber } from "@/lib/patients/utils";

/**
 * Gives the next patient number for a clinic: P-000001, P-000002 ...
 * The database adds 1 in a single step ($inc), so two receptionists registering at the
 * same moment can never get the same number.
 */
export async function nextPatientNumber(clinicId) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const counter = await Counter.findOneAndUpdate(
        { clinicId, name: "patient" },
        { $inc: { seq: 1 } },
        { upsert: true, new: true }
      );
      return formatPatientNumber(counter.seq);
    } catch (error) {
      // Two first-ever requests can collide while creating the counter. Try again.
      if (error?.code === 11000) continue;
      throw error;
    }
  }
  throw new Error("Could not create a patient number.");
}
