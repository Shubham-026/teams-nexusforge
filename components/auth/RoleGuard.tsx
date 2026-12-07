"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { UserRole } from "@/lib/types";
import { ShieldAlert, Loader2 } from "lucide-react";

interface RoleGuardProps {
  children: React.ReactNode;
  allowedRoles: UserRole[];
  fallbackPath?: string;
  moduleName?: string;
}

export const RoleGuard: React.FC<RoleGuardProps> = ({
  children,
  allowedRoles,
  fallbackPath = "/dashboard",
  moduleName = "this module",
}) => {
  const { role, loading, user } = useAuth();
  const router = useRouter();

  const isAuthorized = allowedRoles.includes(role);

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
      <div className="flex min-h-[400px] w-full items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-6 w-6 animate-spin text-pastel-lavender-500" />
          <p className="text-xs font-medium text-slate-500 dark:text-carbon-400">Checking permissions...</p>
        </div>
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="flex min-h-[480px] w-full flex-col items-center justify-center p-6 text-center">
<<<<<<< HEAD
        <div className="flex h-14 w-14 items-center justify-center rounded-lg border border-pastel-peach-200 dark:border-pastel-peach-800/50 bg-pastel-peach-50 dark:bg-pastel-peach-950/40 text-pastel-peach-500 shadow-soft-sm">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h2 className="mt-4 text-base font-bold text-slate-800 dark:text-white">
          Access Restricted
        </h2>
        <p className="mt-1.5 max-w-sm text-xs text-slate-500 dark:text-neutral-400">
          Your current role (<span className="font-mono font-semibold text-slate-700 dark:text-neutral-200">{role}</span>) does not have authorization to view {moduleName}.
        </p>
        <p className="mt-4 font-mono text-[11px] text-slate-400 dark:text-neutral-500">
=======
        <div className="flex h-14 w-14 items-center justify-center rounded-lg border border-pastel-peach-200 dark:border-pastel-peach-400/30 bg-pastel-peach-50 dark:bg-pastel-peach-500/15 text-pastel-peach-500 dark:text-pastel-peach-300 shadow-soft-sm">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h2 className="mt-4 text-base font-bold text-slate-800 dark:text-carbon-100">
          Access Restricted
        </h2>
        <p className="mt-1.5 max-w-sm text-xs text-slate-500 dark:text-carbon-400">
          Your current role (<span className="font-mono font-semibold text-slate-700 dark:text-carbon-200">{role}</span>) does not have authorization to view {moduleName}.
        </p>
        <p className="mt-4 font-mono text-[11px] text-slate-400 dark:text-carbon-500">
>>>>>>> main
          Redirecting to safe workspace in a moment...
        </p>
        <button
          onClick={() => router.replace(fallbackPath)}
<<<<<<< HEAD
          className="mt-4 rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-3.5 py-1.5 text-xs font-medium text-slate-700 dark:text-neutral-200 shadow-soft-sm hover:bg-slate-50 dark:hover:bg-neutral-700 active:scale-95"
=======
          className="mt-4 rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-3.5 py-1.5 text-xs font-medium text-slate-700 dark:text-carbon-200 shadow-soft-sm hover:bg-slate-50 dark:hover:bg-carbon-800 active:scale-95"
>>>>>>> main
        >
          Return to Tasks Now
        </button>
      </div>
    );
  }

  return <>{children}</>;
};

