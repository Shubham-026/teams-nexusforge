import { GrowthWorkspace } from "@/components/growth/GrowthWorkspace";
import { RoleGuard } from "@/components/auth/RoleGuard";

export const metadata = {
  title: "Outreach Engine | NexusForge Agency",
  description:
    "AI-powered WhatsApp cold outreach generator & lead tracker integrated with Sales CRM.",
};

export default function OutreachPage() {
  return (
    <RoleGuard
      requiredPermission="crm"
      allowedRoles={["admin", "ceo", "sales_manager", "lead_manager"]}
      moduleName="AI WhatsApp Outreach Engine"
    >
      <GrowthWorkspace initialTab="outreach" />
    </RoleGuard>
  );
}
