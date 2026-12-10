"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { UserRole } from "@/lib/types";
import { ShieldAlert, Loader2 } from "lucide-react";

interface RoleGuardProps {
  children: React.ReactNode;
  allowedRoles: UserRole[];
  requiredPermission?: "crm" | "cms" | "users" | "roles";
  fallbackPath?: string;
  moduleName?: string;
}

export const RoleGuard: React.FC<RoleGuardProps> = ({
  children,
  allowedRoles,
  requiredPermission,
  fallbackPath = "/dashboard",
  moduleName = "this module",
}) => {
  const {
    role,
    loading,
    user,
    canAccessCRM,
    canAccessCMS,
    canManageUsers,
    canManageRoles,
  } = useAuth();
  const router = useRouter();

  const hasDynamicPermission =
    requiredPermission === "crm"
      ? canAccessCRM
      : requiredPermission === "cms"
      ? canAccessCMS
      : requiredPermission === "users"
      ? canManageUsers
      : requiredPermission === "roles"
      ? canManageRoles
      : false;

  const isAuthorized = allowedRoles.includes(role) || hasDynamicPermission;

  useEffect(() => {
    if (!loading && user && !isAuthorized) {
      const timer = setTimeout(() => {
        router.replace(fallbackPath);
      }, 1800);
      return () => clearTimeout(timer);
    }
  }, [loading, user, isAuthorized, router, fallbackPath]);

  if (loading) {
    return (
      <div className="flex min-h-[380px] w-full items-center justify-center">
        <div className="flex flex-col items-center gap-2.5">
          <Loader2 className="h-5 w-5 animate-spin text-pastel-lavender-ink" />
          <p className="text-xs font-medium text-ink-muted">Checking permissions…</p>
        </div>
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="flex min-h-[420px] w-full flex-col items-center justify-center p-6 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-pastel-peach-border bg-pastel-peach-bg text-pastel-peach-ink">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-base font-semibold text-ink">Access Restricted</h2>
        <p className="mt-1.5 max-w-sm text-xs text-ink-2">
          Your current role (<span className="font-mono font-medium text-ink">{role}</span>) does
          not have authorization to view {moduleName}.
        </p>
        <p className="mt-3 text-xs text-ink-muted">
          Redirecting to safe workspace…
        </p>
        <button
          type="button"
          onClick={() => router.replace(fallbackPath)}
          className="nf-btn-secondary mt-4"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  return <>{children}</>;
};
