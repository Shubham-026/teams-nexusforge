import { GrowthWorkspace } from "@/components/growth/GrowthWorkspace";
import { RoleGuard } from "@/components/auth/RoleGuard";

export const metadata = {
  title: "Growth Hub | NexusForge Agency",
  description: "Sales CRM pipeline and AI WhatsApp cold outreach workbench.",
};

export default function GrowthPage() {
  return (
    <RoleGuard
      requiredPermission="crm"
      allowedRoles={["admin", "ceo", "sales_manager", "lead_manager"]}
      moduleName="Growth Hub (Sales CRM & Outreach)"
    >
      <GrowthWorkspace initialTab="crm" />
    </RoleGuard>
  );
}
