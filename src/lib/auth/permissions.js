import { ROLES } from "@/config/constants";

/**
 * Role permissions.
 *
 * A permission is written as "module:action", for example "patients:view".
 * Each role gets a fixed list. To check access use:  can(user.role, "patients:create")
 *
 * All modules planned for later versions are listed here already,
 * so new features only need to call can() and never invent new rules.
 */
const MODULES = [
  "clinic", "branches", "users", "patients", "doctors", "appointments",
  "consultations", "prescriptions", "billing", "expenses", "reports", "settings",
];
const ACTIONS = ["view", "create", "update", "delete"];

// Builds ["patients:view", "patients:create", ...] for the given modules.
function allFor(modules) {
  return modules.flatMap((m) => ACTIONS.map((a) => `${m}:${a}`));
}

export const ROLE_PERMISSIONS = {
  // Platform owner: manages clinics and subscriptions, not clinic patient data.
  [ROLES.SUPER_ADMIN]: ["platform:manage"],

  // Clinic owner: full access inside their own clinic.
  [ROLES.CLINIC_ADMIN]: allFor(MODULES),

  // Runs one or more branches day to day.
  [ROLES.BRANCH_MANAGER]: [
    ...allFor(["patients", "appointments", "billing", "expenses"]),
    "branches:view",
    "users:view", "users:create", "users:update",
    "doctors:view", "doctors:update",
    "consultations:view",
    "prescriptions:view",
    "reports:view",
    "settings:view",
  ],

  // Treats patients.
  [ROLES.DOCTOR]: [
    "patients:view", "patients:create", "patients:update",
    "appointments:view", "appointments:update",
    ...allFor(["consultations", "prescriptions"]),
    "doctors:view",
  ],

  // Front desk.
  [ROLES.RECEPTIONIST]: [
    "patients:view", "patients:create", "patients:update",
    ...allFor(["appointments"]),
    "doctors:view",
    "billing:view", "billing:create",
  ],

  // Money matters.
  [ROLES.ACCOUNTANT]: [
    ...allFor(["billing", "expenses"]),
    "reports:view",
    "patients:view",
  ],
};

// List of permissions for a role (empty list for an unknown role).
export function permissionsFor(role) {
  return ROLE_PERMISSIONS[role] || [];
}

// Does this role have this permission?
export function can(role, permission) {
  return permissionsFor(role).includes(permission);
}
