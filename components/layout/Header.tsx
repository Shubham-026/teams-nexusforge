"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
<<<<<<< HEAD
import { LogOut, ShieldCheck, Sun, Moon } from "lucide-react";
=======
import { LogOut, ShieldCheck, Sparkles, Moon, Sun } from "lucide-react";
>>>>>>> main
import { UserRole } from "@/lib/types";
import {
  getNavItems,
  getNavActiveClass,
  getNavIconColor,
} from "./navigation";

export const Header: React.FC = () => {
<<<<<<< HEAD
  const { user, role, teamMember, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
=======
  const pathname = usePathname();
  const { isDark, toggleTheme } = useTheme();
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
>>>>>>> main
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
<<<<<<< HEAD
    admin: "bg-pastel-lavender-50 dark:bg-pastel-lavender-950/50 text-pastel-lavender-600 dark:text-pastel-lavender-300 border-pastel-lavender-200 dark:border-pastel-lavender-800/60",
    ceo: "bg-pastel-peach-50 dark:bg-pastel-peach-950/50 text-pastel-peach-600 dark:text-pastel-peach-300 border-pastel-peach-200 dark:border-pastel-peach-800/60",
    sales_manager: "bg-pastel-sky-50 dark:bg-pastel-sky-950/50 text-pastel-sky-600 dark:text-pastel-sky-300 border-pastel-sky-200 dark:border-pastel-sky-800/60",
    lead_manager: "bg-pastel-mint-50 dark:bg-pastel-mint-950/50 text-pastel-mint-600 dark:text-pastel-mint-300 border-pastel-mint-200 dark:border-pastel-mint-800/60",
    member: "bg-slate-50 dark:bg-neutral-800 text-slate-600 dark:text-neutral-300 border-slate-200 dark:border-neutral-700",
=======
    admin: "bg-pastel-lavender-50 dark:bg-pastel-lavender-500/15 text-pastel-lavender-500 dark:text-pastel-lavender-300 border-pastel-lavender-200 dark:border-pastel-lavender-400/30",
    ceo: "bg-pastel-peach-50 dark:bg-pastel-peach-500/15 text-pastel-peach-500 dark:text-pastel-peach-300 border-pastel-peach-200 dark:border-pastel-peach-400/30",
    sales_manager: "bg-pastel-sky-50 dark:bg-pastel-sky-500/15 text-pastel-sky-500 dark:text-pastel-sky-300 border-pastel-sky-200 dark:border-pastel-sky-400/30",
    lead_manager: "bg-pastel-mint-50 dark:bg-pastel-mint-500/15 text-pastel-mint-500 dark:text-pastel-mint-300 border-pastel-mint-200 dark:border-pastel-mint-400/30",
    member: "bg-slate-50 dark:bg-carbon-800 text-slate-600 dark:text-carbon-300 border-slate-200 dark:border-carbon-700",
>>>>>>> main
  };

  const navigation = getNavItems({
    canAccessCRM,
    canAccessCMS,
    canManageUsers,
    canManageRoles,
  });

  return (
<<<<<<< HEAD
    <header className="sticky top-0 z-10 flex h-16 w-full items-center justify-between border-b border-slate-200/80 dark:border-neutral-800 bg-white/90 dark:bg-neutral-900/90 px-6 backdrop-blur-md">
      {/* Agency Path / Context indicator */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 rounded-md border border-pastel-lavender-200 dark:border-pastel-lavender-800/50 bg-pastel-lavender-50 dark:bg-pastel-lavender-950/40 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-neutral-200">
          <ShieldCheck className="h-3.5 w-3.5 text-pastel-lavender-500" />
          <span>Internal Agency Environment</span>
        </div>
        <span className="hidden text-xs text-slate-400 dark:text-neutral-600 sm:inline-block">/</span>
        <span className="hidden font-mono text-xs text-slate-500 dark:text-neutral-400 sm:inline-block">
          teams.nexusforgeagency.in
        </span>
      </div>

      {/* Right controls: Theme Toggle, User profile & Logout */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={toggleTheme}
          title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
          aria-label="Toggle color theme"
          className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-800 text-slate-600 dark:text-neutral-300 transition-all duration-300 hover:scale-[1.02] hover:bg-white dark:hover:bg-neutral-700 hover:border-pastel-lavender-300 hover:text-pastel-lavender-500 dark:hover:text-pastel-lavender-300 hover:shadow-soft-sm active:scale-95"
        >
          {theme === "dark" ? (
            <Sun className="h-4 w-4 text-amber-400" />
          ) : (
            <Moon className="h-4 w-4 text-pastel-lavender-500" />
          )}
        </button>

        {/* Firebase Authenticated User Card -> Links to /profile */}
        <Link
          href="/profile"
          title="Manage your profile & password settings"
          className="flex items-center gap-3 rounded-lg border border-slate-200 dark:border-neutral-700 bg-slate-50/70 dark:bg-neutral-800/70 p-1.5 pr-3 transition-all duration-300 hover:scale-[1.02] hover:bg-white dark:hover:bg-neutral-800 hover:border-pastel-lavender-300 hover:shadow-soft-sm active:scale-95"
        >
          {/* Strict soft square avatar (no rounded-full) */}
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-pastel-mint-100 dark:bg-pastel-mint-950/60 border border-pastel-mint-200 dark:border-pastel-mint-800/60 text-xs font-semibold text-pastel-mint-600 dark:text-pastel-mint-400 shadow-soft-sm">
            {initials}
          </div>
          <div className="text-left hidden md:block">
            <div className="flex items-center gap-2">
              <p className="text-xs font-semibold text-slate-800 dark:text-neutral-100 leading-tight">
                {displayName}
              </p>
              <span
                className={`rounded border px-1.5 py-0.2 text-[9px] font-semibold ${
                  roleColors[role] || roleColors.member
                }`}
              >
                {roleTitles[role] || "Member"}
              </span>
            </div>
            <p className="text-[11px] font-mono text-slate-400 dark:text-neutral-500 leading-tight truncate max-w-[150px]">
              {user?.email || "authenticated-member"}
            </p>
          </div>
        </Link>

        {/* Logout Button */}
        <button
          onClick={handleLogout}
          disabled={isLoggingOut}
          title="Sign out of Firebase Auth"
          className="flex h-9 items-center gap-1.5 rounded-md border border-pastel-peach-200 dark:border-pastel-peach-800/50 bg-pastel-peach-50 dark:bg-pastel-peach-950/40 px-3 text-xs font-medium text-slate-700 dark:text-neutral-200 transition-all duration-300 hover:scale-[1.02] hover:bg-pastel-peach-100 dark:hover:bg-pastel-peach-900/50 hover:text-slate-900 dark:hover:text-white hover:shadow-soft-sm active:scale-95 disabled:opacity-50"
        >
          <LogOut className="h-3.5 w-3.5 text-pastel-peach-500" />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
=======
    <header className="sticky top-0 z-20 w-full shrink-0 border-b border-slate-200/80 dark:border-carbon-800 bg-white/95 dark:bg-carbon-900/95 backdrop-blur-md transition-colors duration-200">
      {/* Primary Top Bar */}
      <div className="flex h-14 md:h-16 w-full items-center justify-between gap-2 px-3.5 sm:px-6">
        {/* Left: Mobile Brand Identity & Desktop Context Indicator */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          {/* Mobile Brand Logo (replaces side nav branding on mobile) */}
          <Link href="/dashboard" className="flex md:hidden items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-pastel-lavender-200 dark:border-pastel-lavender-400/30 bg-pastel-lavender-100 dark:bg-pastel-lavender-500/15 text-pastel-lavender-500 dark:text-pastel-lavender-300 shadow-soft-sm">
              <Sparkles className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold tracking-tight text-slate-800 dark:text-carbon-100 leading-tight truncate">
                NexusForge
              </p>
              <p className="text-[10px] font-medium text-slate-400 dark:text-carbon-500 leading-tight truncate">
                {roleDisplay}
              </p>
            </div>
          </Link>

          {/* Desktop Context Pill */}
          <div className="hidden md:flex items-center gap-2 rounded-md border border-pastel-lavender-200 dark:border-pastel-lavender-400/30 bg-pastel-lavender-50 dark:bg-pastel-lavender-500/15 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-carbon-200 min-w-0">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-pastel-lavender-500 dark:text-pastel-lavender-300" />
            <span className="truncate">Internal Agency Environment</span>
          </div>
          <span className="hidden text-xs text-slate-400 dark:text-carbon-600 lg:inline-block">/</span>
          <span className="hidden font-mono text-xs text-slate-500 dark:text-carbon-400 lg:inline-block">
            teams.nexusforgeagency.in
          </span>
        </div>

        {/* Right controls: Theme Toggle, User Profile & Logout */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Dark Mode Toggle (Strict icon button, no emojis) */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            title={isDark ? "Switch to light mode" : "Switch to dark mode"}
            className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 text-slate-600 dark:text-amber-300 transition-all duration-300 hover:bg-white dark:hover:bg-carbon-700 hover:border-pastel-lavender-300 dark:hover:border-pastel-lavender-400/40 hover:shadow-soft-sm active:scale-95"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {/* Firebase Authenticated User Card -> Links to /profile */}
          <Link
            href="/profile"
            title="Manage your profile & password settings"
            className="flex items-center gap-2 sm:gap-3 rounded-lg border border-slate-200 dark:border-carbon-700 bg-slate-50/70 dark:bg-carbon-800/70 p-1 sm:p-1.5 md:pr-3 transition-all duration-300 hover:bg-white dark:hover:bg-carbon-800 hover:border-pastel-lavender-300 dark:hover:border-pastel-lavender-400/40 hover:shadow-soft-sm active:scale-95"
          >
            {/* Strict soft square avatar (no rounded-full) */}
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-pastel-mint-100 dark:bg-pastel-mint-500/20 border border-pastel-mint-200 dark:border-pastel-mint-400/30 text-xs font-semibold text-pastel-mint-500 dark:text-pastel-mint-300 shadow-soft-sm">
              {initials}
            </div>
            <div className="text-left hidden md:block">
              <div className="flex items-center gap-2">
                <p className="text-xs font-semibold text-slate-800 dark:text-carbon-100 leading-tight">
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
              <p className="text-[11px] font-mono text-slate-400 dark:text-carbon-500 leading-tight truncate max-w-[150px]">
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
            className="flex h-9 items-center gap-1.5 rounded-md border border-pastel-peach-200 dark:border-pastel-peach-400/30 bg-pastel-peach-50 dark:bg-pastel-peach-500/15 px-2.5 sm:px-3 text-xs font-medium text-slate-700 dark:text-pastel-peach-200 transition-all duration-300 hover:bg-pastel-peach-100 dark:hover:bg-pastel-peach-500/25 hover:text-slate-900 dark:hover:text-white hover:shadow-soft-sm active:scale-95 disabled:opacity-50"
          >
            <LogOut className="h-3.5 w-3.5 text-pastel-peach-500 dark:text-pastel-peach-300" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>

      {/* Mobile Top Navigation Bar (Replaces Side Nav on Mobile) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden border-t border-slate-100 dark:border-carbon-800 bg-slate-50/70 dark:bg-carbon-950/60 px-3 py-2"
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
                    : "border-slate-200/80 dark:border-carbon-800 bg-white dark:bg-carbon-900 text-slate-600 dark:text-carbon-300 hover:text-slate-900 dark:hover:text-white"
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
>>>>>>> main
    </header>
  );
};
