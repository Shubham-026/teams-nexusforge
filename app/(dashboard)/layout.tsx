"use client";

import React from "react";
import { TopNavShell } from "@/components/layout/TopNavShell";
import { AuthGuard } from "@/components/auth/AuthGuard";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard>
      <div className="min-h-[100dvh] w-full bg-canvas text-ink antialiased overflow-x-clip">
        <TopNavShell />
        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {children}
        </main>
      </div>
    </AuthGuard>
  );
}
