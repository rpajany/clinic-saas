// Fixed values shared across the whole project.

// User roles. Roles are used for permissions (see src/lib/auth/permissions.js).
export const ROLES = {
  SUPER_ADMIN: "super_admin", // Owner of the SaaS platform
  CLINIC_ADMIN: "clinic_admin", // Owner/manager of one clinic (tenant)
  BRANCH_MANAGER: "branch_manager",
  DOCTOR: "doctor",
  RECEPTIONIST: "receptionist",
  ACCOUNTANT: "accountant",
};

// Friendly names shown on screen.
export const ROLE_LABELS = {
  super_admin: "Super admin",
  clinic_admin: "Clinic admin",
  branch_manager: "Branch manager",
  doctor: "Doctor",
  receptionist: "Receptionist",
  accountant: "Accountant",
};

// How the app is installed.
export const DEPLOYMENT_MODES = {
  CLOUD: "cloud",
  LOCAL: "local",
};

// Whether a clinic (tenant) may use the system.
export const CLINIC_STATUS = {
  ACTIVE: "active",
  SUSPENDED: "suspended",
};

// Stored status of a subscription. "expired" is worked out from the end date (see utils.js).
export const SUBSCRIPTION_STATUS = {
  TRIAL: "trial",
  ACTIVE: "active",
  CANCELLED: "cancelled",
};

export const BILLING_CYCLES = ["monthly", "yearly", "custom"];

export const LICENSE_STATUS = {
  ACTIVE: "active",
  REVOKED: "revoked",
};
