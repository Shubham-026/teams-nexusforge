"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { useTheme } from "@/context/ThemeContext";
import { updateCurrentUserProfile } from "@/lib/supabase";
import {
  firebaseUpdatePassword,
  firebaseUpdateProfile,
  EmailAuthProvider,
  reauthenticateWithCredential,
  auth,
} from "@/lib/firebase";
import { UserRole } from "@/lib/types";
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  Lock,
  Moon,
  Sun,
  Shield,
} from "lucide-react";

export const ProfileManagement: React.FC = () => {
  const { user, teamMember, role, refreshProfile, canAccessCRM, canAccessCMS, canManageUsers, canManageRoles, isAdmin } =
    useAuth();
  const { theme, setTheme } = useTheme();
  const { success, error: toastError, info } = useToast();

  const [name, setName] = useState(teamMember?.name || user?.displayName || "");
  const [initials, setInitials] = useState(teamMember?.avatar_initials || "NF");
  const [color, setColor] = useState(teamMember?.color || "lavender");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);

  const [copiedUid, setCopiedUid] = useState(false);

  useEffect(() => {
    if (teamMember) {
      setName(teamMember.name);
      setInitials(teamMember.avatar_initials || "NF");
      setColor(teamMember.color || "lavender");
    } else if (user) {
      setName(user.displayName || user.email?.split("@")[0] || "");
    }
  }, [teamMember, user]);

  const isGoogleUser = user?.providerData?.some((p) => p.providerId === "google.com");

  const roleTitles: Record<UserRole, string> = {
    admin: "Admin / CTO",
    ceo: "CEO (Executive)",
    sales_manager: "Sales Manager",
    lead_manager: "Lead Manager",
    member: "Team Member",
  };

  const colorThemes = [
    {
      id: "lavender",
      name: "Lavender",
      tone: "border-pastel-lavender-border bg-pastel-lavender-bg text-pastel-lavender-ink",
    },
    {
      id: "mint",
      name: "Sage Mint",
      tone: "border-pastel-mint-border bg-pastel-mint-bg text-pastel-mint-ink",
    },
    {
      id: "peach",
      name: "Peach",
      tone: "border-pastel-peach-border bg-pastel-peach-bg text-pastel-peach-ink",
    },
    {
      id: "sky",
      name: "Sky Blue",
      tone: "border-pastel-sky-border bg-pastel-sky-bg text-pastel-sky-ink",
    },
  ];

  const handleCopyUid = () => {
    if (user?.uid) {
      navigator.clipboard.writeText(user.uid);
      setCopiedUid(true);
      setTimeout(() => setCopiedUid(false), 2000);
      info("Copied", "Firebase UID copied to clipboard");
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!name.trim()) {
      toastError("Validation error", "Full name cannot be empty");
      return;
    }

    setSavingProfile(true);
    try {
      if (auth.currentUser) {
        await firebaseUpdateProfile(auth.currentUser, {
          displayName: name.trim(),
        });
      }

      const cleanInitials = (initials.trim() || name.slice(0, 2)).toUpperCase();
      await updateCurrentUserProfile(
        user.uid,
        {
          name: name.trim(),
          avatar_initials: cleanInitials,
          color,
        },
        user.email
      );

      await refreshProfile();
      success("Profile updated", "Your profile changes are live.");
    } catch (err: any) {
      toastError("Update failed", err?.message || "Failed to save profile changes");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !user.email) return;

    if (newPassword.length < 6) {
      toastError("Validation error", "New password must be at least 6 characters");
      return;
    }

    if (newPassword !== confirmPassword) {
      toastError("Validation error", "New passwords do not match");
      return;
    }

    if (!currentPassword) {
      toastError("Validation error", "Enter your current password to confirm");
      return;
    }

    setUpdatingPassword(true);
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) throw new Error("No active authenticated session");

      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(currentUser, credential);
      await firebaseUpdatePassword(currentUser, newPassword);

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      success("Password changed", "Your credentials have been updated.");
    } catch (err: any) {
      const msg = err?.message || "Failed to update password";
      if (msg.includes("auth/wrong-password") || msg.includes("auth/invalid-credential")) {
        toastError("Authentication failed", "Current password is incorrect");
      } else {
        toastError("Update failed", msg);
      }
    } finally {
      setUpdatingPassword(false);
    }
  };

  return (
    <div className="space-y-10">
      {/* Header Summary */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-hairline pb-5">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-pastel-lavender-border bg-pastel-lavender-bg text-sm font-semibold text-pastel-lavender-ink">
            {initials || "NF"}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold tracking-tight text-ink">
                {teamMember?.name || user?.displayName || "Team Member"}
              </h2>
              <span className="nf-badge border-pastel-lavender-border bg-pastel-lavender-bg text-pastel-lavender-ink">
                {roleTitles[role] || role}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-ink-2">{user?.email}</p>
          </div>
        </div>

        {user?.uid && (
          <button
            type="button"
            onClick={handleCopyUid}
            className="nf-btn-secondary self-start sm:self-auto"
          >
            {copiedUid ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span className="font-mono text-[11px]">{user.uid.slice(0, 10)}…</span>
          </button>
        )}
      </div>

      {/* Appearance & Identity */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h3 className="text-sm font-semibold text-ink">Appearance &amp; Identity</h3>
          <p className="mt-1 text-xs text-ink-muted leading-relaxed">
            Switch between Warm Alabaster pastel light mode and Obsidian Charcoal dark mode, and customize your badge initials.
          </p>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-5 lg:col-span-8 max-w-xl">
          <div>
            <span className="mb-2 block text-xs font-medium text-ink-2">Theme mode</span>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setTheme("light")}
                className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-medium transition-colors ${
                  theme === "light"
                    ? "border-pastel-lavender-border bg-pastel-lavender-bg text-pastel-lavender-ink"
                    : "border-hairline bg-surface-elevated text-ink-2 hover:text-ink"
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                <span>Pastel Light</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme("dark")}
                className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-medium transition-colors ${
                  theme === "dark"
                    ? "border-pastel-lavender-border bg-pastel-lavender-bg text-pastel-lavender-ink"
                    : "border-hairline bg-surface-elevated text-ink-2 hover:text-ink"
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                <span>Obsidian Dark</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="prof-name" className="mb-1 block text-xs font-medium text-ink-2">
                Full name
              </label>
              <input
                id="prof-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="nf-input"
              />
            </div>

            <div>
              <label htmlFor="prof-initials" className="mb-1 block text-xs font-medium text-ink-2">
                Initials
              </label>
              <input
                id="prof-initials"
                type="text"
                maxLength={2}
                value={initials}
                onChange={(e) => setInitials(e.target.value.toUpperCase())}
                className="nf-input font-mono uppercase"
              />
            </div>
          </div>

          <div>
            <span className="mb-2 block text-xs font-medium text-ink-2">Badge accent</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {colorThemes.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setColor(c.id)}
                  className={`flex items-center justify-center rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors ${
                    color === c.id
                      ? c.tone
                      : "border-hairline bg-surface-elevated text-ink-2 hover:text-ink"
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          <button type="submit" disabled={savingProfile} className="nf-btn-primary">
            {savingProfile ? "Saving…" : "Save identity"}
          </button>
        </form>
      </div>

      {/* Account Password */}
      <div className="grid grid-cols-1 gap-8 border-t border-hairline pt-8 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h3 className="text-sm font-semibold text-ink">Password &amp; Sign-in</h3>
          <p className="mt-1 text-xs text-ink-muted leading-relaxed">
            Manage your authentication credentials for this internal workspace.
          </p>
        </div>

        <div className="lg:col-span-8 max-w-xl">
          {isGoogleUser ? (
            <div className="rounded-xl border border-hairline bg-surface p-4 text-xs text-ink-2">
              Signed in via <strong className="font-semibold text-ink">Google Workspace SSO</strong>. Manage password changes in your Google account settings.
            </div>
          ) : (
            <form onSubmit={handleUpdatePassword} className="space-y-3.5">
              <div>
                <label htmlFor="prof-curr-pw" className="mb-1 block text-xs font-medium text-ink-2">
                  Current password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-muted" />
                  <input
                    id="prof-curr-pw"
                    type={showCurrentPassword ? "text" : "password"}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="nf-input pl-9 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    aria-label="Toggle current password"
                    className="absolute right-2.5 top-2 text-ink-muted hover:text-ink"
                  >
                    {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="prof-new-pw" className="mb-1 block text-xs font-medium text-ink-2">
                    New password
                  </label>
                  <div className="relative">
                    <input
                      id="prof-new-pw"
                      type={showNewPassword ? "text" : "password"}
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="nf-input pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      aria-label="Toggle new password"
                      className="absolute right-2.5 top-2 text-ink-muted hover:text-ink"
                    >
                      {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="prof-conf-pw" className="mb-1 block text-xs font-medium text-ink-2">
                    Confirm password
                  </label>
                  <div className="relative">
                    <input
                      id="prof-conf-pw"
                      type={showConfirmPassword ? "text" : "password"}
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="nf-input pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      aria-label="Toggle confirmation password"
                      className="absolute right-2.5 top-2 text-ink-muted hover:text-ink"
                    >
                      {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <button type="submit" disabled={updatingPassword} className="nf-btn-secondary">
                {updatingPassword ? "Updating…" : "Update password"}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* RBAC Matrix */}
      <div className="grid grid-cols-1 gap-8 border-t border-hairline pt-8 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h3 className="text-sm font-semibold text-ink">Active Permissions</h3>
          <p className="mt-1 text-xs text-ink-muted leading-relaxed">
            Authorized modules granted to your role inside NexusForge.
          </p>
        </div>

        <div className="lg:col-span-8">
          <div className="divide-y divide-hairline border-y border-hairline">
            {[
              { label: "Tasks & Deliverables Board", enabled: true },
              { label: "Growth Hub (Sales CRM & Cold Outreach)", enabled: canAccessCRM },
              { label: "Website Content CMS", enabled: Boolean(isAdmin || canAccessCMS) },
              { label: "Team Directory & Role Governance", enabled: Boolean(canManageUsers || canManageRoles) },
            ].map((item) => (
              <div key={item.label} className="flex items-center justify-between py-3 text-xs">
                <span className="flex items-center gap-2 font-medium text-ink">
                  <Shield className="h-3.5 w-3.5 text-ink-muted" />
                  {item.label}
                </span>
                <span
                  className={`nf-badge ${
                    item.enabled
                      ? "border-pastel-mint-border bg-pastel-mint-bg text-pastel-mint-ink"
                      : "border-hairline bg-surface text-ink-muted"
                  }`}
                >
                  {item.enabled ? "Authorized" : "Restricted"}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
