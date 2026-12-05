/**
 * Sidebar menu.
 * "available: true"  -> the page exists and the link works.
 * "available: false" -> shown greyed out with the version that will add it.
 * "permission"       -> the item is hidden from roles that do not have it.
 * Pharmacy and laboratory are intentionally not part of the initial release.
 */
export const NAVIGATION = [
  { label: "Dashboard", href: "/dashboard", available: true },
  { label: "Clinics", href: "/dashboard/clinics", available: true, permission: "platform:manage" },
  { label: "Plans", href: "/dashboard/plans", available: true, permission: "platform:manage" },
  { label: "Patients", href: "/dashboard/patients", available: true, permission: "patients:view" },
  { label: "Doctors", href: "/dashboard/doctors", available: true, permission: "doctors:view" },
  { label: "Staff", href: "/dashboard/staff", available: true, permission: "users:view" },
  { label: "Appointments", href: "/dashboard/appointments", available: true, permission: "appointments:view" },
  { label: "Queue", href: "/dashboard/queue", available: true, permission: "appointments:view" },
  { label: "Consultations", href: "/dashboard/consultations", available: true, permission: "consultations:view" },
  { label: "Prescriptions", href: "/dashboard/prescriptions", available: true, permission: "prescriptions:view" },
  { label: "Billing", href: "/dashboard/billing", available: false, version: "V10", permission: "billing:view" },
  { label: "Expenses", href: "/dashboard/expenses", available: false, version: "V11", permission: "expenses:view" },
  { label: "Reports", href: "/dashboard/reports", available: false, version: "V12", permission: "reports:view" },
  { label: "Branches", href: "/dashboard/branches", available: true, permission: "branches:view" },
  { label: "Clinic profile", href: "/dashboard/clinic", available: true, permission: "clinic:view" },
  { label: "Templates", href: "/dashboard/templates", available: true, permission: "settings:view" },
  { label: "Settings", href: "/dashboard/settings", available: true, permission: "settings:view" },
];
