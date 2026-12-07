"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import {
  getAdminSecurityStatusAction,
  updateAdminSecurityPasswordAction,
} from "@/app/actions/adminSecurityActions";
import type { AdminSecurityStatus } from "@/lib/adminSecurity";
import {
  ShieldCheck,
  ShieldAlert,
  KeyRound,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  UserPlus,
  Trash2,
  Copy,
  Check,
  RefreshCw,
  Clock,
  Sparkles,
} from "lucide-react";

const ADMIN_SETTINGS_SQL = `create table if not exists public.admin_settings (
  key text primary key,
  value text not null,
  updated_by text,
  updated_at timestamptz default now()
);

alter table public.admin_settings enable row level security;

drop policy if exists "Enable all on admin_settings" on public.admin_settings;
create policy "Enable all on admin_settings"
  on public.admin_settings
  for all
  to public
  using (true)
  with check (true);`;

export const AdminSecuritySettings: React.FC = () => {
  const { user, getIdToken } = useAuth();
  const { success, error: toastError, info } = useToast();

  const [status, setStatus] = useState<AdminSecurityStatus>({
    configured: false,
    tableMissing: false,
    updatedAt: null,
    updatedBy: null,
  });
  const [loadingStatus, setLoadingStatus] = useState(true);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  const fetchStatus = useCallback(async () => {
    setLoadingStatus(true);
    try {
      let data: AdminSecurityStatus | null = null;
      try {
        data = await getAdminSecurityStatusAction();
      } catch {
        const res = await fetch("/api/admin/security");
        if (res.ok) {
          data = await res.json();
        }
      }
      if (data) {
        setStatus(data);
      }
    } catch (err) {
      console.warn("Failed to load admin security status:", err);
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  const handleCopySql = () => {
    navigator.clipboard.writeText(ADMIN_SETTINGS_SQL);
    setCopiedSql(true);
    info("SQL Copied", "Run this snippet in your Supabase SQL Editor.");
    setTimeout(() => setCopiedSql(false), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (status.configured && !currentPassword.trim()) {
      toastError("Current Password Required", "Please enter your current admin security password.");
      return;
    }

    if (newPassword.length < 6) {
      toastError("Password Too Short", "New admin security password must be at least 6 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      toastError("Password Mismatch", "New Password and Confirm Password do not match.");
      return;
    }

    setSaving(true);
    try {
      const token = await getIdToken();
      if (!token) {
        throw new Error("Could not verify active Admin session. Please refresh and try again.");
      }

      const payload = {
        idToken: token,
        currentPassword: status.configured ? currentPassword : undefined,
        newPassword,
      };

      let res: { success: boolean; error?: string; tableMissing?: boolean } | null = null;
      try {
        res = await updateAdminSecurityPasswordAction(payload);
      } catch {
        // Fallback to REST API if server action fails due to transport/proxy error
        const apiRes = await fetch("/api/admin/security", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        res = await apiRes.json();
      }

      if (!res?.success) {
        throw new Error(res?.error || "Could not update admin security password.");
      }

      success(
        status.configured ? "Security Password Updated" : "Security Password Activated",
        "All member provisioning and deletion actions now require this Admin Security Password."
      );
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowCurrent(false);
      setShowNew(false);
      setShowConfirm(false);
      await fetchStatus();
    } catch (err: any) {
      toastError("Update Failed", err?.message || "Failed to update security password.");
    } finally {
      setSaving(false);
    }
  };

  const passwordsMatch = confirmPassword.length > 0 && newPassword === confirmPassword;
  const passwordsMismatch = confirmPassword.length > 0 && newPassword !== confirmPassword;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              Admin Security Vault
            </h1>
            <span className="rounded-md border border-pastel-peach-200 dark:border-pastel-peach-800/50 bg-pastel-peach-50 dark:bg-pastel-peach-950/40 px-2 py-0.5 text-xs font-semibold text-pastel-peach-500 dark:text-pastel-peach-400">
              Admin / CTO Exclusive
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-neutral-400">
            Configure the authorization password required whenever adding or deleting team members.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchStatus}
          disabled={loadingStatus}
          className="flex items-center gap-2 self-start rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-neutral-200 shadow-soft-sm transition-all hover:bg-slate-50 dark:hover:bg-neutral-700 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loadingStatus ? "animate-spin" : ""}`} />
          <span>Refresh Status</span>
        </button>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div
          className={`rounded-lg border p-4 shadow-soft-sm ${
            status.configured
              ? "border-pastel-mint-200 dark:border-pastel-mint-900/50 bg-pastel-mint-50/70 dark:bg-neutral-900/60"
              : "border-pastel-peach-200 dark:border-pastel-peach-900/50 bg-pastel-peach-50/70 dark:bg-neutral-900/60"
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-neutral-300">
            <span>Protection Status</span>
            {status.configured ? (
              <ShieldCheck className="h-4 w-4 text-pastel-mint-500" />
            ) : (
              <ShieldAlert className="h-4 w-4 text-pastel-peach-500" />
            )}
          </div>
          <p className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
            {loadingStatus
              ? "Checking..."
              : status.configured
              ? "Active & Enforced"
              : "Setup Required"}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-neutral-400">
            {status.configured
              ? "Salted scrypt hash stored securely"
              : "Set an admin password below to enable"}
          </p>
        </div>

        <div className="rounded-lg border border-pastel-lavender-200 dark:border-pastel-lavender-900/50 bg-pastel-lavender-50/70 dark:bg-neutral-900/60 p-4 shadow-soft-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-neutral-300">
            <span>Guarded Operations</span>
            <Lock className="h-4 w-4 text-pastel-lavender-500" />
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-md border border-pastel-lavender-200 dark:border-pastel-lavender-800/50 bg-white dark:bg-neutral-800 px-2 py-1 text-[11px] font-semibold text-slate-700 dark:text-neutral-200">
              <UserPlus className="h-3 w-3 text-pastel-lavender-500" />
              Add Member
            </span>
            <span className="inline-flex items-center gap-1 rounded-md border border-rose-200 dark:border-rose-800/50 bg-white dark:bg-neutral-800 px-2 py-1 text-[11px] font-semibold text-slate-700 dark:text-neutral-200">
              <Trash2 className="h-3 w-3 text-rose-500" />
              Delete Member
            </span>
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500 dark:text-neutral-400">
            Verified on both UI & server endpoints
          </p>
        </div>

        <div className="rounded-lg border border-pastel-sky-200 dark:border-pastel-sky-900/50 bg-pastel-sky-50/70 dark:bg-neutral-900/60 p-4 shadow-soft-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-neutral-300">
            <span>Last Password Update</span>
            <Clock className="h-4 w-4 text-pastel-sky-500" />
          </div>
          <p className="mt-2 text-sm font-bold text-slate-900 dark:text-white truncate">
            {status.updatedAt
              ? new Date(status.updatedAt).toLocaleString()
              : "Never configured"}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-neutral-400 truncate">
            {status.updatedBy ? `Updated by ${status.updatedBy}` : `Signed in as ${user?.email || "Admin"}`}
          </p>
        </div>
      </div>

      {/* Missing Supabase Table Notice */}
      {status.tableMissing && (
        <div className="rounded-lg border border-amber-300 dark:border-amber-800/60 bg-amber-50/80 dark:bg-amber-950/30 p-5 shadow-soft-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-amber-300 dark:border-amber-700 bg-white dark:bg-neutral-900 text-amber-500">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div className="space-y-1 text-xs">
                <h3 className="font-bold text-slate-900 dark:text-white">
                  Database Table Setup Required (`admin_settings`)
                </h3>
                <p className="text-slate-600 dark:text-neutral-300">
                  Run the SQL snippet below in your Supabase SQL Editor to create the{" "}
                  <code className="rounded bg-amber-100 dark:bg-amber-900/50 px-1 py-0.5 font-mono text-[11px]">
                    public.admin_settings
                  </code>{" "}
                  table, then click Refresh Status.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopySql}
              className="flex items-center gap-1.5 self-start rounded-md border border-amber-300 dark:border-amber-700 bg-white dark:bg-neutral-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-neutral-200 hover:bg-amber-100 dark:hover:bg-neutral-700"
            >
              {copiedSql ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedSql ? "Copied SQL" : "Copy SQL"}</span>
            </button>
          </div>
          <pre className="mt-3 overflow-x-auto rounded-md border border-amber-200 dark:border-amber-900/50 bg-slate-900 p-3 font-mono text-[11px] text-slate-100">
            {ADMIN_SETTINGS_SQL}
          </pre>
        </div>
      )}

      {/* Password Configuration Card */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-lg border border-slate-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 shadow-soft-sm">
          <div className="flex items-center gap-3 border-b border-slate-100 dark:border-neutral-800 pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-md border border-pastel-peach-200 dark:border-pastel-peach-800/50 bg-pastel-peach-100 dark:bg-pastel-peach-950/40 text-pastel-peach-500 shadow-soft-sm">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {status.configured
                  ? "Edit Admin Security Password"
                  : "Set Initial Admin Security Password"}
              </h2>
              <p className="text-xs text-slate-500 dark:text-neutral-400">
                {status.configured
                  ? "Enter your current security password before setting a new one."
                  : "Create a dedicated master password for authorizing team member creation and deletion."}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {status.configured && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1.5">
                  Current Admin Security Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type={showCurrent ? "text" : "password"}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current admin security password"
                    className="w-full rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 pl-9 pr-10 py-2 text-xs text-slate-800 dark:text-neutral-100 placeholder-slate-400 dark:placeholder-neutral-500 shadow-soft-sm focus:border-pastel-peach-400 focus:outline-none focus:ring-2 focus:ring-pastel-peach-100 dark:focus:ring-pastel-peach-950/40"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent(!showCurrent)}
                    tabIndex={-1}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-neutral-200"
                    title={showCurrent ? "Hide password" : "Show password"}
                  >
                    {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300">
                  {status.configured ? "New Admin Security Password" : "Admin Security Password"}
                </label>
                <span className="text-[10px] font-mono text-slate-400 dark:text-neutral-500">
                  min 6 characters
                </span>
              </div>
              <div className="relative">
                <KeyRound className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type={showNew ? "text" : "password"}
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 pl-9 pr-10 py-2 text-xs text-slate-800 dark:text-neutral-100 placeholder-slate-400 dark:placeholder-neutral-500 shadow-soft-sm focus:border-pastel-peach-400 focus:outline-none focus:ring-2 focus:ring-pastel-peach-100 dark:focus:ring-pastel-peach-950/40"
                />
                <button
                  type="button"
                  onClick={() => setShowNew(!showNew)}
                  tabIndex={-1}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-neutral-200"
                  title={showNew ? "Hide password" : "Show password"}
                >
                  {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1.5">
                Confirm Admin Security Password
              </label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type={showConfirm ? "text" : "password"}
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className={`w-full rounded-md border bg-white dark:bg-neutral-800 pl-9 pr-10 py-2 text-xs text-slate-800 dark:text-neutral-100 placeholder-slate-400 dark:placeholder-neutral-500 shadow-soft-sm focus:outline-none focus:ring-2 ${
                    passwordsMismatch
                      ? "border-rose-300 dark:border-rose-700 focus:border-rose-400 focus:ring-rose-100 dark:focus:ring-rose-950/40"
                      : passwordsMatch
                      ? "border-pastel-mint-300 dark:border-pastel-mint-700 focus:border-pastel-mint-400 focus:ring-pastel-mint-100 dark:focus:ring-pastel-mint-950/40"
                      : "border-slate-200 dark:border-neutral-700 focus:border-pastel-peach-400 focus:ring-pastel-peach-100 dark:focus:ring-pastel-peach-950/40"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  tabIndex={-1}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-neutral-200"
                  title={showConfirm ? "Hide password" : "Show password"}
                >
                  {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              {passwordsMatch && (
                <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-pastel-mint-600 dark:text-pastel-mint-400">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Passwords match</span>
                </div>
              )}
              {passwordsMismatch && (
                <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-rose-500">
                  <AlertCircle className="h-3.5 w-3.5" />
                  <span>Passwords do not match</span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end border-t border-slate-100 dark:border-neutral-800 pt-4">
              <button
                type="submit"
                disabled={saving || status.tableMissing || passwordsMismatch}
                className="flex items-center gap-2 rounded-md border border-pastel-peach-300 bg-pastel-peach-500 px-4 py-2 text-xs font-semibold text-white shadow-soft-sm transition-all duration-200 hover:bg-pastel-peach-400 disabled:opacity-50 active:scale-95"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>
                  {saving
                    ? "Saving..."
                    : status.configured
                    ? "Update Security Password"
                    : "Activate Security Password"}
                </span>
              </button>
            </div>
          </form>
        </div>

        {/* Security Architecture Info Card */}
        <div className="rounded-lg border border-pastel-lavender-200 dark:border-neutral-800 bg-pastel-lavender-50/50 dark:bg-neutral-900/60 p-5 shadow-soft-sm space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md border border-pastel-lavender-200 dark:border-pastel-lavender-800/50 bg-white dark:bg-neutral-800 text-pastel-lavender-500 shadow-soft-sm">
              <Sparkles className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              How Protection Works
            </h3>
          </div>

          <ul className="space-y-3 text-xs text-slate-600 dark:text-neutral-300">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pastel-mint-500" />
              <span>
                <strong className="text-slate-800 dark:text-neutral-100">Admin-Only Access:</strong>{" "}
                Only users with the <code className="font-mono text-[11px]">admin</code> role can access this vault or rotate the password.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pastel-mint-500" />
              <span>
                <strong className="text-slate-800 dark:text-neutral-100">Dual Enforcement:</strong>{" "}
                Adding or deleting any team member verifies the password on the server before mutating Firebase Auth or Supabase.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pastel-mint-500" />
              <span>
                <strong className="text-slate-800 dark:text-neutral-100">Salted Scrypt Storage:</strong>{" "}
                Passwords are never stored in plain text — each update generates a fresh 16-byte random salt and 64-byte scrypt digest.
              </span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};
