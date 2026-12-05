import PageHeader from "@/components/ui/PageHeader";
import TemplatesManager from "@/components/consultations/TemplatesManager";
import { requirePermission } from "@/lib/auth/guards";
import { can } from "@/lib/auth/permissions";
import { listTemplates } from "@/lib/consultations/queries";

export const metadata = { title: "Templates" };
export const dynamic = "force-dynamic";

// Specialty templates: extra fields doctors fill in during a consultation.
export default async function TemplatesPage() {
  const user = await requirePermission("settings:view");
  const templates = await listTemplates(user);

  return (
    <>
      <PageHeader title="Consultation templates" description="Specialty forms with extra fields for the consultation screen. The standard set is added automatically." />
      <TemplatesManager templates={templates} canEdit={can(user.role, "settings:update")} />
    </>
  );
}
