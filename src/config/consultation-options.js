// Fixed choices for consultations.
export const CONSULTATION_STATUS = { DRAFT: "draft", FINALIZED: "finalized" };

export const DIAGNOSIS_KINDS = [
  { value: "primary", label: "Primary" },
  { value: "secondary", label: "Secondary" },
  { value: "differential", label: "Possible (differential)" },
];

export const TEMPLATE_FIELD_TYPES = [
  { value: "text", label: "Short text" },
  { value: "textarea", label: "Long text" },
  { value: "number", label: "Number" },
  { value: "select", label: "Choose one" },
  { value: "checkbox", label: "Yes / no" },
  { value: "date", label: "Date" },
];

export const MAX_DIAGNOSES = 10;
export const MAX_TEMPLATE_FIELDS = 25;
