"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { ProfileManagement } from "@/components/profile/ProfileManagement";
import { TeamManagement } from "@/components/team/TeamManagement";
import { AdminSecuritySettings } from "@/components/security/AdminSecuritySettings";
import { User, Users, Shield } from "lucide-react";

type SettingsTab = "profile" | "team" | "security";

export const SettingsWorkspace: React.FC<{ initialTab?: SettingsTab }> = ({
  initialTab = "profile",
}) => {
  const { isAdmin, isCEO, canManageUsers, canManageRoles } = useAuth();
  const canViewTeam = Boolean(isAdmin || isCEO || canManageUsers || canManageRoles);
  const canViewSecurity = Boolean(isAdmin);

  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);

  useEffect(() => {
    try {
      const param = new URLSearchParams(window.location.search).get("tab");
      if (param === "team" && canViewTeam) setActiveTab("team");
      else if (param === "security" && canViewSecurity) setActiveTab("security");
      else if (param === "profile") setActiveTab("profile");
    } catch {}
  }, [canViewTeam, canViewSecurity]);

  const resolvedTab: SettingsTab =
    activeTab === "security" && !canViewSecurity
      ? "profile"
      : activeTab === "team" && !canViewTeam
      ? "profile"
      : activeTab;

  const switchTab = (tab: SettingsTab) => {
    setActiveTab(tab);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", tab);
      window.history.replaceState({}, "", url.toString());
    } catch {}
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-hairline pb-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Workspace Settings
          </h1>
          <p className="mt-1 text-xs text-ink-2">
            Personal identity, team RBAC governance, and administrative security configuration.
          </p>
        </div>

        <div
          className="inline-flex rounded-lg border border-hairline bg-surface p-0.5 text-xs self-start sm:self-auto"
          role="tablist"
          aria-label="Settings section"
        >
          <button
            type="button"
            role="tab"
            aria-selected={resolvedTab === "profile"}
            onClick={() => switchTab("profile")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-colors whitespace-nowrap ${
              resolvedTab === "profile"
                ? "bg-surface-elevated text-ink"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            <User className="h-3.5 w-3.5" />
            <span>Profile</span>
          </button>

          {canViewTeam && (
            <button
              type="button"
              role="tab"
              aria-selected={resolvedTab === "team"}
              onClick={() => switchTab("team")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-colors whitespace-nowrap ${
                resolvedTab === "team"
                  ? "bg-surface-elevated text-ink"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              <span>Team &amp; Roles</span>
            </button>
          )}

          {canViewSecurity && (
            <button
              type="button"
              role="tab"
              aria-selected={resolvedTab === "security"}
              onClick={() => switchTab("security")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-colors whitespace-nowrap ${
                resolvedTab === "security"
                  ? "bg-surface-elevated text-ink"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              <span>Security</span>
            </button>
          )}
        </div>
      </div>

      {resolvedTab === "team" && canViewTeam ? (
        <TeamManagement />
      ) : resolvedTab === "security" && canViewSecurity ? (
        <AdminSecuritySettings />
      ) : (
        <ProfileManagement />
      )}
    </div>
  );
};
