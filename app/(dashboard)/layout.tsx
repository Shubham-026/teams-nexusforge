"use client";

import React, { useState } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";
import { AuthGuard } from "@/components/auth/AuthGuard";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <AuthGuard>
<<<<<<< HEAD
      <div className="flex h-screen w-full overflow-hidden bg-[#FAF9FD] dark:bg-[#0D0D0F] text-slate-800 dark:text-neutral-100 antialiased">
        {/* Fixed Unscrollable Sidebar */}
        <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />
=======
      <div className="flex min-h-[100dvh] w-full flex-col md:flex-row md:h-[100dvh] md:overflow-hidden bg-[#FAF9FD] dark:bg-carbon-950 text-slate-800 dark:text-carbon-100 antialiased transition-colors duration-200">
        {/* Desktop-only Sidebar (Hidden on mobile; mobile uses top navigation bar) */}
        <Sidebar
          collapsed={collapsed}
          onToggle={() => setCollapsed(!collapsed)}
        />
>>>>>>> main

        {/* Main Content Area */}
        <div className="flex flex-1 flex-col min-w-0 md:h-[100dvh] md:overflow-hidden">
          {/* Top Header & Mobile Top Nav */}
          <Header />

          {/* Page Body */}
          <main className="flex-1 p-3.5 sm:p-6 md:p-8 md:overflow-y-auto overflow-x-hidden">
            <div className="mx-auto max-w-7xl">{children}</div>
          </main>
        </div>
      </div>
    </AuthGuard>
  );
}

