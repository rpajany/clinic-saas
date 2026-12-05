// Plans created automatically the first time the system needs them.
// The Super Admin can edit prices, limits and text later (the "code" never changes).
// Prices start at 0: set your real prices on the Plans page.
export const DEFAULT_PLANS = [
  {
    code: "trial", name: "Free trial", isTrial: true, defaultDurationDays: 14, sortOrder: 0,
    description: "Try the system for a short time.",
    priceMonthly: 0, priceYearly: 0, currency: "INR",
    limits: { maxBranches: 1, maxUsers: 3 }, features: ["1 branch", "Up to 3 users"], isActive: true,
  },
  {
    code: "basic", name: "Basic", isTrial: false, defaultDurationDays: 30, sortOrder: 1,
    description: "For a single small clinic.",
    priceMonthly: 0, priceYearly: 0, currency: "INR",
    limits: { maxBranches: 1, maxUsers: 5 }, features: ["1 branch", "Up to 5 users"], isActive: true,
  },
  {
    code: "standard", name: "Standard", isTrial: false, defaultDurationDays: 30, sortOrder: 2,
    description: "For growing clinics with a few branches.",
    priceMonthly: 0, priceYearly: 0, currency: "INR",
    limits: { maxBranches: 3, maxUsers: 15 }, features: ["Up to 3 branches", "Up to 15 users"], isActive: true,
  },
  {
    code: "premium", name: "Premium", isTrial: false, defaultDurationDays: 30, sortOrder: 3,
    description: "For clinic groups with many branches.",
    priceMonthly: 0, priceYearly: 0, currency: "INR",
    limits: { maxBranches: 10, maxUsers: 50 }, features: ["Up to 10 branches", "Up to 50 users"], isActive: true,
  },
];
