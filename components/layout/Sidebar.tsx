"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import {
  ChevronLeft,
  ChevronRight,
  Sparkles,
  ExternalLink,
  Shield,
} from "lucide-react";
import {
  getNavItems,
  getNavActiveClass,
  getNavIconColor,
} from "./navigation";

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ collapsed, onToggle }) => {
  const pathname = usePathname();
  const { role, isAdmin, canAccessCMS, canManageUsers, canManageRoles, canAccessCRM, customRoles } = useAuth();

  // Role display label mapping
  const roleLabels: Record<string, string> = {
    admin: "Admin / CTO",
    ceo: "CEO (Executive)",
    sales_manager: "Sales Manager",
    lead_manager: "Lead Manager",
    member: "Team Member",
  };

  const matchedRole = customRoles.find((r) => r.id === role);
  const roleDisplayName = matchedRole?.name || roleLabels[role] || role;

  const getRoleBadgeStyle = (r: string) => {
    const customMatch = customRoles.find((cr) => cr.id === r);
    const color = customMatch?.color || "slate";
    switch (color) {
      case "lavender":
        return "bg-pastel-lavender-100 dark:bg-pastel-lavender-500/15 text-pastel-lavender-500 dark:text-pastel-lavender-300 border-pastel-lavender-200 dark:border-pastel-lavender-400/30";
      case "peach":
        return "bg-pastel-peach-100 dark:bg-pastel-peach-500/15 text-pastel-peach-500 dark:text-pastel-peach-300 border-pastel-peach-200 dark:border-pastel-peach-400/30";
      case "sky":
        return "bg-pastel-sky-100 dark:bg-pastel-sky-500/15 text-pastel-sky-500 dark:text-pastel-sky-300 border-pastel-sky-200 dark:border-pastel-sky-400/30";
      case "mint":
        return "bg-pastel-mint-100 dark:bg-pastel-mint-500/15 text-pastel-mint-500 dark:text-pastel-mint-300 border-pastel-mint-200 dark:border-pastel-mint-400/30";
      default:
        return "bg-slate-100 dark:bg-carbon-800 text-slate-600 dark:text-carbon-300 border-slate-200 dark:border-carbon-700";
    }
  };

  const navigation = getNavItems({
    canAccessCRM,
    canAccessCMS,
    canManageUsers,
    canManageRoles,
    isAdmin,
  });

  return (
    <aside
      className={`hidden md:flex sticky top-0 z-30 h-[100dvh] shrink-0 flex-col border-r border-slate-200/80 dark:border-carbon-800 bg-white/95 dark:bg-carbon-900/95 backdrop-blur-sm transition-all duration-300 ease-in-out select-none ${
        collapsed ? "w-20" : "w-64"
      }`}
    >
      {/* Brand Header */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-100 dark:border-carbon-800 px-4">
        {!collapsed ? (
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-pastel-lavender-100 dark:bg-pastel-lavender-500/15 border border-pastel-lavender-200 dark:border-pastel-lavender-400/30 text-pastel-lavender-500 dark:text-pastel-lavender-300 shadow-soft-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-sm font-semibold text-slate-800 dark:text-carbon-100 tracking-tight">NexusForge</h1>
              <p className="text-[11px] font-medium text-slate-400 dark:text-carbon-500">Team Workspace</p>
            </div>
          </div>
        ) : (
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg bg-pastel-lavender-100 dark:bg-pastel-lavender-500/15 border border-pastel-lavender-200 dark:border-pastel-lavender-400/30 text-pastel-lavender-500 dark:text-pastel-lavender-300 shadow-soft-sm">
            <Sparkles className="h-5 w-5" />
          </div>
        )}

        {/* Desktop Collapse Toggle */}
        <button
          onClick={onToggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 text-slate-500 dark:text-carbon-400 transition-all duration-300 hover:scale-[1.02] hover:bg-white dark:hover:bg-carbon-700 hover:text-slate-800 dark:hover:text-white hover:shadow-sm active:scale-95"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      {/* Main Navigation - Non-scrolling with safe overflow containment */}
      <div className="flex-1 space-y-1.5 overflow-y-auto overflow-x-hidden px-3 py-4">
        <div className="px-2 pb-2">
          {!collapsed && (
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-carbon-500">
                Agency Modules
              </p>
              <span
                className={`rounded border px-1.5 py-0.5 text-[9px] font-medium uppercase ${getRoleBadgeStyle(
                  role
                )}`}
              >
                {role}
              </span>
            </div>
          )}
        </div>

        {navigation.map((item) => {
          const isActive = pathname.startsWith(item.href);
          const Icon = item.icon;

          return (
            <Link
              key={item.name}
              href={item.href}
              className={`group flex items-center gap-3 rounded-md border px-3 py-2.5 text-sm font-medium transition-all duration-300 ${
                !isActive ? "hover:scale-[1.02]" : ""
              } ${getNavActiveClass(item.accent, isActive)}`}
            >
              <Icon
                className={`h-5 w-5 shrink-0 transition-transform duration-300 group-hover:scale-110 ${getNavIconColor(
                  item.accent,
                  isActive
                )}`}
              />
              {!collapsed && (
                <div className="flex flex-1 items-center justify-between">
                  <span>{item.name}</span>
                  {item.badge && (
                    <span
                      className={`rounded-md px-2 py-0.5 text-[11px] font-medium border ${
                        item.accent === "lavender"
                          ? "bg-pastel-lavender-100/60 dark:bg-pastel-lavender-500/15 text-slate-700 dark:text-pastel-lavender-200 border-pastel-lavender-200 dark:border-pastel-lavender-400/30"
                          : item.accent === "mint"
                          ? "bg-pastel-mint-100/60 dark:bg-pastel-mint-500/15 text-slate-700 dark:text-pastel-mint-200 border-pastel-mint-200 dark:border-pastel-mint-400/30"
                          : item.accent === "sky"
                          ? "bg-pastel-sky-100/60 dark:bg-pastel-sky-500/15 text-slate-700 dark:text-pastel-sky-200 border-pastel-sky-200 dark:border-pastel-sky-400/30"
                          : "bg-pastel-peach-100/60 dark:bg-pastel-peach-500/15 text-slate-700 dark:text-pastel-peach-200 border-pastel-peach-200 dark:border-pastel-peach-400/30"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </div>
              )}
            </Link>
          );
        })}
      </div>

      {/* User Role Card & Agency Subdomain - Pinned at bottom */}
      {!collapsed && (
        <div className="shrink-0 space-y-2 border-t border-slate-100/80 dark:border-carbon-800 p-3">
          {/* Active Role Card */}
          <div className="flex items-center gap-2 rounded-lg border border-slate-200/80 dark:border-carbon-800 bg-slate-50/70 dark:bg-carbon-800/60 p-2.5 text-xs">
            <Shield className="h-4 w-4 text-pastel-lavender-500 dark:text-pastel-lavender-300 shrink-0" />
            <div className="truncate">
              <p className="text-[10px] font-semibold text-slate-400 dark:text-carbon-500 uppercase tracking-wider">
                Current Role
              </p>
              <p className="font-semibold text-slate-800 dark:text-carbon-100 text-xs truncate">
                {roleDisplayName}
              </p>
            </div>
          </div>

          {/* Environment Portal Badge */}
          <div className="rounded-lg border border-pastel-peach-200 dark:border-pastel-peach-400/30 bg-pastel-peach-50/70 dark:bg-pastel-peach-500/10 p-3 transition-all duration-300 hover:scale-[1.02] hover:shadow-soft-md">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-800 dark:text-carbon-100">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm bg-pastel-mint-400" />
                Live Agency Portal
              </span>
              <ExternalLink className="h-3 w-3 text-slate-400 dark:text-carbon-500" />
            </div>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-carbon-400 font-mono">teams.nexusforgeagency.in</p>
          </div>
        </div>
      )}
    </aside>
  );
};
