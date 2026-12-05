// Fixed choices for prescriptions.
export const PRESCRIPTION_STATUS = { DRAFT: "draft", ISSUED: "issued", CANCELLED: "cancelled" };

export const MEDICINE_FORMS = [
  { value: "tablet", label: "Tablet" },
  { value: "capsule", label: "Capsule" },
  { value: "syrup", label: "Syrup or liquid" },
  { value: "injection", label: "Injection" },
  { value: "ointment", label: "Ointment, cream or gel" },
  { value: "drops", label: "Drops (eye, ear or nose)" },
  { value: "inhaler", label: "Inhaler" },
  { value: "powder", label: "Powder or sachet" },
  { value: "other", label: "Other" },
];

// "short" is what the patient reads on the printed prescription.
export const FREQUENCIES = [
  { value: "od", label: "Once a day (OD)", short: "Once a day" },
  { value: "bd", label: "Twice a day (BD)", short: "Twice a day" },
  { value: "tds", label: "Three times a day (TDS)", short: "Three times a day" },
  { value: "qid", label: "Four times a day (QID)", short: "Four times a day" },
  { value: "hs", label: "At bedtime (HS)", short: "At bedtime" },
  { value: "sos", label: "Only when needed (SOS)", short: "Only when needed" },
  { value: "stat", label: "Immediately, once (STAT)", short: "Immediately, once" },
  { value: "custom", label: "Other (write it below)", short: "" },
];

export const TIMINGS = [
  { value: "before_food", label: "Before food" },
  { value: "after_food", label: "After food" },
  { value: "with_food", label: "With food" },
  { value: "empty_stomach", label: "On an empty stomach" },
];

export const DURATION_UNITS = [
  { value: "days", label: "days" },
  { value: "weeks", label: "weeks" },
  { value: "months", label: "months" },
  { value: "ongoing", label: "ongoing" },
];
export const DURATION_LIMITS = { days: 365, weeks: 104, months: 36 };

export const MAX_ITEMS = 20;

// Names offered while typing. Medicines the clinic has prescribed before are offered first.
// This is a typing aid only; any medicine name can be typed.
export const COMMON_MEDICINES = [
  "Paracetamol", "Ibuprofen", "Diclofenac", "Aspirin", "Amoxicillin", "Amoxicillin and clavulanic acid", "Azithromycin",
  "Cefixime", "Cefuroxime", "Ciprofloxacin", "Doxycycline", "Metronidazole", "Cotrimoxazole", "Cetirizine", "Levocetirizine",
  "Loratadine", "Chlorpheniramine", "Montelukast", "Salbutamol", "Budesonide", "Prednisolone", "Omeprazole", "Pantoprazole",
  "Domperidone", "Ondansetron", "Loperamide", "Oral rehydration salts (ORS)", "Zinc sulfate", "Metformin", "Glimepiride",
  "Gliclazide", "Amlodipine", "Telmisartan", "Losartan", "Atenolol", "Metoprolol", "Atorvastatin", "Rosuvastatin", "Clopidogrel",
  "Levothyroxine", "Vitamin D3", "Calcium carbonate", "Ferrous sulfate", "Folic acid", "Methylcobalamin (vitamin B12)",
  "Multivitamin", "Ambroxol", "Dextromethorphan", "Guaifenesin", "Fluconazole", "Clotrimazole", "Mupirocin", "Fusidic acid",
  "Betamethasone", "Hydrocortisone", "Permethrin", "Ivermectin", "Albendazole", "Gabapentin", "Pregabalin", "Nitrofurantoin",
  "Ranitidine", "Sodium chloride nasal drops", "Xylometazoline", "Ciprofloxacin eye drops", "Lubricating eye drops",
];
