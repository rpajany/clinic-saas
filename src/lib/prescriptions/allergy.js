/**
 * A reminder, not a safety net. It compares what is being prescribed with the patient's recorded allergies,
 * both by name and by drug group (for example a penicillin allergy and amoxicillin).
 * It only knows the short list of groups below, so the doctor stays responsible for the check.
 * (Pure functions, easy to test.)
 */
export const DRUG_GROUPS = {
  penicillins: ["penicillin", "amoxicillin", "amoxycillin", "ampicillin", "cloxacillin", "flucloxacillin", "dicloxacillin", "piperacillin", "augmentin", "amoxiclav", "benzathine"],
  cephalosporins: ["cephalosporin", "cephalexin", "cefalexin", "cefixime", "cefuroxime", "cefpodoxime", "ceftriaxone", "cefotaxime", "cefadroxil", "cefazolin", "cefdinir"],
  "sulfa drugs": ["sulfa", "sulpha", "sulfamethoxazole", "cotrimoxazole", "co-trimoxazole", "bactrim", "septran", "sulfasalazine"],
  "NSAID painkillers": ["nsaid", "ibuprofen", "diclofenac", "naproxen", "aspirin", "ketorolac", "mefenamic", "piroxicam", "indomethacin", "etoricoxib", "celecoxib", "nimesulide", "aceclofenac"],
  macrolides: ["macrolide", "erythromycin", "azithromycin", "clarithromycin"],
  quinolones: ["quinolone", "ciprofloxacin", "levofloxacin", "ofloxacin", "norfloxacin", "moxifloxacin"],
  tetracyclines: ["tetracycline", "doxycycline", "minocycline"],
  opioids: ["opioid", "morphine", "codeine", "tramadol", "fentanyl", "oxycodone"],
};

const normalize = (text) => String(text ?? "").toLowerCase().replace(/[^a-z0-9 -]+/g, " ").replace(/\s+/g, " ").trim();
const groupsIn = (text) => Object.entries(DRUG_GROUPS).filter(([, names]) => names.some((n) => text.includes(n))).map(([g]) => g);

/**
 * Returns the possible clashes: [{ index, medicine, allergy, reason }]. Empty when none were found.
 */
export function findAllergyConflicts(items, allergies) {
  const conflicts = [];
  const list = (allergies || []).map((a) => ({ original: String(a), text: normalize(a) })).filter((a) => a.text.length >= 3);

  items.forEach((item, index) => {
    const name = normalize(item.name);
    const full = normalize(`${item.name} ${item.strength || ""}`);
    if (name.length < 3) return;
    const medGroups = groupsIn(full);

    for (const allergy of list) {
      let reason = null;
      if (allergy.text.includes(name) || full.includes(allergy.text)) {
        reason = "the patient is allergic to this medicine";
      } else {
        const shared = groupsIn(allergy.text).find((g) => medGroups.includes(g));
        if (shared) reason = `same group: ${shared}`;
      }
      if (reason) conflicts.push({ index, medicine: item.name, allergy: allergy.original, reason });
    }
  });
  return conflicts;
}
