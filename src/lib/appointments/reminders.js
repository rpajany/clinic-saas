/**
 * When should the reminder for an appointment go out? (Pure, easy to test.)
 * V7 only works this out and stores it. Sending by SMS / WhatsApp is built in V13.
 *
 *   none     reminders are switched off for the clinic
 *   pending  due in the future; V13 will send it
 *   skipped  the appointment is too soon for a reminder
 */
export function reminderFields(settings, startsAt, now = new Date()) {
  if (!settings.reminderEnabled) return { reminderStatus: "none", remindAt: undefined };
  const remindAt = new Date(startsAt.getTime() - settings.reminderHoursBefore * 3600 * 1000);
  if (remindAt.getTime() <= now.getTime()) return { reminderStatus: "skipped", remindAt };
  return { reminderStatus: "pending", remindAt };
}
