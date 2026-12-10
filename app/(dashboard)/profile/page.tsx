import { SettingsWorkspace } from "@/components/settings/SettingsWorkspace";

export const metadata = {
  title: "My Profile & Security | NexusForge Agency",
  description: "Manage your personal profile, badge settings, and password credentials for teams.nexusforgeagency.in",
};

export default function ProfilePage() {
  return <SettingsWorkspace initialTab="profile" />;
}

