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
  User,
  Shield,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Sparkles,
  Lock,
  Copy,
  Check,
  Briefcase,
  Users,
  FileText,
  Kanban,
  Palette,
  ExternalLink,
  Sun,
  Moon,
} from "lucide-react";

export const ProfileManagement: React.FC = () => {
  const { user, teamMember, role, refreshProfile } = useAuth();
  const { theme, setTheme } = useTheme();
  const { success, error: toastError, info } = useToast();

  // Profile Information State
  const [name, setName] = useState(teamMember?.name || user?.displayName || "");
  const [initials, setInitials] = useState(teamMember?.avatar_initials || "NF");
  const [color, setColor] = useState(teamMember?.color || "lavender");
  const [savingProfile, setSavingProfile] = useState(false);

  // Password Management State
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);

  // Copied UID state
  const [copiedUid, setCopiedUid] = useState(false);

  // Synchronize state when teamMember loads
  useEffect(() => {
    if (teamMember) {
      setName(teamMember.name);
      setInitials(teamMember.avatar_initials || "NF");
      setColor(teamMember.color || "lavender");
    } else if (user) {
      setName(user.displayName || user.email?.split("@")[0] || "");
    }
  }, [teamMember, user]);

  const isGoogleUser = user?.providerData?.some(
    (p) => p.providerId === "google.com"
  );

  const roleTitles: Record<UserRole, string> = {
    admin: "Admin / CTO",
    ceo: "CEO (Executive)",
    sales_manager: "Sales Manager",
    lead_manager: "Lead Manager",
    member: "Team Member",
  };

  const roleBadgeStyles: Record<UserRole, string> = {
<<<<<<< HEAD
    admin: "bg-pastel-lavender-100 dark:bg-pastel-lavender-950/60 text-pastel-lavender-600 dark:text-pastel-lavender-300 border-pastel-lavender-200 dark:border-pastel-lavender-800/60",
    ceo: "bg-pastel-peach-100 dark:bg-pastel-peach-950/60 text-pastel-peach-600 dark:text-pastel-peach-300 border-pastel-peach-200 dark:border-pastel-peach-800/60",
    sales_manager: "bg-pastel-sky-100 dark:bg-pastel-sky-950/60 text-pastel-sky-600 dark:text-pastel-sky-300 border-pastel-sky-200 dark:border-pastel-sky-800/60",
    lead_manager: "bg-pastel-mint-100 dark:bg-pastel-mint-950/60 text-pastel-mint-600 dark:text-pastel-mint-300 border-pastel-mint-200 dark:border-pastel-mint-800/60",
    member: "bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-300 border-slate-200 dark:border-neutral-700",
=======
    admin: "bg-pastel-lavender-100 dark:bg-pastel-lavender-500/15 text-pastel-lavender-500 dark:text-pastel-lavender-300 border-pastel-lavender-200 dark:border-pastel-lavender-400/30",
    ceo: "bg-pastel-peach-100 dark:bg-pastel-peach-500/15 text-pastel-peach-500 dark:text-pastel-peach-300 border-pastel-peach-200 dark:border-pastel-peach-400/30",
    sales_manager: "bg-pastel-sky-100 dark:bg-pastel-sky-500/15 text-pastel-sky-500 dark:text-pastel-sky-300 border-pastel-sky-200 dark:border-pastel-sky-400/30",
    lead_manager: "bg-pastel-mint-100 dark:bg-pastel-mint-500/15 text-pastel-mint-500 dark:text-pastel-mint-300 border-pastel-mint-200 dark:border-pastel-mint-400/30",
    member: "bg-slate-100 dark:bg-carbon-800 text-slate-600 dark:text-carbon-300 border-slate-200 dark:border-carbon-700",
>>>>>>> main
  };

  const colorThemes = [
    {
      id: "lavender",
      name: "Pastel Lavender",
<<<<<<< HEAD
      bgClass: "bg-pastel-lavender-100 dark:bg-pastel-lavender-950/60",
      borderClass: "border-pastel-lavender-200 dark:border-pastel-lavender-800/60",
      textClass: "text-pastel-lavender-600 dark:text-pastel-lavender-300",
=======
      bgClass: "bg-pastel-lavender-100 dark:bg-pastel-lavender-500/20",
      borderClass: "border-pastel-lavender-200 dark:border-pastel-lavender-400/30",
      textClass: "text-pastel-lavender-500 dark:text-pastel-lavender-300",
>>>>>>> main
      activeRing: "ring-pastel-lavender-400",
    },
    {
      id: "mint",
      name: "Pastel Mint",
<<<<<<< HEAD
      bgClass: "bg-pastel-mint-100 dark:bg-pastel-mint-950/60",
      borderClass: "border-pastel-mint-200 dark:border-pastel-mint-800/60",
      textClass: "text-pastel-mint-600 dark:text-pastel-mint-300",
=======
      bgClass: "bg-pastel-mint-100 dark:bg-pastel-mint-500/20",
      borderClass: "border-pastel-mint-200 dark:border-pastel-mint-400/30",
      textClass: "text-pastel-mint-500 dark:text-pastel-mint-300",
>>>>>>> main
      activeRing: "ring-pastel-mint-400",
    },
    {
      id: "peach",
      name: "Pastel Peach",
<<<<<<< HEAD
      bgClass: "bg-pastel-peach-100 dark:bg-pastel-peach-950/60",
      borderClass: "border-pastel-peach-200 dark:border-pastel-peach-800/60",
      textClass: "text-pastel-peach-600 dark:text-pastel-peach-300",
=======
      bgClass: "bg-pastel-peach-100 dark:bg-pastel-peach-500/20",
      borderClass: "border-pastel-peach-200 dark:border-pastel-peach-400/30",
      textClass: "text-pastel-peach-500 dark:text-pastel-peach-300",
>>>>>>> main
      activeRing: "ring-pastel-peach-400",
    },
    {
      id: "sky",
      name: "Pastel Sky",
<<<<<<< HEAD
      bgClass: "bg-pastel-sky-100 dark:bg-pastel-sky-950/60",
      borderClass: "border-pastel-sky-200 dark:border-pastel-sky-800/60",
      textClass: "text-pastel-sky-600 dark:text-pastel-sky-300",
=======
      bgClass: "bg-pastel-sky-100 dark:bg-pastel-sky-500/20",
      borderClass: "border-pastel-sky-200 dark:border-pastel-sky-400/30",
      textClass: "text-pastel-sky-500 dark:text-pastel-sky-300",
>>>>>>> main
      activeRing: "ring-pastel-sky-400",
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
      toastError("Validation Error", "Full Name cannot be empty");
      return;
    }

    setSavingProfile(true);
    try {
      // 1. Update Firebase Auth Display Name
      if (auth.currentUser) {
        await firebaseUpdateProfile(auth.currentUser, {
          displayName: name.trim(),
        });
      }

      // 2. Update Supabase team_members profile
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
      success("Profile Updated", "Your profile details have been saved successfully");
    } catch (err: any) {
      console.error("Profile update error:", err);
      toastError("Update Failed", err?.message || "Failed to save profile changes");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !user.email) return;

    if (newPassword.length < 6) {
      toastError("Validation Error", "New password must be at least 6 characters");
      return;
    }

    if (newPassword !== confirmPassword) {
      toastError("Validation Error", "New passwords do not match");
      return;
    }

    if (!currentPassword) {
      toastError("Validation Error", "Please enter your current password to confirm");
      return;
    }

    setUpdatingPassword(true);
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) throw new Error("No active authenticated session");

      // 1. Re-authenticate user with current password
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(currentUser, credential);

      // 2. Update to new password
      await firebaseUpdatePassword(currentUser, newPassword);

      // Reset password form fields
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      success("Password Changed", "Your password has been updated securely");
    } catch (err: any) {
      console.error("Password update error:", err);
      const msg = err?.message || "Failed to update password";
      if (msg.includes("auth/wrong-password") || msg.includes("auth/invalid-credential")) {
        toastError("Authentication Failed", "Current password is incorrect");
      } else if (msg.includes("auth/requires-recent-login")) {
        toastError(
          "Session Expired",
          "For security, please sign out and sign back in before changing your password"
        );
      } else {
        toastError("Update Failed", msg);
      }
    } finally {
      setUpdatingPassword(false);
    }
  };

  const currentColorTheme =
    colorThemes.find((c) => c.id === color) || colorThemes[0];

  const passwordsMatch = confirmPassword.length > 0 && newPassword === confirmPassword;
  const passwordsMismatch = confirmPassword.length > 0 && newPassword !== confirmPassword;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
