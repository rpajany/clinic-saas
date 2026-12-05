import { ok } from "@/lib/api-response";
import { apiRoute, ApiError } from "@/lib/api-handler";
import { AVAILABILITY_MESSAGES } from "@/lib/appointments/availability";
import { parseSlotsQuery } from "@/lib/appointments/input";
import { getDoctorAvailability, resolveBranchId } from "@/lib/appointments/service";
import { isObjectId } from "@/lib/validators";

export const dynamic = "force-dynamic";

/**
 * GET /api/appointments/slots?doctorId=...&date=2026-12-05[&branchId=...][&exclude=<appointmentId>]
 * The doctor's times that day, each marked available or not. Uses the branch chosen in the top bar
 * unless a branchId is given. "exclude" is used when moving an appointment.
 */
export const GET = apiRoute(async ({ request, user }) => {
  const q = new URL(request.url).searchParams;
  const { value, error } = parseSlotsQuery(q.get("doctorId"), q.get("date"));
  if (error) throw new ApiError(error, 400);

  const branchId = resolveBranchId(user, q.get("branchId"));
  const exclude = isObjectId(q.get("exclude")) ? q.get("exclude") : undefined;

  const { availability, slotMinutes } = await getDoctorAvailability(user, { ...value, branchId, excludeAppointmentId: exclude });
  return ok({
    status: availability.status,
    message: AVAILABILITY_MESSAGES[availability.status] || "",
    slotMinutes,
    slots: availability.slots,
  });
}, { permission: "appointments:view" });
