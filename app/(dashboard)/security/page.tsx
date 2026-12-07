import { AdminSecuritySettings } from "@/components/security/AdminSecuritySettings";
import { RoleGuard } from "@/components/auth/RoleGuard";

export const metadata = {
  title: "Admin Security | NexusForge Agency",
  description: "Admin-exclusive security vault to configure member authorization passwords.",
};

export default function SecurityPage() {
  return (
    <RoleGuard
      allowedRoles={["admin"]}
      moduleName="Admin Security Vault (Admin / CTO Only)"
    >
      <AdminSecuritySettings />
    </RoleGuard>
  );
}
