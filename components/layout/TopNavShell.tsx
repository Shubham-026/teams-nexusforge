"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { LogOut, Moon, Sun } from "lucide-react";
import { getNavItems, isNavItemActive } from "./navigation";

export const TopNavShell: React.FC = () => {
  const pathname = usePathname();
  const { isDark, toggleTheme } = useTheme();
  const {
    user,
    role,
    isAdmin,
    teamMember,
    logout,
    canAccessCRM,
    canAccessCMS,
    canManageUsers,
    canManageRoles,
    customRoles,
  } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
    } catch (err) {
      console.error("Logout failed:", err);
    } finally {
      setIsLoggingOut(false);
    }
  };

  const roleLabels: Record<string, string> = {
    admin: "Admin",
    ceo: "CEO",
    sales_manager: "Sales",
    lead_manager: "Leads",
    member: "Member",
  };

  const matchedCustom = customRoles.find((r) => r.id === role);
  const roleShort = matchedCustom?.name || roleLabels[role] || role;
  const initials =
    teamMember?.avatar_initials ||
    user?.displayName?.[0]?.toUpperCase() ||
    user?.email?.[0]?.toUpperCase() ||
    "N";

  const navigation = getNavItems({
    canAccessCRM,
    canAccessCMS,
    canManageUsers,
    canManageRoles,
    isAdmin,
  });

  return (
    <header className="sticky top-0 z-30 w-full border-b border-hairline bg-surface">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          href="/dashboard"
          aria-label="NexusForge Workspace Home"
          className="flex items-center gap-2.5 shrink-0 whitespace-nowrap"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-md border border-hairline bg-white">
            <img
              src="/logo.jpeg"
              alt="NexusForge"
              width={28}
              height={28}
              className="h-full w-full object-contain p-0.5"
            />
          </span>
          <span className="text-sm font-semibold tracking-tight text-ink">
            NexusForge
          </span>
        </Link>

        {/* Desktop Consolidated Hubs */}
        <nav
          aria-label="Workspace navigation"
          className="hidden md:flex h-14 items-center gap-1 overflow-x-auto"
        >
          {navigation.map((item) => {
            const active = isNavItemActive(item, pathname);
            const Icon = item.icon;
            return (
              <Link
                key={item.id}
                href={item.href}
                className={`relative flex h-14 items-center gap-2 px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                  active ? "text-ink" : "text-ink-muted hover:text-ink"
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 shrink-0 ${
                    active ? "text-pastel-lavender-ink" : "text-ink-muted"
                  }`}
                />
                <span>{item.name}</span>
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-2 bottom-0 h-0.5 rounded-t bg-[var(--focus-ring)]"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to pastel light theme" : "Switch to dark theme"}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-transparent text-ink-2 transition-colors hover:border-hairline hover:bg-surface-elevated hover:text-ink"
          >
            {isDark ? <Sun className="h-4 w-4 text-pastel-amber-ink" /> : <Moon className="h-4 w-4" />}
          </button>

          <Link
            href="/settings?tab=profile"
            aria-label="Profile settings"
            className="flex h-9 items-center gap-2 rounded-lg border border-hairline bg-surface-elevated px-2.5 text-xs transition-colors hover:border-hairline-strong"
          >
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-pastel-lavender-bg text-[11px] font-semibold text-pastel-lavender-ink">
              {initials}
            </span>
            <span className="hidden sm:inline max-w-[110px] truncate font-medium text-ink">
              {teamMember?.name?.split(" ")[0] || user?.email?.split("@")[0] || "Account"}
            </span>
            <span className="hidden lg:inline text-[11px] text-ink-muted">
              {roleShort}
            </span>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            aria-label="Sign out"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-transparent text-ink-muted transition-colors hover:border-pastel-rose-border hover:bg-pastel-rose-bg hover:text-pastel-rose-ink"
          >
            <LogOut className={`h-4 w-4 ${isLoggingOut ? "animate-pulse" : ""}`} />
          </button>
        </div>
      </div>

      {/* Mobile Navigation Strip */}
      <nav
        aria-label="Mobile workspace navigation"
        className="flex md:hidden items-center gap-1 overflow-x-auto border-t border-hairline bg-canvas px-3"
      >
        {navigation.map((item) => {
          const active = isNavItemActive(item, pathname);
          const Icon = item.icon;
          return (
            <Link
              key={item.id}
              href={item.href}
              className={`relative flex min-h-[44px] shrink-0 items-center gap-1.5 px-2.5 text-xs font-medium whitespace-nowrap transition-colors ${
                active ? "text-ink" : "text-ink-muted hover:text-ink"
              }`}
            >
              <Icon
                className={`h-3.5 w-3.5 shrink-0 ${
                  active ? "text-pastel-lavender-ink" : "text-ink-muted"
                }`}
              />
              <span>{item.name}</span>
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-1.5 bottom-0 h-0.5 rounded-t bg-[var(--focus-ring)]"
                />
              )}
            </Link>
          );
        })}
      </nav>
    </header>
  );
};
