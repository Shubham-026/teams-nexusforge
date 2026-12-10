import { GrowthWorkspace } from "@/components/growth/GrowthWorkspace";
import { RoleGuard } from "@/components/auth/RoleGuard";

export const metadata = {
  title: "Sales CRM & Leads | NexusForge Agency",
  description: "Client acquisition tracking and outreach pipeline for NexusForge.",
};

export default function CRMPage() {
  return (
    <RoleGuard
      requiredPermission="crm"
      allowedRoles={["admin", "ceo", "sales_manager", "lead_manager"]}
      moduleName="Sales CRM & Lead Pipeline"
    >
      <GrowthWorkspace initialTab="crm" />
    </RoleGuard>
  );
}

