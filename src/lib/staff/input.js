import { cleanText, isEmail, isObjectId, passwordProblem } from "@/lib/validators";

/**
 * Checks data from the staff form. Returns { value } or { error }. (Pure.)
 * Whether the person is ALLOWED to give this role or these branches is checked in the API route.
 */
export function parseStaffInput(body, { creating = false } = {}) {
  const name = cleanText(body.name, 80);
  if (name.length < 2) return { error: "Enter the staff member's full name." };

  const role = String(body.role ?? "");
  if (!role) return { error: "Choose a role." };

  const raw = Array.isArray(body.branchIds) ? body.branchIds : [];
  const branchIds = [...new Set(raw.map(String))];
  if (!branchIds.every(isObjectId)) return { error: "One of the chosen branches is not valid." };

  const value = { name, role, branchIds };

  if (creating) {
    const email = String(body.email ?? "").trim().toLowerCase();
    if (!isEmail(email)) return { error: "Enter a valid email address." };
    value.email = email;

    // Password is optional: blank means "make a temporary one for me".
    const password = String(body.password ?? "");
    if (password) {
      const problem = passwordProblem(password);
      if (problem) return { error: problem };
      value.password = password;
    }
  }
  return { value };
}
