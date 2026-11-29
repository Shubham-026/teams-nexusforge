"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { LogOut, ShieldCheck, Sparkles } from "lucide-react";
import { UserRole } from "@/lib/types";
import {
  getNavItems,
  getNavActiveClass,
  getNavIconColor,
} from "./navigation";

export const Header: React.FC = () => {
  const pathname = usePathname();
  const {
    user,
    role,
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

  const displayName = teamMember?.name || user?.displayName || user?.email?.split("@")[0] || "Agency Staff";
  const initials = (teamMember?.avatar_initials || displayName)
    .split(" ")
    .map((n: string) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();

  const roleTitles: Record<UserRole, string> = {
    admin: "Admin / CTO",
    ceo: "CEO",
    sales_manager: "Sales Manager",
    lead_manager: "Lead Manager",
    member: "Team Member",
  };

  const matchedRole = customRoles.find((r) => r.id === role);
  const roleDisplay = matchedRole?.name || roleTitles[role] || "Member";

  const roleColors: Record<UserRole, string> = {
    admin: "bg-pastel-lavender-50 text-pastel-lavender-500 border-pastel-lavender-200",
    ceo: "bg-pastel-peach-50 text-pastel-peach-500 border-pastel-peach-200",
    sales_manager: "bg-pastel-sky-50 text-pastel-sky-500 border-pastel-sky-200",
    lead_manager: "bg-pastel-mint-50 text-pastel-mint-500 border-pastel-mint-200",
    member: "bg-slate-50 text-slate-600 border-slate-200",
  };

  const navigation = getNavItems({
    canAccessCRM,
    canAccessCMS,
    canManageUsers,
    canManageRoles,
  });

  return (
    <header className="sticky top-0 z-20 w-full shrink-0 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      {/* Primary Top Bar */}
      <div className="flex h-14 md:h-16 w-full items-center justify-between gap-2 px-3.5 sm:px-6">
        {/* Left: Mobile Brand Identity & Desktop Context Indicator */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          {/* Mobile Brand Logo (replaces side nav branding on mobile) */}
          <Link href="/dashboard" className="flex md:hidden items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-pastel-lavender-200 bg-pastel-lavender-100 text-pastel-lavender-500 shadow-soft-sm">
              <Sparkles className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold tracking-tight text-slate-800 leading-tight truncate">
                NexusForge
              </p>
              <p className="text-[10px] font-medium text-slate-400 leading-tight truncate">
                {roleDisplay}
              </p>
            </div>
          </Link>

          {/* Desktop Context Pill */}
          <div className="hidden md:flex items-center gap-2 rounded-md border border-pastel-lavender-200 bg-pastel-lavender-50 px-2.5 py-1 text-xs font-medium text-slate-700 min-w-0">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-pastel-lavender-500" />
            <span className="truncate">Internal Agency Environment</span>
          </div>
          <span className="hidden text-xs text-slate-400 lg:inline-block">/</span>
          <span className="hidden font-mono text-xs text-slate-500 lg:inline-block">
            teams.nexusforgeagency.in
          </span>
        </div>

        {/* Right controls: User profile & Logout */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Firebase Authenticated User Card -> Links to /profile */}
          <Link
            href="/profile"
            title="Manage your profile & password settings"
            className="flex items-center gap-2 sm:gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-1 sm:p-1.5 md:pr-3 transition-all duration-300 hover:bg-white hover:border-pastel-lavender-300 hover:shadow-soft-sm active:scale-95"
          >
            {/* Strict soft square avatar (no rounded-full) */}
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-pastel-mint-100 border border-pastel-mint-200 text-xs font-semibold text-pastel-mint-500 shadow-soft-sm">
              {initials}
            </div>
            <div className="text-left hidden md:block">
              <div className="flex items-center gap-2">
                <p className="text-xs font-semibold text-slate-800 leading-tight">
                  {displayName}
                </p>
                <span
                  className={`rounded border px-1.5 py-0.2 text-[9px] font-semibold ${
                    roleColors[role] || roleColors.member
                  }`}
                >
                  {roleDisplay}
                </span>
              </div>
              <p className="text-[11px] font-mono text-slate-400 leading-tight truncate max-w-[150px]">
                {user?.email || "authenticated-member"}
              </p>
            </div>
          </Link>

          {/* Logout Button */}
          <button
            onClick={handleLogout}
            disabled={isLoggingOut}
            title="Sign out of Firebase Auth"
            aria-label="Sign out"
            className="flex h-9 items-center gap-1.5 rounded-md border border-pastel-peach-200 bg-pastel-peach-50 px-2.5 sm:px-3 text-xs font-medium text-slate-700 transition-all duration-300 hover:bg-pastel-peach-100 hover:text-slate-900 hover:shadow-soft-sm active:scale-95 disabled:opacity-50"
          >
            <LogOut className="h-3.5 w-3.5 text-pastel-peach-500" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>

      {/* Mobile Top Navigation Bar (Replaces Side Nav on Mobile) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden border-t border-slate-100 bg-slate-50/70 px-3 py-2"
      >
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {navigation.map((item) => {
            const isActive = pathname.startsWith(item.href);
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`group flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border px-3 py-2 text-xs font-semibold transition-all active:scale-95 ${
                  isActive
                    ? getNavActiveClass(item.accent, true)
                    : "border-slate-200/80 bg-white text-slate-600 hover:text-slate-900"
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 shrink-0 ${getNavIconColor(item.accent, isActive)}`}
                />
                <span>{item.shortName}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </header>
  );
};