<<<<<<< HEAD
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
=======
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-carbon-100">
>>>>>>> main
              Account & Profile Settings
            </h1>
            <span
              className={`rounded-md border px-2 py-0.5 text-xs font-semibold ${
                roleBadgeStyles[role] || roleBadgeStyles.member
              }`}
            >
              {roleTitles[role] || "Member"}
            </span>
          </div>
<<<<<<< HEAD
          <p className="mt-1 text-xs text-slate-500 dark:text-neutral-400">
=======
          <p className="mt-1 text-xs text-slate-500 dark:text-carbon-400">
>>>>>>> main
            Manage your personal profile, customize your agency badge, and update your security credentials.
          </p>
        </div>
      </div>

      {/* Profile Overview Hero Card (Strict soft square rounded-lg) */}
<<<<<<< HEAD
      <div className="rounded-lg border border-pastel-lavender-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 shadow-soft-sm transition-all duration-300 hover:shadow-soft-md">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
=======
      <div className="rounded-lg border border-pastel-lavender-200/80 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-4 sm:p-6 shadow-soft-sm transition-all duration-300 hover:shadow-soft-md">
        <div className="flex flex-col gap-5 sm:gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 min-w-0">
>>>>>>> main
            {/* Live Avatar Preview (Strict soft square rounded-lg) */}
            <div
              className={`flex h-14 w-14 sm:h-16 sm:w-16 shrink-0 items-center justify-center rounded-lg border text-xl font-bold shadow-soft-sm transition-all duration-300 ${currentColorTheme.bgClass} ${currentColorTheme.borderClass} ${currentColorTheme.textClass}`}
            >
              {initials || "NF"}
            </div>

