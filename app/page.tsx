"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (user) {
        router.replace("/dashboard");
      } else {
        router.replace("/login");
      }
    }
  }, [user, loading, router]);

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-canvas">
      <div className="h-5 w-5 animate-pulse rounded-md bg-[var(--tone-lavender-border)]" />
    </div>
  );
}
