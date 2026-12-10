"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import {
  Mail,
  Lock,
  ArrowRight,
  AlertCircle,
  LockKeyhole,
  Eye,
  EyeOff,
  Moon,
  Sun,
} from "lucide-react";

export default function LoginPage() {
  const { user, signInWithGoogle, signInWithEmail, loading } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user && !loading) {
      router.push("/dashboard");
    }
  }, [user, loading, router]);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await signInWithEmail(email, password);
      router.push("/dashboard");
    } catch (err: any) {
      const msg = err?.message || "Authentication failed";
      if (
        msg.includes("auth/invalid-credential") ||
        msg.includes("auth/user-not-found") ||
        msg.includes("auth/wrong-password")
      ) {
        setError("Invalid credentials. Verify your agency email and password.");
      } else if (msg.includes("auth/too-many-requests")) {
        setError("Too many failed attempts. Wait a few minutes before retrying.");
      } else {
        setError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleAuth = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await signInWithGoogle();
      router.push("/dashboard");
    } catch (err: any) {
      if (!err?.message?.includes("auth/popup-closed-by-user")) {
        setError(err?.message || "Google sign-in was unsuccessful");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col justify-between bg-canvas px-4 py-6 sm:px-8">
      {/* Top minimal utility bar */}
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-md border border-hairline bg-white">
            <img
              src="/logo.jpeg"
              alt="NexusForge Agency"
              width={28}
              height={28}
              className="h-full w-full object-contain p-0.5"
            />
          </span>
          <span className="text-sm font-semibold tracking-tight text-ink">
            NexusForge
          </span>
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? "Switch to pastel light mode" : "Switch to dark mode"}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-hairline bg-surface-elevated text-ink-2 transition-colors hover:border-hairline-strong hover:text-ink"
        >
          {isDark ? <Sun className="h-4 w-4 text-pastel-amber-ink" /> : <Moon className="h-4 w-4" />}
        </button>
      </header>

      {/* Main Centered Architectural Auth Sheet */}
      <main className="mx-auto my-8 w-full max-w-[400px]">
        <div className="nf-card p-6 sm:p-8">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl border border-hairline bg-white">
              <img
                src="/logo.jpeg"
                alt="NexusForge Agency"
                width={48}
                height={48}
                className="h-full w-full object-contain p-1"
              />
            </div>

            <h1 className="mt-4 text-lg font-semibold tracking-tight text-ink">
              Sign in to NexusForge
            </h1>
            <p className="mt-1 text-xs text-ink-2">
              Use your verified agency credentials to access your team hub.
            </p>
          </div>

          {error && (
            <div className="mt-5 flex items-start gap-2 rounded-lg border border-pastel-rose-border bg-pastel-rose-bg p-3 text-xs text-pastel-rose-ink">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-6">
            <button
              onClick={handleGoogleAuth}
              disabled={submitting}
              type="button"
              className="nf-btn-secondary w-full min-h-[40px] text-xs font-semibold"
            >
              <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>
          </div>

          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-hairline" />
            </div>
            <div className="relative flex justify-center text-[11px]">
              <span className="bg-surface-elevated px-2.5 text-ink-muted">
                or email and password
              </span>
            </div>
          </div>

          <form onSubmit={handleEmailAuth} className="space-y-3.5">
            <div>
              <label htmlFor="login-email" className="mb-1 block text-xs font-medium text-ink-2">
                Agency email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-muted" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@nexusforgeagency.in"
                  className="nf-input pl-9"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="mb-1 block text-xs font-medium text-ink-2">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-muted" />
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="nf-input pl-9 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-2 flex h-6 w-6 items-center justify-center rounded text-ink-muted transition-colors hover:text-ink"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="nf-btn-primary w-full min-h-[40px] text-xs font-semibold"
            >
              <span>{submitting ? "Authenticating…" : "Sign in"}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </form>

          <div className="mt-6 flex items-start gap-2 border-t border-hairline pt-4 text-[11px] leading-relaxed text-ink-muted">
            <LockKeyhole className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              Internal workspace only. Member accounts are provisioned by Admin.
            </span>
          </div>
        </div>
      </main>

      <footer className="mx-auto w-full max-w-5xl text-center text-[11px] text-ink-muted">
        <span className="font-mono">teams.nexusforgeagency.in</span>
      </footer>
    </div>
  );
}