<<<<<<< HEAD
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {name || "Team Member"}
                </h2>
                <span className="flex items-center gap-1 rounded-md border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-800 px-2 py-0.5 text-[11px] font-medium text-slate-500 dark:text-neutral-300">
                  <Shield className="h-3 w-3 text-pastel-lavender-500" />
                  <span>{roleTitles[role] || "Member"}</span>
                </span>
              </div>
              <p className="mt-0.5 font-mono text-xs text-slate-500 dark:text-neutral-400">
=======
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-slate-900 dark:text-carbon-100">
                  {name || "Team Member"}
                </h2>
                <span className="flex items-center gap-1 rounded-md border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-2 py-0.5 text-[11px] font-medium text-slate-500 dark:text-carbon-300">
                  <Shield className="h-3 w-3 text-pastel-lavender-500 dark:text-pastel-lavender-300" />
                  <span>{roleTitles[role] || "Member"}</span>
                </span>
              </div>
              <p className="mt-0.5 font-mono text-xs text-slate-500 dark:text-carbon-400 break-all">
>>>>>>> main
                {user?.email || "verified-member@nexusforgeagency.in"}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyUid}
<<<<<<< HEAD
                  className="flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-800 px-2 py-1 text-[11px] font-mono text-slate-600 dark:text-neutral-300 transition-all hover:bg-slate-100 dark:hover:bg-neutral-700 hover:text-slate-900 dark:hover:text-white active:scale-95"
=======
                  className="flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-carbon-700 bg-slate-50 dark:bg-carbon-800 px-2 py-1 text-[11px] font-mono text-slate-600 dark:text-carbon-300 transition-all hover:bg-slate-100 dark:hover:bg-carbon-700 hover:text-slate-900 dark:hover:text-white active:scale-95"
>>>>>>> main
                  title="Click to copy UID"
                >
                  {copiedUid ? (
                    <Check className="h-3 w-3 text-pastel-mint-500 dark:text-pastel-mint-300" />
                  ) : (
                    <Copy className="h-3 w-3 text-slate-400 dark:text-carbon-500" />
                  )}
                  <span>UID: {user?.uid?.slice(0, 10)}...</span>
                </button>
<<<<<<< HEAD
                <span className="rounded-md border border-pastel-mint-200 dark:border-pastel-mint-800/60 bg-pastel-mint-50 dark:bg-pastel-mint-950/40 px-2 py-0.5 text-[10px] font-medium text-pastel-mint-600 dark:text-pastel-mint-400">
=======
                <span className="rounded-md border border-pastel-mint-200 dark:border-pastel-mint-400/30 bg-pastel-mint-50 dark:bg-pastel-mint-500/15 px-2 py-0.5 text-[10px] font-medium text-pastel-mint-500 dark:text-pastel-mint-300">
>>>>>>> main
                  Verified Agency Access
                </span>
              </div>
            </div>
          </div>

          {/* Subdomain Pill / Agency Info */}
<<<<<<< HEAD
          <div className="rounded-md border border-slate-200/80 dark:border-neutral-800 bg-slate-50/80 dark:bg-neutral-800/60 p-3 text-left sm:text-right">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-neutral-500">
              Agency Domain
            </p>
            <p className="font-mono text-xs font-semibold text-slate-700 dark:text-neutral-200">
              teams.nexusforgeagency.in
            </p>
            <p className="mt-1 text-[11px] text-slate-400 dark:text-neutral-500">
=======
          <div className="rounded-md border border-slate-200/80 dark:border-carbon-800 bg-slate-50/80 dark:bg-carbon-950/60 p-3 text-left sm:text-right">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-carbon-500">
              Agency Domain
            </p>
            <p className="font-mono text-xs font-semibold text-slate-700 dark:text-carbon-200">
              teams.nexusforgeagency.in
            </p>
            <p className="mt-1 text-[11px] text-slate-400 dark:text-carbon-500">
>>>>>>> main
              RBAC synced with Firebase Auth & Supabase
            </p>
          </div>
        </div>
      </div>

      {/* Interface Appearance Selector */}
      <div className="rounded-lg border border-pastel-lavender-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 shadow-soft-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-md border border-pastel-lavender-200 dark:border-pastel-lavender-800/60 bg-pastel-lavender-50 dark:bg-pastel-lavender-950/50 text-pastel-lavender-500">
              <Palette className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Interface Mode</h3>
              <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                Choose Light or Dark theme — saved automatically across pages and reloads.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTheme("light")}
              className={`flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-all ${
                theme === "light"
                  ? "border-pastel-lavender-400 bg-pastel-lavender-50 dark:bg-pastel-lavender-950/50 text-pastel-lavender-600 dark:text-pastel-lavender-300 ring-1 ring-pastel-lavender-300"
                  : "border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-600 dark:text-neutral-300 hover:bg-slate-50 dark:hover:bg-neutral-700"
              }`}
            >
              <Sun className="h-3.5 w-3.5 text-amber-500" />
              <span>Light Mode</span>
            </button>
            <button
              type="button"
              onClick={() => setTheme("dark")}
              className={`flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-all ${
                theme === "dark"
                  ? "border-pastel-lavender-400 bg-pastel-lavender-50 dark:bg-pastel-lavender-950/50 text-pastel-lavender-600 dark:text-pastel-lavender-300 ring-1 ring-pastel-lavender-400"
                  : "border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-600 dark:text-neutral-300 hover:bg-slate-50 dark:hover:bg-neutral-700"
              }`}
            >
              <Moon className="h-3.5 w-3.5 text-pastel-lavender-500" />
              <span>Dark Mode</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Card 1: Personal Profile Information */}
