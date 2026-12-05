import { isDateString } from "@/lib/doctors/input";
import { MAX_TEMPLATE_FIELDS, TEMPLATE_FIELD_TYPES } from "@/config/consultation-options";

/**
 * Specialty templates: extra questions shown on the consultation screen for a specialty
 * (for example last menstrual period for gynaecology). (Pure functions, easy to test.)
 *
 * A consultation keeps its OWN COPY of the template it used (the "snapshot"), so editing a template
 * later never changes old records.
 */
const TYPES = TEMPLATE_FIELD_TYPES.map((t) => t.value);
const f = (key, label, type, extra = {}) => ({ key, label, type, unit: "", options: [], ...extra });

// Templates every clinic starts with. The clinic admin can edit them or add their own.
export const DEFAULT_TEMPLATES = [
  { name: "General consultation", specialty: "General medicine", description: "Standard visit. Uses the common fields only.", sortOrder: 0, fields: [] },
  {
    name: "Paediatrics", specialty: "Paediatrics", description: "Children: growth, feeding, immunisation and development.", sortOrder: 1,
    fields: [
      f("birth_weight", "Birth weight", "number", { unit: "kg" }),
      f("head_circumference", "Head circumference", "number", { unit: "cm" }),
      f("immunisation_status", "Immunisation status", "select", { options: ["Up to date", "Delayed", "Not known"] }),
      f("feeding", "Feeding", "text"),
      f("developmental_milestones", "Developmental milestones", "textarea"),
    ],
  },
  {
    name: "Gynaecology and obstetrics", specialty: "Gynaecology", description: "Menstrual and pregnancy history.", sortOrder: 2,
    fields: [
      f("last_menstrual_period", "Last menstrual period", "date"),
      f("menstrual_cycle", "Menstrual cycle", "text"),
      f("gravida", "Pregnancies (gravida)", "number"),
      f("para", "Births (para)", "number"),
      f("currently_pregnant", "Currently pregnant", "checkbox"),
      f("contraception", "Contraception", "text"),
    ],
  },
  {
    name: "Dermatology", specialty: "Dermatology", description: "Skin findings.", sortOrder: 3,
    fields: [
      f("site", "Site of the problem", "text"),
      f("lesion_type", "Type of lesion", "select", { options: ["Macule", "Papule", "Plaque", "Vesicle", "Pustule", "Nodule", "Ulcer", "Scale", "Other"] }),
      f("duration", "How long", "text"),
      f("distribution", "Distribution", "text"),
      f("itching", "Itching", "checkbox"),
    ],
  },
  {
    name: "ENT", specialty: "ENT", description: "Ear, nose and throat examination.", sortOrder: 4,
    fields: [
      f("ears", "Ears", "textarea"),
      f("nose", "Nose", "textarea"),
      f("throat", "Throat", "textarea"),
      f("hearing", "Hearing", "text"),
    ],
  },
  {
    name: "Ophthalmology", specialty: "Ophthalmology", description: "Eye examination.", sortOrder: 5,
    fields: [
      f("visual_acuity_right", "Visual acuity, right eye", "text"),
      f("visual_acuity_left", "Visual acuity, left eye", "text"),
      f("iop_right", "Eye pressure, right", "number", { unit: "mmHg" }),
      f("iop_left", "Eye pressure, left", "number", { unit: "mmHg" }),
      f("fundus", "Fundus", "textarea"),
    ],
  },
  {
    name: "Dental", specialty: "Dentistry", description: "Dental visit.", sortOrder: 6,
    fields: [
      f("teeth_involved", "Teeth involved", "text"),
      f("oral_findings", "Oral findings", "textarea"),
      f("procedure_done", "Procedure done", "text"),
      f("next_sitting", "Next sitting", "date"),
    ],
  },
  {
    name: "Orthopaedics", specialty: "Orthopaedics", description: "Bones, joints and injuries.", sortOrder: 7,
    fields: [
      f("injury_site", "Site", "text"),
      f("mechanism", "How it happened", "text"),
      f("range_of_movement", "Range of movement", "textarea"),
      f("neurovascular_status", "Nerves and blood supply", "textarea"),
    ],
  },
];

