/**
 * Consultation rules. (Pure, easy to test.)
 *
 *  - Only the doctor of the visit can write in it.
 *  - A draft can be changed freely. "Finalize" locks it. After that it can never be edited:
 *    the doctor can only add dated notes (addenda), which are added to the end and never replace anything.
 *  - Drafts are private to their doctor. Finalized records can be read by everyone allowed to see
 *    consultations (so any doctor can see a patient's history).
 */
export function canEdit({ status, isOwner }) {
  return isOwner && status === "draft";
}

export function canAddAddendum({ status, isOwner }) {
  return isOwner && status === "finalized";
}

export function canRead({ status, isOwner }) {
  return status === "finalized" || isOwner;
}

// A consultation needs at least a complaint or a diagnosis before it can be finalized.
// Returns an error message, or null when it is fine.
export function finalizeProblem({ complaint, diagnoses }) {
  const hasComplaint = Boolean(String(complaint || "").trim());
  const hasDiagnosis = Array.isArray(diagnoses) && diagnoses.length > 0;
  return hasComplaint || hasDiagnosis ? null : "Add the complaint or at least one diagnosis before finalizing.";
}