<<<<<<< HEAD
        <div className="rounded-lg border border-pastel-lavender-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 shadow-soft-sm transition-all duration-300 hover:shadow-soft-md">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-neutral-800 pb-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-md border border-pastel-lavender-200 dark:border-pastel-lavender-800/50 bg-pastel-lavender-50 dark:bg-pastel-lavender-950/40 text-pastel-lavender-500 shadow-soft-sm">
              <User className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Personal Information
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-neutral-400">
=======
        <div className="rounded-lg border border-pastel-lavender-200/80 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-4 sm:p-6 shadow-soft-sm transition-all duration-300 hover:shadow-soft-md">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-carbon-800 pb-4">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-pastel-lavender-200 dark:border-pastel-lavender-400/30 bg-pastel-lavender-50 dark:bg-pastel-lavender-500/15 text-pastel-lavender-500 dark:text-pastel-lavender-300 shadow-soft-sm">
              <User className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-carbon-100">
                Personal Information
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-carbon-400">
>>>>>>> main
                Update how your name and initials appear on tasks and agency boards.
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
            {/* Display Name */}
            <div>
<<<<<<< HEAD
              <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1">
=======
              <label className="block text-xs font-semibold text-slate-700 dark:text-carbon-300 mb-1">
>>>>>>> main
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  const generated = e.target.value
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase();
                  if (generated) setInitials(generated);
                }}
                placeholder="e.g. Shubham Gupta"
<<<<<<< HEAD
                className="w-full rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-3 py-2 text-xs text-slate-800 dark:text-neutral-100 placeholder-slate-400 dark:placeholder-neutral-500 transition-all duration-300 focus:border-pastel-lavender-400 focus:outline-none focus:ring-2 focus:ring-pastel-lavender-100 dark:focus:ring-pastel-lavender-950/40"
=======
                className="w-full rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-950 px-3 py-2 text-base sm:text-xs text-slate-800 dark:text-carbon-100 placeholder-slate-400 dark:placeholder-carbon-500 transition-all duration-300 focus:border-pastel-lavender-400 focus:outline-none focus:ring-2 focus:ring-pastel-lavender-100 dark:focus:ring-pastel-lavender-500/20"
>>>>>>> main
              />
            </div>

            {/* Email Address (Read-only) */}
            <div>
              <div className="flex items-center justify-between mb-1">
<<<<<<< HEAD
                <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300">
                  Agency Email
                </label>
                <span className="text-[10px] text-slate-400 dark:text-neutral-500">Admin Managed</span>
=======
                <label className="block text-xs font-semibold text-slate-700 dark:text-carbon-300">
                  Agency Email
                </label>
                <span className="text-[10px] text-slate-400 dark:text-carbon-500">Admin Managed</span>
>>>>>>> main
              </div>
              <input
                type="email"
                disabled
                value={user?.email || ""}
<<<<<<< HEAD
                className="w-full cursor-not-allowed rounded-md border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-800/60 px-3 py-2 font-mono text-xs text-slate-500 dark:text-neutral-400 focus:outline-none"
=======
                className="w-full cursor-not-allowed rounded-md border border-slate-200 dark:border-carbon-800 bg-slate-50 dark:bg-carbon-950/60 px-3 py-2 font-mono text-base sm:text-xs text-slate-500 dark:text-carbon-400 focus:outline-none"
>>>>>>> main
              />
            </div>

            {/* Avatar Initials */}
            <div>
<<<<<<< HEAD
              <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1">
=======
              <label className="block text-xs font-semibold text-slate-700 dark:text-carbon-300 mb-1">
>>>>>>> main
                Badge Initials (Max 2 Chars)
              </label>
              <input
                type="text"
                maxLength={2}
                value={initials}
                onChange={(e) => setInitials(e.target.value.toUpperCase())}
                placeholder="e.g. SG"
<<<<<<< HEAD
                className="w-full max-w-[120px] rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-3 py-2 font-mono text-xs font-semibold uppercase text-slate-800 dark:text-neutral-100 transition-all duration-300 focus:border-pastel-lavender-400 focus:outline-none focus:ring-2 focus:ring-pastel-lavender-100 dark:focus:ring-pastel-lavender-950/40"
=======
                className="w-full max-w-[120px] rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-950 px-3 py-2 font-mono text-base sm:text-xs font-semibold uppercase text-slate-800 dark:text-carbon-100 transition-all duration-300 focus:border-pastel-lavender-400 focus:outline-none focus:ring-2 focus:ring-pastel-lavender-100 dark:focus:ring-pastel-lavender-500/20"
>>>>>>> main
              />
            </div>

            {/* Color Theme Selector */}
            <div>
<<<<<<< HEAD
              <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-2">
=======
              <label className="block text-xs font-semibold text-slate-700 dark:text-carbon-300 mb-2">
