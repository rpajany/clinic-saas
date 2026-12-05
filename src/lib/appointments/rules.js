import { ROLES } from "@/config/constants";

/**
 * What can happen to an appointment, and who may do it. (Pure, easy to test.)
 *
 *   booked ──check in──> checked_in ──start──> in_consultation ──complete──> completed
 *     │                      │  ▲                    │
 *     │                      │  └────requeue─────────┘
 *     ├─ no show             └─ cancel
 *     ├─ cancel
 *     └─ reschedule (stays booked)
 *
 * Reception staff (clinic admin, branch manager, receptionist) check people in, cancel and reschedule.
 * Clinical actions (start, complete, send back to the queue) belong to the doctor of that appointment,
 * and also to clinic admins and branch managers.
 */
const TRANSITIONS = {
  checkIn: { from: ["booked"], to: "checked_in" },
  start: { from: ["checked_in"], to: "in_consultation" },
  complete: { from: ["in_consultation"], to: "completed" },
  requeue: { from: ["in_consultation"], to: "checked_in" },
  cancel: { from: ["booked", "checked_in"], to: "cancelled" },
  noShow: { from: ["booked"], to: "no_show" },
};

// The new status if the action is allowed from the current status, otherwise null.
export function nextStatus(action, current) {
  const t = TRANSITIONS[action];
  return t && t.from.includes(current) ? t.to : null;
}

const RECEPTION = [ROLES.CLINIC_ADMIN, ROLES.BRANCH_MANAGER, ROLES.RECEPTIONIST];

/**
 * Actions the screen may offer to this person for this appointment (the API checks again).
 * date and today are "YYYY-MM-DD" in the clinic's time zone.
 */
export function allowedActions({ status, role, isOwn, date, today }) {
  const reception = RECEPTION.includes(role);
  const clinical = role === ROLES.CLINIC_ADMIN || role === ROLES.BRANCH_MANAGER || (role === ROLES.DOCTOR && isOwn);
  const actions = [];

  if (status === "booked") {
    if (reception && date === today) actions.push("checkIn");
    if (reception && date <= today) actions.push("noShow");
    if (reception && date >= today) actions.push("reschedule");
    if (reception) actions.push("cancel");
  } else if (status === "checked_in") {
    if (clinical) actions.push("start");
    if (reception) actions.push("cancel");
  } else if (status === "in_consultation") {
    if (clinical) actions.push("complete", "requeue");
  }
  return actions;
}

export const ACTION_LABELS = {
  checkIn: "Check in",
  start: "Call in",
  complete: "Complete",
  requeue: "Back to queue",
  cancel: "Cancel",
  noShow: "No show",
  reschedule: "Reschedule",
};
