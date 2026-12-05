import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";

// Use at the top of a Super Admin page. Other users are sent back to the dashboard.
export async function requirePlatformAdmin() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/dashboard/account");
  if (!can(user.role, "platform:manage")) redirect("/dashboard");
  return user;
}

// Use at the top of a clinic page. Users without the permission are sent to the dashboard.
export async function requirePermission(permission) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/dashboard/account");
  if (!can(user.role, permission)) redirect("/dashboard");
  return user;
}