// "Last menstrual period" -> "last_menstrual_period"
export function slugKey(label) {
  const key = String(label || "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40);
  return key || "field";
}

/**
 * Checks the template editor form. Returns { value } or { error }.
 * Keys are made from the labels; if two labels give the same key a number is added.
 */
export function parseTemplateInput(body) {
  const name = String(body.name ?? "").trim().replace(/\s+/g, " ").slice(0, 60);
  if (name.length < 2) return { error: "Enter the template name." };

  const rawFields = Array.isArray(body.fields) ? body.fields : [];
  if (rawFields.length > MAX_TEMPLATE_FIELDS) return { error: `A template can have up to ${MAX_TEMPLATE_FIELDS} fields.` };

  const used = new Set();
  const fields = [];
  for (const raw of rawFields) {
    const label = String(raw?.label ?? "").trim().replace(/\s+/g, " ").slice(0, 60);
    if (!label) return { error: "Every field needs a label." };
    const type = String(raw?.type ?? "");
    if (!TYPES.includes(type)) return { error: `Choose a type for "${label}".` };

    let options = [];
    if (type === "select") {
      const list = Array.isArray(raw.options) ? raw.options : String(raw.optionsText ?? raw.options ?? "").split(",");
      options = [...new Set(list.map((o) => String(o).trim().slice(0, 40)).filter(Boolean))];
      if (options.length < 2 || options.length > 20) return { error: `"${label}" needs 2 to 20 choices, separated by commas.` };
    }

    let key = slugKey(label);
    for (let n = 2; used.has(key); n++) key = `${slugKey(label)}_${n}`;
    used.add(key);

    fields.push({ key, label, type, unit: type === "number" ? String(raw.unit ?? "").trim().slice(0, 10) : "", options });
  }

  return {
    value: {
      name,
      specialty: String(body.specialty ?? "").trim().slice(0, 60),
      description: String(body.description ?? "").trim().slice(0, 200),
      isActive: body.isActive !== false,
      fields,
    },
  };
}

/**
 * Checks the answers typed into a template's fields against the template's fields.
 * Unknown keys are dropped. Returns { value } (answers by key) or { error }.
 */
export function parseTemplateValues(fields, raw) {
  const input = raw && typeof raw === "object" ? raw : {};
  const value = {};

  for (const field of fields || []) {
    const v = input[field.key];
    if (field.type === "checkbox") { value[field.key] = v === true; continue; }
    if (v === undefined || v === null || String(v).trim() === "") { value[field.key] = ""; continue; }

    if (field.type === "number") {
      const n = Number(v);
      if (!Number.isFinite(n) || Math.abs(n) > 1e9) return { error: `${field.label} must be a number.` };
      value[field.key] = n;
    } else if (field.type === "select") {
      if (!field.options.includes(String(v))) return { error: `Choose one of the listed options for ${field.label}.` };
      value[field.key] = String(v);
    } else if (field.type === "date") {
      if (!isDateString(String(v))) return { error: `${field.label} must be a valid date.` };
      value[field.key] = String(v);
    } else if (field.type === "textarea") {
      value[field.key] = String(v).replace(/\r\n/g, "\n").trim().slice(0, 1000);
    } else {
      value[field.key] = String(v).trim().slice(0, 200);
    }
  }
  return { value };
}

// What a consultation stores about the template it used.
export function buildSnapshot(template) {
  return {
    templateId: template._id || template.id,
    name: template.name,
    fields: (template.fields || []).map((x) => ({ key: x.key, label: x.label, type: x.type, unit: x.unit || "", options: x.options || [] })),
  };
}

// Turns a stored answer into text for the read-only view.
export function displayValue(field, value) {
  if (field.type === "checkbox") return value === true ? "Yes" : "No";
  if (value === "" || value === undefined || value === null) return "-";
  return field.unit ? `${value} ${field.unit}` : String(value);
}
