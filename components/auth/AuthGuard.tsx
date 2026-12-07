"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Loader2 } from "lucide-react";

export const AuthGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  if (loading) {
    return (
<<<<<<< HEAD
      <div className="flex min-h-screen w-full flex-col items-center justify-center bg-[#FAF9FD] dark:bg-[#0D0D0F]">
        <div className="flex flex-col items-center gap-3 rounded-lg border border-pastel-lavender-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-8 shadow-soft-lg">
          <Loader2 className="h-8 w-8 animate-spin text-pastel-lavender-500" />
          <p className="text-sm font-medium text-slate-600 dark:text-neutral-300">Verifying agency credentials...</p>
          <span className="font-mono text-xs text-slate-400 dark:text-neutral-500">teams.nexusforgeagency.in</span>
=======
      <div className="flex min-h-[100dvh] w-full flex-col items-center justify-center bg-[#FAF9FD] dark:bg-carbon-950 p-4">
        <div className="flex w-full max-w-xs flex-col items-center gap-3 rounded-lg border border-pastel-lavender-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-6 sm:p-8 text-center shadow-soft-lg">
          <Loader2 className="h-8 w-8 animate-spin text-pastel-lavender-500" />
          <p className="text-sm font-medium text-slate-600 dark:text-carbon-300">Verifying agency credentials...</p>
          <span className="font-mono text-xs text-slate-400 dark:text-carbon-500">teams.nexusforgeagency.in</span>
>>>>>>> main
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return <>{children}</>;
};

