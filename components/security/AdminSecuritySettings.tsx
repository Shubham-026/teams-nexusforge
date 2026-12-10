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
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  RefreshCw,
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
  const { getIdToken } = useAuth();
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
        if (res.ok) data = await res.json();
      }
      if (data) setStatus(data);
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
    info("SQL copied", "Run this snippet in your Supabase SQL Editor.");
    setTimeout(() => setCopiedSql(false), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (status.configured && !currentPassword.trim()) {
      toastError("Current password required", "Enter your current admin security password.");
      return;
    }

    if (newPassword.length < 6) {
      toastError("Password too short", "New admin password must be at least 6 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      toastError("Password mismatch", "New password and confirmation do not match.");
      return;
    }

    setSaving(true);
    try {
      const token = await getIdToken();
      if (!token) {
        throw new Error("Could not verify active Admin session. Refresh and retry.");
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
        status.configured ? "Security password updated" : "Security password activated",
        "Member provisioning and deletions now require this authorization password."
      );
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowCurrent(false);
      setShowNew(false);
      setShowConfirm(false);
      await fetchStatus();
    } catch (err: any) {
      toastError("Update failed", err?.message || "Failed to update security password.");
    } finally {
      setSaving(false);
    }
  };

  const passwordsMatch = confirmPassword.length > 0 && newPassword === confirmPassword;
  const passwordsMismatch = confirmPassword.length > 0 && newPassword !== confirmPassword;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-hairline pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold tracking-tight text-ink">
              Admin Security Vault
            </h2>
            <span className="nf-badge border-pastel-peach-border bg-pastel-peach-bg text-pastel-peach-ink">
              Admin / CTO Only
            </span>
          </div>
          <p className="mt-1 text-xs text-ink-2">
            Authorization password required whenever provisioning or removing team members.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchStatus}
          disabled={loadingStatus}
          className="nf-btn-secondary self-start"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loadingStatus ? "animate-spin" : ""}`} />
          <span>Refresh status</span>
        </button>
      </div>

      {/* Status Strip */}
      <div className="grid grid-cols-1 gap-4 border-b border-hairline pb-6 sm:grid-cols-3">
        <div>
          <p className="text-xs text-ink-muted">Vault Protection</p>
          <div className="mt-1.5 flex items-center gap-1.5">
            {loadingStatus ? (
              <span className="text-xs text-ink-muted">Checking…</span>
            ) : status.configured ? (
              <span className="nf-badge border-pastel-mint-border bg-pastel-mint-bg text-pastel-mint-ink">
                <ShieldCheck className="h-3.5 w-3.5" />
                Active
              </span>
            ) : (
              <span className="nf-badge border-pastel-amber-border bg-pastel-amber-bg text-pastel-amber-ink">
                <ShieldAlert className="h-3.5 w-3.5" />
                Not configured
              </span>
            )}
          </div>
        </div>

        <div>
          <p className="text-xs text-ink-muted">Last Updated</p>
          <p className="mt-1.5 font-mono text-xs text-ink">
            {status.updatedAt ? new Date(status.updatedAt).toLocaleString() : "Never"}
          </p>
        </div>

        <div>
          <p className="text-xs text-ink-muted">Updated By</p>
          <p className="mt-1.5 font-mono text-xs text-ink-2 truncate">
            {status.updatedBy || "System default"}
          </p>
        </div>
      </div>

      {status.tableMissing && (
        <div className="rounded-xl border border-pastel-peach-border bg-pastel-peach-bg p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-pastel-peach-ink" />
              <div>
                <p className="text-xs font-semibold text-ink">
                  Missing Supabase table: admin_settings
                </p>
                <p className="mt-0.5 text-xs text-ink-2">
                  Run the SQL below in Supabase SQL Editor, then refresh status.
                </p>
              </div>
            </div>
            <button type="button" onClick={handleCopySql} className="nf-btn-secondary">
              {copiedSql ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedSql ? "Copied" : "Copy SQL"}</span>
            </button>
          </div>
          <pre className="overflow-x-auto rounded-lg border border-hairline bg-surface-elevated p-3 font-mono text-[11px] text-ink">
            {ADMIN_SETTINGS_SQL}
          </pre>
        </div>
      )}

      {/* Password Update Form */}
      <form onSubmit={handleSubmit} className="max-w-lg space-y-4">
        <h3 className="text-sm font-semibold text-ink">
          {status.configured ? "Rotate Admin Security Password" : "Set Initial Security Password"}
        </h3>

        {status.configured && (
          <div>
            <label htmlFor="sec-current" className="mb-1 block text-xs font-medium text-ink-2">
              Current security password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-muted" />
              <input
                id="sec-current"
                type={showCurrent ? "text" : "password"}
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current authorization password"
                className="nf-input pl-9 pr-10"
              />
              <button
                type="button"
                onClick={() => setShowCurrent(!showCurrent)}
                aria-label={showCurrent ? "Hide current password" : "Show current password"}
                className="absolute right-2.5 top-2 text-ink-muted hover:text-ink"
              >
                {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
        )}

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label htmlFor="sec-new" className="text-xs font-medium text-ink-2">
              New authorization password
            </label>
            <span className="text-[11px] text-ink-muted">Minimum 6 characters</span>
          </div>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-muted" />
            <input
              id="sec-new"
              type={showNew ? "text" : "password"}
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Choose a strong admin secret"
              className="nf-input pl-9 pr-10"
            />
            <button
              type="button"
              onClick={() => setShowNew(!showNew)}
              aria-label={showNew ? "Hide new password" : "Show new password"}
              className="absolute right-2.5 top-2 text-ink-muted hover:text-ink"
            >
              {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="sec-confirm" className="mb-1 block text-xs font-medium text-ink-2">
            Confirm new password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-muted" />
            <input
              id="sec-confirm"
              type={showConfirm ? "text" : "password"}
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="nf-input pl-9 pr-10"
            />
            <button
              type="button"
              onClick={() => setShowConfirm(!showConfirm)}
              aria-label={showConfirm ? "Hide confirmation password" : "Show confirmation password"}
              className="absolute right-2.5 top-2 text-ink-muted hover:text-ink"
            >
              {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {passwordsMatch && (
            <p className="mt-1 flex items-center gap-1 text-[11px] text-pastel-mint-ink">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Passwords match
            </p>
          )}
          {passwordsMismatch && (
            <p className="mt-1 flex items-center gap-1 text-[11px] text-pastel-rose-ink">
              <AlertCircle className="h-3.5 w-3.5" />
              Passwords do not match
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="nf-btn-primary"
        >
          {saving ? "Saving…" : "Save security password"}
        </button>
      </form>
    </div>
  );
};
