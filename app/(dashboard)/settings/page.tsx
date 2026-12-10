import { SettingsWorkspace } from "@/components/settings/SettingsWorkspace";

export const metadata = {
  title: "Workspace Settings | NexusForge Agency",
  description: "Manage profile, theme, team access, and administrative security.",
};

export default function SettingsPage() {
  return <SettingsWorkspace initialTab="profile" />;
}