>>>>>>> main
                Badge Pastel Theme
              </label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {colorThemes.map((c) => {
                  const isSelected = color === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setColor(c.id)}
                      className={`flex flex-col items-center justify-center gap-1.5 rounded-md border p-2.5 text-xs font-medium transition-all duration-200 active:scale-95 ${
                        isSelected
                          ? `${c.bgClass} ${c.borderClass} ${c.textClass} ring-2 ${c.activeRing} shadow-soft-sm`
<<<<<<< HEAD
                          : "border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-600 dark:text-neutral-300 hover:bg-slate-50 dark:hover:bg-neutral-700"
=======
                          : "border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-950 text-slate-600 dark:text-carbon-300 hover:bg-slate-50 dark:hover:bg-carbon-800"
>>>>>>> main
                      }`}
                    >
                      <div
                        className={`h-4 w-4 rounded-sm border ${c.bgClass} ${c.borderClass}`}
                      />
                      <span className="text-[11px] capitalize">{c.id}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={savingProfile}
                className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-md border border-pastel-lavender-300 dark:border-pastel-lavender-400/50 bg-pastel-lavender-500 px-4 py-2 text-xs font-semibold text-white shadow-soft-sm transition-all duration-300 hover:scale-[1.02] hover:bg-pastel-lavender-400 hover:shadow-lg active:scale-95 disabled:opacity-50"
              >
                <span>{savingProfile ? "Saving Details..." : "Save Profile Details"}</span>
              </button>
            </div>
          </form>
        </div>

        {/* Card 2: Password & Security (Edit Password) */}
<<<<<<< HEAD
        <div className="rounded-lg border border-pastel-lavender-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 shadow-soft-sm transition-all duration-300 hover:shadow-soft-md">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-neutral-800 pb-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-md border border-pastel-peach-200 dark:border-pastel-peach-800/50 bg-pastel-peach-50 dark:bg-pastel-peach-950/40 text-pastel-peach-500 shadow-soft-sm">
              <KeyRound className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Security & Password
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-neutral-400">
=======
        <div className="rounded-lg border border-pastel-lavender-200/80 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-4 sm:p-6 shadow-soft-sm transition-all duration-300 hover:shadow-soft-md">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-carbon-800 pb-4">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-pastel-peach-200 dark:border-pastel-peach-400/30 bg-pastel-peach-50 dark:bg-pastel-peach-500/15 text-pastel-peach-500 dark:text-pastel-peach-300 shadow-soft-sm">
              <KeyRound className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-carbon-100">
                Security & Password
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-carbon-400">
>>>>>>> main
                Update your Firebase authentication credentials.
              </p>
            </div>
          </div>

          {isGoogleUser ? (
<<<<<<< HEAD
            <div className="mt-5 rounded-md border border-pastel-sky-200 dark:border-pastel-sky-800/50 bg-pastel-sky-50/70 dark:bg-pastel-sky-950/30 p-4 text-xs text-slate-700 dark:text-neutral-300">
              <div className="flex items-center gap-2 font-semibold text-pastel-sky-600 dark:text-pastel-sky-400">
                <Sparkles className="h-4 w-4" />
                <span>Google Workspace Single Sign-On Active</span>
              </div>
              <p className="mt-1 text-[11px] text-slate-600 dark:text-neutral-400 leading-relaxed">
=======
            <div className="mt-5 rounded-md border border-pastel-sky-200 dark:border-pastel-sky-400/30 bg-pastel-sky-50/70 dark:bg-pastel-sky-500/10 p-4 text-xs text-slate-700 dark:text-carbon-200">
              <div className="flex items-center gap-2 font-semibold text-pastel-sky-500 dark:text-pastel-sky-300">
                <Sparkles className="h-4 w-4" />
                <span>Google Workspace Single Sign-On Active</span>
              </div>
              <p className="mt-1 text-[11px] text-slate-600 dark:text-carbon-300 leading-relaxed">
>>>>>>> main
                Your account is authenticated via Google Workspace. Your password and two-factor authentication are managed through your Google account.
              </p>
            </div>
          ) : (
            <form onSubmit={handleUpdatePassword} className="mt-5 space-y-4">
              {/* Current Password */}
              <div>
<<<<<<< HEAD
                <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1">
=======
                <label className="block text-xs font-semibold text-slate-700 dark:text-carbon-300 mb-1">
>>>>>>> main
                  Current Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400 dark:text-carbon-500" />
                  <input
                    type={showCurrentPassword ? "text" : "password"}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter existing password"
<<<<<<< HEAD
                    className="w-full rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 pl-9 pr-9 py-2 text-xs text-slate-800 dark:text-neutral-100 placeholder-slate-400 dark:placeholder-neutral-500 transition-all duration-300 focus:border-pastel-lavender-400 focus:outline-none focus:ring-2 focus:ring-pastel-lavender-100 dark:focus:ring-pastel-lavender-950/40"
=======
                    className="w-full rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-950 pl-9 pr-9 py-2 text-base sm:text-xs text-slate-800 dark:text-carbon-100 placeholder-slate-400 dark:placeholder-carbon-500 transition-all duration-300 focus:border-pastel-lavender-400 focus:outline-none focus:ring-2 focus:ring-pastel-lavender-100 dark:focus:ring-pastel-lavender-500/20"
>>>>>>> main
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
<<<<<<< HEAD
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-neutral-200"
=======
                    className="absolute right-3 top-2.5 text-slate-400 dark:text-carbon-500 hover:text-slate-600 dark:hover:text-carbon-300"
>>>>>>> main
                  >
                    {showCurrentPassword ? (
                      <EyeOff className="h-3.5 w-3.5" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>

              {/* New Password */}
              <div>
<<<<<<< HEAD
                <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1">
=======
                <label className="block text-xs font-semibold text-slate-700 dark:text-carbon-300 mb-1">
>>>>>>> main
                  New Password (Min 6 Characters)
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400 dark:text-carbon-500" />
                  <input
                    type={showNewPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter secure new password"
<<<<<<< HEAD
                    className="w-full rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 pl-9 pr-9 py-2 text-xs text-slate-800 dark:text-neutral-100 placeholder-slate-400 dark:placeholder-neutral-500 transition-all duration-300 focus:border-pastel-lavender-400 focus:outline-none focus:ring-2 focus:ring-pastel-lavender-100 dark:focus:ring-pastel-lavender-950/40"
=======
                    className="w-full rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-950 pl-9 pr-9 py-2 text-base sm:text-xs text-slate-800 dark:text-carbon-100 placeholder-slate-400 dark:placeholder-carbon-500 transition-all duration-300 focus:border-pastel-lavender-400 focus:outline-none focus:ring-2 focus:ring-pastel-lavender-100 dark:focus:ring-pastel-lavender-500/20"
>>>>>>> main
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
<<<<<<< HEAD
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-neutral-200"
=======
                    className="absolute right-3 top-2.5 text-slate-400 dark:text-carbon-500 hover:text-slate-600 dark:hover:text-carbon-300"
>>>>>>> main
                  >
                    {showNewPassword ? (
                      <EyeOff className="h-3.5 w-3.5" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>

              {/* Confirm New Password */}
              <div>
<<<<<<< HEAD
                <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1">
=======
                <label className="block text-xs font-semibold text-slate-700 dark:text-carbon-300 mb-1">
>>>>>>> main
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400 dark:text-carbon-500" />
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat new password"
<<<<<<< HEAD
                    className={`w-full rounded-md border bg-white dark:bg-neutral-800 pl-9 pr-9 py-2 text-xs text-slate-800 dark:text-neutral-100 placeholder-slate-400 dark:placeholder-neutral-500 transition-all duration-300 focus:outline-none focus:ring-2 ${
                      passwordsMismatch
                        ? "border-rose-300 dark:border-rose-700 focus:border-rose-400 focus:ring-rose-100"
                        : passwordsMatch
                        ? "border-pastel-mint-300 dark:border-pastel-mint-700 focus:border-pastel-mint-400 focus:ring-pastel-mint-100"
                        : "border-slate-200 dark:border-neutral-700 focus:border-pastel-lavender-400 focus:ring-pastel-lavender-100"
=======
                    className={`w-full rounded-md border bg-white dark:bg-carbon-950 pl-9 pr-9 py-2 text-base sm:text-xs text-slate-800 dark:text-carbon-100 placeholder-slate-400 dark:placeholder-carbon-500 transition-all duration-300 focus:outline-none focus:ring-2 ${
                      passwordsMismatch
                        ? "border-rose-300 dark:border-rose-400/40 focus:border-rose-400 focus:ring-rose-100 dark:focus:ring-rose-500/20"
                        : passwordsMatch
                        ? "border-pastel-mint-300 dark:border-pastel-mint-400/40 focus:border-pastel-mint-400 focus:ring-pastel-mint-100 dark:focus:ring-pastel-mint-500/20"
                        : "border-slate-200 dark:border-carbon-700 focus:border-pastel-lavender-400 focus:ring-pastel-lavender-100 dark:focus:ring-pastel-lavender-500/20"
>>>>>>> main
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
<<<<<<< HEAD
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-neutral-200"
=======
                    className="absolute right-3 top-2.5 text-slate-400 dark:text-carbon-500 hover:text-slate-600 dark:hover:text-carbon-300"
>>>>>>> main
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-3.5 w-3.5" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>

                {/* Password Match Indicator */}
                {passwordsMatch && (
<<<<<<< HEAD
                  <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-pastel-mint-600 dark:text-pastel-mint-400">
=======
                  <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-pastel-mint-500 dark:text-pastel-mint-300">
>>>>>>> main
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Passwords match</span>
                  </p>
                )}
                {passwordsMismatch && (
                  <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-rose-500 dark:text-rose-400">
                    <AlertCircle className="h-3.5 w-3.5" />
                    <span>Passwords do not match</span>
                  </p>
                )}
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={updatingPassword || passwordsMismatch}
                  className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-md border border-pastel-peach-300 dark:border-pastel-peach-400/50 bg-pastel-peach-500 px-4 py-2 text-xs font-semibold text-white shadow-soft-sm transition-all duration-300 hover:scale-[1.02] hover:bg-pastel-peach-400 hover:shadow-lg active:scale-95 disabled:opacity-50"
                >
                  <span>
                    {updatingPassword ? "Updating Password..." : "Update Password"}
                  </span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Card 3: RBAC Role & Access Transparency (Read-Only) */}
<<<<<<< HEAD
      <div className="rounded-lg border border-pastel-lavender-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 shadow-soft-sm transition-all duration-300 hover:shadow-soft-md">
        <div className="flex items-center gap-2 border-b border-slate-100 dark:border-neutral-800 pb-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-md border border-pastel-lavender-200 dark:border-pastel-lavender-800/50 bg-pastel-lavender-50 dark:bg-pastel-lavender-950/40 text-pastel-lavender-500 shadow-soft-sm">
            <Shield className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Role & Permissions Matrix
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-neutral-400">
=======
      <div className="rounded-lg border border-pastel-lavender-200/80 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-4 sm:p-6 shadow-soft-sm transition-all duration-300 hover:shadow-soft-md">
        <div className="flex items-center gap-2 border-b border-slate-100 dark:border-carbon-800 pb-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-md border border-pastel-lavender-200 dark:border-pastel-lavender-400/30 bg-pastel-lavender-50 dark:bg-pastel-lavender-500/15 text-pastel-lavender-500 dark:text-pastel-lavender-300 shadow-soft-sm">
            <Shield className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-carbon-100">
              Role & Permissions Matrix
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-carbon-400">
>>>>>>> main
              Your authorized operational privileges inside NexusForge Agency.
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* Task Board */}
<<<<<<< HEAD
          <div className="rounded-md border border-pastel-lavender-200 dark:border-pastel-lavender-800/50 bg-pastel-lavender-50/50 dark:bg-pastel-lavender-950/30 p-4 transition-all hover:bg-pastel-lavender-50 dark:hover:bg-pastel-lavender-950/50">
            <div className="flex items-center justify-between">
              <Kanban className="h-4 w-4 text-pastel-lavender-500" />
              <span className="flex items-center gap-1 rounded bg-pastel-mint-100 dark:bg-pastel-mint-950/60 px-1.5 py-0.5 text-[10px] font-semibold text-pastel-mint-600 dark:text-pastel-mint-400">
=======
          <div className="rounded-md border border-pastel-lavender-200 dark:border-pastel-lavender-400/30 bg-pastel-lavender-50/50 dark:bg-pastel-lavender-500/10 p-4 transition-all hover:bg-pastel-lavender-50 dark:hover:bg-pastel-lavender-500/15">
            <div className="flex items-center justify-between">
              <Kanban className="h-4 w-4 text-pastel-lavender-500 dark:text-pastel-lavender-300" />
              <span className="flex items-center gap-1 rounded bg-pastel-mint-100 dark:bg-pastel-mint-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-pastel-mint-500 dark:text-pastel-mint-300">
>>>>>>> main
                <Check className="h-3 w-3" />
                Active
              </span>
            </div>
<<<<<<< HEAD
            <h4 className="mt-2 text-xs font-bold text-slate-800 dark:text-neutral-100">Task Board</h4>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-neutral-400 leading-tight">
=======
            <h4 className="mt-2 text-xs font-bold text-slate-800 dark:text-carbon-100">Task Board</h4>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-carbon-400 leading-tight">
>>>>>>> main
              Create, review, and collaborate on agency deliverables.
            </p>
          </div>

          {/* CRM & Leads */}
          <div
            className={`rounded-md border p-4 transition-all ${
              role === "admin" || role === "ceo" || role === "sales_manager"
<<<<<<< HEAD
                ? "border-pastel-sky-200 dark:border-pastel-sky-800/50 bg-pastel-sky-50/50 dark:bg-pastel-sky-950/30 hover:bg-pastel-sky-50 dark:hover:bg-pastel-sky-950/50"
                : "border-slate-200 dark:border-neutral-800 bg-slate-50/60 dark:bg-neutral-800/40 opacity-60"
=======
                ? "border-pastel-sky-200 dark:border-pastel-sky-400/30 bg-pastel-sky-50/50 dark:bg-pastel-sky-500/10 hover:bg-pastel-sky-50 dark:hover:bg-pastel-sky-500/15"
                : "border-slate-200 dark:border-carbon-800 bg-slate-50/60 dark:bg-carbon-950/60 opacity-60"
>>>>>>> main
            }`}
          >
            <div className="flex items-center justify-between">
              <Briefcase className="h-4 w-4 text-pastel-sky-500 dark:text-pastel-sky-300" />
              {role === "admin" || role === "ceo" || role === "sales_manager" ? (
<<<<<<< HEAD
                <span className="flex items-center gap-1 rounded bg-pastel-mint-100 dark:bg-pastel-mint-950/60 px-1.5 py-0.5 text-[10px] font-semibold text-pastel-mint-600 dark:text-pastel-mint-400">
=======
                <span className="flex items-center gap-1 rounded bg-pastel-mint-100 dark:bg-pastel-mint-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-pastel-mint-500 dark:text-pastel-mint-300">
>>>>>>> main
                  <Check className="h-3 w-3" />
                  Active
                </span>
              ) : (
<<<<<<< HEAD
                <span className="rounded bg-slate-200 dark:bg-neutral-700 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 dark:text-neutral-400">
=======
                <span className="rounded bg-slate-200 dark:bg-carbon-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 dark:text-carbon-400">
>>>>>>> main
                  Locked
                </span>
              )}
            </div>
<<<<<<< HEAD
            <h4 className="mt-2 text-xs font-bold text-slate-800 dark:text-neutral-100">Sales CRM</h4>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-neutral-400 leading-tight">
=======
            <h4 className="mt-2 text-xs font-bold text-slate-800 dark:text-carbon-100">Sales CRM</h4>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-carbon-400 leading-tight">
>>>>>>> main
              Client acquisition tracking and proposal pipelines.
            </p>
          </div>

          {/* Website CMS */}
          <div
            className={`rounded-md border p-4 transition-all ${
              role === "admin"
<<<<<<< HEAD
                ? "border-pastel-mint-200 dark:border-pastel-mint-800/50 bg-pastel-mint-50/50 dark:bg-pastel-mint-950/30 hover:bg-pastel-mint-50 dark:hover:bg-pastel-mint-950/50"
                : "border-slate-200 dark:border-neutral-800 bg-slate-50/60 dark:bg-neutral-800/40 opacity-60"
=======
                ? "border-pastel-mint-200 dark:border-pastel-mint-400/30 bg-pastel-mint-50/50 dark:bg-pastel-mint-500/10 hover:bg-pastel-mint-50 dark:hover:bg-pastel-mint-500/15"
                : "border-slate-200 dark:border-carbon-800 bg-slate-50/60 dark:bg-carbon-950/60 opacity-60"
>>>>>>> main
            }`}
          >
            <div className="flex items-center justify-between">
              <FileText className="h-4 w-4 text-pastel-mint-500 dark:text-pastel-mint-300" />
              {role === "admin" ? (
<<<<<<< HEAD
                <span className="flex items-center gap-1 rounded bg-pastel-mint-100 dark:bg-pastel-mint-950/60 px-1.5 py-0.5 text-[10px] font-semibold text-pastel-mint-600 dark:text-pastel-mint-400">
=======
                <span className="flex items-center gap-1 rounded bg-pastel-mint-100 dark:bg-pastel-mint-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-pastel-mint-500 dark:text-pastel-mint-300">
>>>>>>> main
                  <Check className="h-3 w-3" />
                  Active
                </span>
              ) : (
<<<<<<< HEAD
                <span className="rounded bg-slate-200 dark:bg-neutral-700 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 dark:text-neutral-400">
=======
                <span className="rounded bg-slate-200 dark:bg-carbon-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 dark:text-carbon-400">
>>>>>>> main
                  Admin Only
                </span>
              )}
            </div>
<<<<<<< HEAD
            <h4 className="mt-2 text-xs font-bold text-slate-800 dark:text-neutral-100">Website CMS</h4>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-neutral-400 leading-tight">
=======
            <h4 className="mt-2 text-xs font-bold text-slate-800 dark:text-carbon-100">Website CMS</h4>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-carbon-400 leading-tight">
>>>>>>> main
              Publish blog posts, portfolio items, and landing copy.
            </p>
          </div>

          {/* Team Management */}
          <div
            className={`rounded-md border p-4 transition-all ${
              role === "admin"
<<<<<<< HEAD
                ? "border-pastel-peach-200 dark:border-pastel-peach-800/50 bg-pastel-peach-50/50 dark:bg-pastel-peach-950/30 hover:bg-pastel-peach-50 dark:hover:bg-pastel-peach-950/50"
                : "border-slate-200 dark:border-neutral-800 bg-slate-50/60 dark:bg-neutral-800/40 opacity-60"
=======
                ? "border-pastel-peach-200 dark:border-pastel-peach-400/30 bg-pastel-peach-50/50 dark:bg-pastel-peach-500/10 hover:bg-pastel-peach-50 dark:hover:bg-pastel-peach-500/15"
                : "border-slate-200 dark:border-carbon-800 bg-slate-50/60 dark:bg-carbon-950/60 opacity-60"
>>>>>>> main
            }`}
          >
            <div className="flex items-center justify-between">
              <Users className="h-4 w-4 text-pastel-peach-500 dark:text-pastel-peach-300" />
              {role === "admin" ? (
<<<<<<< HEAD
                <span className="flex items-center gap-1 rounded bg-pastel-mint-100 dark:bg-pastel-mint-950/60 px-1.5 py-0.5 text-[10px] font-semibold text-pastel-mint-600 dark:text-pastel-mint-400">
=======
                <span className="flex items-center gap-1 rounded bg-pastel-mint-100 dark:bg-pastel-mint-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-pastel-mint-500 dark:text-pastel-mint-300">
>>>>>>> main
                  <Check className="h-3 w-3" />
                  Active
                </span>
              ) : (
<<<<<<< HEAD
                <span className="rounded bg-slate-200 dark:bg-neutral-700 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 dark:text-neutral-400">
=======
                <span className="rounded bg-slate-200 dark:bg-carbon-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 dark:text-carbon-400">
>>>>>>> main
                  Admin Only
                </span>
              )}
            </div>
<<<<<<< HEAD
            <h4 className="mt-2 text-xs font-bold text-slate-800 dark:text-neutral-100">Team RBAC</h4>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-neutral-400 leading-tight">
=======
            <h4 className="mt-2 text-xs font-bold text-slate-800 dark:text-carbon-100">Team RBAC</h4>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-carbon-400 leading-tight">
>>>>>>> main
              Provision agency users and manage access roles.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

