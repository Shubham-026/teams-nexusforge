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
      <div className="flex min-h-[100dvh] w-full flex-col items-center justify-center bg-canvas p-4">
        <div className="nf-card flex w-full max-w-xs flex-col items-center gap-3 p-6 text-center">
          <Loader2 className="h-6 w-6 animate-spin text-pastel-lavender-ink" />
          <p className="text-sm font-medium text-ink">Verifying agency credentials…</p>
          <span className="font-mono text-xs text-ink-muted">teams.nexusforgeagency.in</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return <>{children}</>;
};
