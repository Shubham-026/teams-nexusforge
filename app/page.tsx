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
<<<<<<< HEAD
    <div className="flex min-h-screen items-center justify-center bg-[#FAF9FD] dark:bg-[#0D0D0F]">
=======
    <div className="flex min-h-screen items-center justify-center bg-[#FAF9FD] dark:bg-carbon-950">
>>>>>>> main
      <div className="h-6 w-6 animate-pulse rounded-md bg-pastel-lavender-400" />
    </div>
  );
}

