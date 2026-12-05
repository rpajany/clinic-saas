// Fixed choices for appointments and the queue.
export const APPOINTMENT_STATUS = {
  BOOKED: "booked",               // has a time, patient has not arrived yet
  CHECKED_IN: "checked_in",       // patient arrived and is waiting (has a token number)
  IN_CONSULTATION: "in_consultation", // with the doctor now
  COMPLETED: "completed",
  CANCELLED: "cancelled",
  NO_SHOW: "no_show",
};

export const STATUS_LABELS = {
  booked: "Booked",
  checked_in: "Waiting",
  in_consultation: "With doctor",
  completed: "Completed",
  cancelled: "Cancelled",
  no_show: "No show",
};

export const APPOINTMENT_TYPES = { SCHEDULED: "scheduled", WALK_IN: "walk_in" };

// These statuses keep their time slot taken. A cancelled appointment frees the slot.
export const SLOT_HOLDING_STATUSES = ["booked", "checked_in", "in_consultation", "completed", "no_show"];

export const REMINDER_CHANNELS = [
  { value: "sms", label: "SMS" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "both", label: "SMS and WhatsApp" },
];

export const MAX_ADVANCE_DAYS = 365; // how far ahead an appointment can be booked
