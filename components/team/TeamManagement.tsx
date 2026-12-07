"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { TeamMember, UserRole, CustomRole } from "@/lib/types";
import { getTeamMembers, getSupabaseClient } from "@/lib/supabase";
import { createTeamUser, deleteTeamUser, updateTeamUserRole } from "@/app/actions/adminUserActions";
import { getAdminSecurityStatusAction } from "@/app/actions/adminSecurityActions";
import type { AdminSecurityStatus } from "@/lib/adminSecurity";
import { useToast } from "@/context/ToastContext";
import { useAuth } from "@/context/AuthContext";
import { RoleManagement } from "./RoleManagement";
import {
  Users,
  UserPlus,
  Shield,
  ShieldCheck,
  ShieldAlert,
  KeyRound,
  Trash2,
  Mail,
  Lock,
  User as UserIcon,
  X,
  Search,
  CheckCircle2,
  AlertCircle,
  Briefcase,
  Crown,
  TrendingUp,
  Eye,
  EyeOff,
  Sparkles,
} from "lucide-react";

export const TeamManagement: React.FC = () => {
  const { user: currentUser, customRoles, canManageRoles, isAdmin, isCEO } = useAuth();
  const { success, error: toastError, info } = useToast();
  
  const [activeTab, setActiveTab] = useState<"members" | "roles">("members");
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [role, setRole] = useState<UserRole>("member");
  const [adminPassword, setAdminPassword] = useState("");
  const [showAdminPassword, setShowAdminPassword] = useState(false);

  // Delete Authorization Modal State
  const [deleteTarget, setDeleteTarget] = useState<TeamMember | null>(null);
  const [deleteAdminPassword, setDeleteAdminPassword] = useState("");
  const [showDeleteAdminPassword, setShowDeleteAdminPassword] = useState(false);
  const [deletingUser, setDeletingUser] = useState(false);

  // Admin Security Password Configuration Status
  const [securityStatus, setSecurityStatus] = useState<AdminSecurityStatus>({
    configured: true,
    tableMissing: false,
    updatedAt: null,
    updatedBy: null,
  });

  const fetchSecurityStatus = useCallback(async () => {
    try {
      let data: AdminSecurityStatus | null = null;
      try {
        data = await getAdminSecurityStatusAction();
      } catch {
        const res = await fetch("/api/admin/security");
        if (res.ok) data = await res.json();
      }
      if (data) setSecurityStatus(data);
    } catch (err) {
      console.warn("Could not check admin security status:", err);
    }
  }, []);

  const fetchMembers = async () => {
    setLoading(true);
    try {
      const data = await getTeamMembers();
      setMembers(data);
    } catch (err: any) {
      toastError("Error", err?.message || "Failed to load team directory");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
    fetchSecurityStatus();
  }, [fetchSecurityStatus]);

  const resetModalState = () => {
    setName("");
    setEmail("");
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
    setShowConfirmPassword(false);
    setRole("member");
    setAdminPassword("");
    setShowAdminPassword(false);
  };

  const handleOpenModal = () => {
    resetModalState();
    fetchSecurityStatus();
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    resetModalState();
    setIsModalOpen(false);
  };

  const handleOpenDeleteModal = (member: TeamMember) => {
    setDeleteTarget(member);
    setDeleteAdminPassword("");
    setShowDeleteAdminPassword(false);
    fetchSecurityStatus();
  };

  const handleCloseDeleteModal = () => {
    setDeleteTarget(null);
    setDeleteAdminPassword("");
    setShowDeleteAdminPassword(false);
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password.length < 6) {
      toastError("Password Too Short", "Password must be at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      toastError("Password Mismatch", "Password and Confirm Password do not match.");
      return;
    }

    if (!adminPassword.trim()) {
      toastError("Authorization Required", "Please enter the Admin Security Password.");
      return;
    }

    setSubmitting(true);

    try {
      let res: any = null;
      let actionThrew = false;

      try {
        res = await createTeamUser({
          name,
          email,
          password,
          role,
          adminPassword,
        });
      } catch (actionErr) {
        actionThrew = true;
        console.warn("Server action createTeamUser error, trying REST API fallback:", actionErr);
      }

      // Only fall back to REST API if Server Action threw a transport/500 error
      if (actionThrew || !res) {
        const apiRes = await fetch("/api/admin/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, password, role, adminPassword }),
        });
        const apiData = await apiRes.json();
        if (!apiRes.ok || apiData.error) {
          throw new Error(apiData.error || "Failed to provision user");
        }
        res = { success: true, user: apiData.user };
      }

      if (!res.success) {
        throw new Error(res.error || "Failed to create user");
      }

      success("User Provisioned", `Account created in Firebase & Supabase for ${name} (${role})`);
      handleCloseModal();
      await fetchMembers();
    } catch (err: any) {
      toastError("Provision Failed", err?.message || "Failed to create user");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteTarget) return;

    const { id: uid, name: memberName, email: memberEmail } = deleteTarget;

    if (uid === currentUser?.uid || memberEmail === currentUser?.email) {
      toastError("Restricted Action", "You cannot delete your own Administrator account");
      return;
    }

    if (!deleteAdminPassword.trim()) {
      toastError("Authorization Required", "Please enter the Admin Security Password.");
      return;
    }

    setDeletingUser(true);
    try {
      let res: any = null;
      let actionThrew = false;

      try {
        res = await deleteTeamUser(uid, memberEmail, deleteAdminPassword);
      } catch (actionErr) {
        actionThrew = true;
        console.warn("Server action deleteTeamUser error, trying REST API fallback:", actionErr);
      }

      if (actionThrew || !res) {
        const apiRes = await fetch("/api/admin/users", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            uid,
            email: memberEmail,
            adminPassword: deleteAdminPassword,
          }),
        });
        const apiData = await apiRes.json();
        if (!apiRes.ok || apiData.error) {
          throw new Error(apiData.error || "Failed to delete user");
        }
        res = apiData;
      }

      if (!res.success) {
        throw new Error(res.error || "Failed to delete user");
      }

      if (res.firebaseDeleted) {
        success(
          "User Deleted",
          `User ${memberName} was permanently deleted from both Firebase Auth and Supabase.`
        );
      } else {
        info(
          "User Removed from Directory",
          `User ${memberName} was removed from Supabase. Note: To delete Firebase Auth credentials automatically, configure FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY.`
        );
      }
      handleCloseDeleteModal();
      await fetchMembers();
    } catch (err: any) {
      toastError("Delete Failed", err?.message || "Failed to delete user");
    } finally {
      setDeletingUser(false);
    }
  };

  const handleRoleChange = async (uid: string, newRole: UserRole, email?: string) => {
    if (uid === currentUser?.uid || (email && email === currentUser?.email)) {
      toastError("Restricted Action", "You cannot change your own Administrator role");
      return;
    }

    // Determine color from customRoles
    const matchedCustomRole = customRoles.find((r) => r.id === newRole);
    const assignedColor = matchedCustomRole?.color || "lavender";

    // Optimistically update the UI table instantly
    setMembers((prev) =>
      prev.map((m) =>
        m.id === uid || (email && m.email === email)
          ? { ...m, role: newRole, color: assignedColor }
          : m
      )
    );

    try {
      // 1. Direct Supabase update from authenticated client
      try {
        const client = getSupabaseClient();
        let query = client
          .from("team_members")
          .update({ role: newRole, color: assignedColor });

        if (email) {
          query = query.or(`id.eq.${uid},email.ilike.${email}`);
        } else {
          query = query.eq("id", uid);
        }
        await query;
      } catch (directErr) {
        console.warn("Direct Supabase update notice:", directErr);
      }

      // 2. Server Action to sync Firebase claims and verify database
      const res = await updateTeamUserRole(uid, newRole, email);
      if (!res.success) {
        throw new Error(res.error);
      }

      success("Role Updated", `Role updated to ${matchedCustomRole?.name || newRole}`);
      await fetchMembers();
    } catch (err: any) {
      toastError("Update Failed", err?.message || "Failed to update role");
      await fetchMembers(); // Revert to source of truth on failure
    }
  };

  // Filter members
  const filtered = members.filter((m) => {
    const matchSearch =
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.email.toLowerCase().includes(search.toLowerCase());
    const matchRole = roleFilter === "all" || m.role === roleFilter;
    return matchSearch && matchRole;
  });

  const roleBadgeStyle = (r: UserRole) => {
    const matched = customRoles.find((cr) => cr.id === r);
    const color = matched?.color || "slate";
    switch (color) {
      case "lavender":
<<<<<<< HEAD
        return "bg-pastel-lavender-100 dark:bg-pastel-lavender-950/60 text-pastel-lavender-600 dark:text-pastel-lavender-300 border-pastel-lavender-200 dark:border-pastel-lavender-800/60";
      case "peach":
        return "bg-pastel-peach-100 dark:bg-pastel-peach-950/60 text-pastel-peach-600 dark:text-pastel-peach-300 border-pastel-peach-200 dark:border-pastel-peach-800/60";
      case "sky":
        return "bg-pastel-sky-100 dark:bg-pastel-sky-950/60 text-pastel-sky-600 dark:text-pastel-sky-300 border-pastel-sky-200 dark:border-pastel-sky-800/60";
      case "mint":
        return "bg-pastel-mint-100 dark:bg-pastel-mint-950/60 text-pastel-mint-600 dark:text-pastel-mint-300 border-pastel-mint-200 dark:border-pastel-mint-800/60";
      default:
        return "bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-300 border-slate-200 dark:border-neutral-700";
=======
        return "bg-pastel-lavender-100 dark:bg-pastel-lavender-500/15 text-pastel-lavender-500 dark:text-pastel-lavender-300 border-pastel-lavender-200 dark:border-pastel-lavender-400/30";
      case "peach":
        return "bg-pastel-peach-100 dark:bg-pastel-peach-500/15 text-pastel-peach-500 dark:text-pastel-peach-300 border-pastel-peach-200 dark:border-pastel-peach-400/30";
      case "sky":
        return "bg-pastel-sky-100 dark:bg-pastel-sky-500/15 text-pastel-sky-500 dark:text-pastel-sky-300 border-pastel-sky-200 dark:border-pastel-sky-400/30";
      case "mint":
        return "bg-pastel-mint-100 dark:bg-pastel-mint-500/15 text-pastel-mint-500 dark:text-pastel-mint-300 border-pastel-mint-200 dark:border-pastel-mint-400/30";
      default:
        return "bg-slate-100 dark:bg-carbon-800 text-slate-600 dark:text-carbon-300 border-slate-200 dark:border-carbon-700";
>>>>>>> main
    }
  };

  // Password matching check
  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;
  const passwordsMismatch = confirmPassword.length > 0 && password !== confirmPassword;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
<<<<<<< HEAD
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              Team & Role Governance
            </h1>
            <span className="rounded-md border border-pastel-lavender-200 dark:border-pastel-lavender-800/50 bg-pastel-lavender-50 dark:bg-pastel-lavender-950/40 px-2 py-0.5 text-xs font-semibold text-pastel-lavender-600 dark:text-pastel-lavender-300">
              {isAdmin ? "CTO Administrator" : isCEO ? "CEO Executive" : "Restricted"}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-neutral-400">
=======
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-carbon-100">
              Team & Role Governance
            </h1>
            <span className="rounded-md border border-pastel-lavender-200 dark:border-pastel-lavender-400/30 bg-pastel-lavender-50 dark:bg-pastel-lavender-500/15 px-2 py-0.5 text-xs font-semibold text-pastel-lavender-500 dark:text-pastel-lavender-300">
              {isAdmin ? "CTO Administrator" : isCEO ? "CEO Executive" : "Restricted"}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-carbon-400">
>>>>>>> main
            Provision team members, configure custom roles, and enforce RBAC clearances in Firebase & Supabase.
          </p>
        </div>

<<<<<<< HEAD
        {/* Tab-specific Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <Link
              href="/security"
              className="flex items-center gap-2 rounded-md border border-pastel-peach-200 dark:border-pastel-peach-800/50 bg-pastel-peach-50 dark:bg-pastel-peach-950/40 px-3.5 py-2.5 text-xs font-semibold text-pastel-peach-600 dark:text-pastel-peach-300 shadow-soft-sm transition-all duration-200 hover:bg-pastel-peach-100 dark:hover:bg-pastel-peach-900/50"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span>Admin Security Password</span>
            </Link>
          )}
          {activeTab === "members" && (
            <button
              onClick={handleOpenModal}
              className="flex items-center gap-2 rounded-md border border-pastel-lavender-300 bg-pastel-lavender-500 px-4 py-2.5 text-xs font-semibold text-white shadow-soft-sm transition-all duration-300 hover:scale-[1.02] hover:bg-pastel-lavender-400 hover:shadow-md active:scale-95"
            >
              <UserPlus className="h-4 w-4" />
              <span>Provision New Member</span>
            </button>
          )}
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="flex items-center gap-1 border-b border-slate-200/80 dark:border-neutral-800">
=======
        {/* Tab-specific Action Button */}
        {activeTab === "members" && (
          <button
            onClick={handleOpenModal}
            className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-md border border-pastel-lavender-300 dark:border-pastel-lavender-400/50 bg-pastel-lavender-500 px-4 py-2.5 text-xs font-semibold text-white shadow-soft-sm transition-all duration-300 hover:scale-[1.02] hover:bg-pastel-lavender-400 hover:shadow-md active:scale-95"
          >
            <UserPlus className="h-4 w-4" />
            <span>Provision New Member</span>
          </button>
        )}
      </div>

      {/* Tab Switcher */}
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar border-b border-slate-200/80 dark:border-carbon-800">
>>>>>>> main
        <button
          onClick={() => setActiveTab("members")}
          className={`flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-3 sm:px-4 py-2.5 text-xs font-semibold transition-all ${
            activeTab === "members"
<<<<<<< HEAD
              ? "border-pastel-lavender-500 text-pastel-lavender-600 dark:text-pastel-lavender-300 bg-pastel-lavender-50/50 dark:bg-pastel-lavender-950/30"
              : "border-transparent text-slate-500 dark:text-neutral-400 hover:text-slate-800 dark:hover:text-neutral-200"
=======
              ? "border-pastel-lavender-500 text-pastel-lavender-600 dark:text-pastel-lavender-300 bg-pastel-lavender-50/50 dark:bg-pastel-lavender-500/10"
              : "border-transparent text-slate-500 dark:text-carbon-400 hover:text-slate-800 dark:hover:text-carbon-200"
>>>>>>> main
          }`}
        >
          <Users className="h-4 w-4" />
          <span>Team Directory ({members.length})</span>
        </button>

        {canManageRoles && (
          <button
            onClick={() => setActiveTab("roles")}
            className={`flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-3 sm:px-4 py-2.5 text-xs font-semibold transition-all ${
              activeTab === "roles"
<<<<<<< HEAD
                ? "border-pastel-lavender-500 text-pastel-lavender-600 dark:text-pastel-lavender-300 bg-pastel-lavender-50/50 dark:bg-pastel-lavender-950/30"
                : "border-transparent text-slate-500 dark:text-neutral-400 hover:text-slate-800 dark:hover:text-neutral-200"
=======
                ? "border-pastel-lavender-500 text-pastel-lavender-600 dark:text-pastel-lavender-300 bg-pastel-lavender-50/50 dark:bg-pastel-lavender-500/10"
                : "border-transparent text-slate-500 dark:text-carbon-400 hover:text-slate-800 dark:hover:text-carbon-200"
>>>>>>> main
            }`}
          >
            <Shield className="h-4 w-4" />
            <span>Roles & Access Control ({customRoles.length})</span>
<<<<<<< HEAD
            <span className="rounded-md border border-pastel-peach-200 dark:border-pastel-peach-800/50 bg-pastel-peach-50 dark:bg-pastel-peach-950/40 px-1.5 py-0.2 text-[9px] font-semibold text-pastel-peach-600 dark:text-pastel-peach-300">
=======
            <span className="rounded-md border border-pastel-peach-200 dark:border-pastel-peach-400/30 bg-pastel-peach-50 dark:bg-pastel-peach-500/15 px-1.5 py-0.2 text-[9px] font-semibold text-pastel-peach-500 dark:text-pastel-peach-300">
>>>>>>> main
              CEO / CTO
            </span>
          </button>
        )}
      </div>

      {/* TAB CONTENT: Roles & Permissions Management */}
      {activeTab === "roles" && canManageRoles ? (
        <RoleManagement onRoleUpdated={fetchMembers} />
      ) : (
        /* TAB CONTENT: Team Members Directory */
        <div className="space-y-6">
          {/* Role Distribution Stats */}
<<<<<<< HEAD
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div className="rounded-lg border border-pastel-lavender-200 dark:border-pastel-lavender-900/50 bg-pastel-lavender-50/70 dark:bg-neutral-900/60 p-3 shadow-soft-sm">
              <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-neutral-300">
=======
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <div className="rounded-lg border border-pastel-lavender-200 dark:border-pastel-lavender-400/30 bg-pastel-lavender-50/70 dark:bg-carbon-900 p-3 shadow-soft-sm">
              <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-carbon-300">
>>>>>>> main
                <span>Admins / CTO</span>
                <Crown className="h-3.5 w-3.5 text-pastel-lavender-500 dark:text-pastel-lavender-300" />
              </div>
<<<<<<< HEAD
              <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
=======
              <p className="mt-1 text-lg font-bold text-slate-900 dark:text-carbon-100">
>>>>>>> main
                {members.filter((m) => m.role === "admin").length}
              </p>
            </div>

<<<<<<< HEAD
            <div className="rounded-lg border border-pastel-peach-200 dark:border-pastel-peach-900/50 bg-pastel-peach-50/70 dark:bg-neutral-900/60 p-3 shadow-soft-sm">
              <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-neutral-300">
=======
            <div className="rounded-lg border border-pastel-peach-200 dark:border-pastel-peach-400/30 bg-pastel-peach-50/70 dark:bg-carbon-900 p-3 shadow-soft-sm">
              <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-carbon-300">
>>>>>>> main
                <span>Executive / CEO</span>
                <TrendingUp className="h-3.5 w-3.5 text-pastel-peach-500 dark:text-pastel-peach-300" />
              </div>
<<<<<<< HEAD
              <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
=======
              <p className="mt-1 text-lg font-bold text-slate-900 dark:text-carbon-100">
>>>>>>> main
                {members.filter((m) => m.role === "ceo").length}
              </p>
            </div>

<<<<<<< HEAD
            <div className="rounded-lg border border-pastel-sky-200 dark:border-pastel-sky-900/50 bg-pastel-sky-50/70 dark:bg-neutral-900/60 p-3 shadow-soft-sm">
              <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-neutral-300">
=======
            <div className="rounded-lg border border-pastel-sky-200 dark:border-pastel-sky-400/30 bg-pastel-sky-50/70 dark:bg-carbon-900 p-3 shadow-soft-sm">
              <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-carbon-300">
>>>>>>> main
                <span>Sales Managers</span>
                <Briefcase className="h-3.5 w-3.5 text-pastel-sky-500 dark:text-pastel-sky-300" />
              </div>
<<<<<<< HEAD
              <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
=======
              <p className="mt-1 text-lg font-bold text-slate-900 dark:text-carbon-100">
>>>>>>> main
                {members.filter((m) => m.role === "sales_manager").length}
              </p>
            </div>

<<<<<<< HEAD
            <div className="rounded-lg border border-pastel-mint-200 dark:border-pastel-mint-900/50 bg-pastel-mint-50/70 dark:bg-neutral-900/60 p-3 shadow-soft-sm">
              <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-neutral-300">
=======
            <div className="rounded-lg border border-pastel-mint-200 dark:border-pastel-mint-400/30 bg-pastel-mint-50/70 dark:bg-carbon-900 p-3 shadow-soft-sm">
              <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-carbon-300">
>>>>>>> main
                <span>Lead Managers</span>
                <Shield className="h-3.5 w-3.5 text-pastel-mint-500 dark:text-pastel-mint-300" />
              </div>
<<<<<<< HEAD
              <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
=======
              <p className="mt-1 text-lg font-bold text-slate-900 dark:text-carbon-100">
>>>>>>> main
                {members.filter((m) => m.role === "lead_manager").length}
              </p>
            </div>

<<<<<<< HEAD
            <div className="rounded-lg border border-slate-200 dark:border-neutral-800 bg-slate-50/70 dark:bg-neutral-900/60 p-3 shadow-soft-sm">
              <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-neutral-300">
                <span>Total Members</span>
                <Users className="h-3.5 w-3.5 text-slate-500 dark:text-neutral-400" />
              </div>
              <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">{members.length}</p>
=======
            <div className="col-span-2 sm:col-span-1 rounded-lg border border-slate-200 dark:border-carbon-800 bg-slate-50/70 dark:bg-carbon-900 p-3 shadow-soft-sm">
              <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-carbon-300">
                <span>Total Members</span>
                <Users className="h-3.5 w-3.5 text-slate-500 dark:text-carbon-400" />
              </div>
              <p className="mt-1 text-lg font-bold text-slate-900 dark:text-carbon-100">{members.length}</p>
>>>>>>> main
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-sm">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-carbon-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search member name or email..."
<<<<<<< HEAD
                className="w-full rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 pl-9 pr-3 py-2 text-xs text-slate-800 dark:text-neutral-100 placeholder-slate-400 dark:placeholder-neutral-500 shadow-soft-sm focus:border-pastel-lavender-400 focus:outline-none focus:ring-2 focus:ring-pastel-lavender-100 dark:focus:ring-pastel-lavender-950/40"
=======
                className="w-full rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 pl-9 pr-3 py-2 text-base sm:text-xs text-slate-800 dark:text-carbon-100 placeholder-slate-400 dark:placeholder-carbon-500 shadow-soft-sm focus:border-pastel-lavender-400 focus:outline-none focus:ring-2 focus:ring-pastel-lavender-100 dark:focus:ring-pastel-lavender-500/20"
>>>>>>> main
              />
            </div>

            {/* Role Filter Tabs (Dynamic from customRoles) */}
<<<<<<< HEAD
            <div className="flex items-center gap-1 overflow-x-auto rounded-md border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-1 text-xs shadow-soft-sm">
=======
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar rounded-md border border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-1 text-xs shadow-soft-sm">
>>>>>>> main
              <button
                onClick={() => setRoleFilter("all")}
                className={`shrink-0 whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium transition-all ${
                  roleFilter === "all"
<<<<<<< HEAD
                    ? "bg-pastel-lavender-100 dark:bg-pastel-lavender-900/50 text-pastel-lavender-600 dark:text-pastel-lavender-300 font-semibold"
                    : "text-slate-500 dark:text-neutral-400 hover:text-slate-800 dark:hover:text-neutral-200"
=======
                    ? "bg-pastel-lavender-100 dark:bg-pastel-lavender-500/20 text-pastel-lavender-600 dark:text-pastel-lavender-200 font-semibold"
                    : "text-slate-500 dark:text-carbon-400 hover:text-slate-800 dark:hover:text-carbon-200"
>>>>>>> main
                }`}
              >
                All Roles
              </button>
              {customRoles.map((r) => (
                <button
                  key={r.id}
                  onClick={() => setRoleFilter(r.id)}
                  className={`shrink-0 whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium capitalize transition-all ${
                    roleFilter === r.id
<<<<<<< HEAD
                      ? "bg-pastel-lavender-100 dark:bg-pastel-lavender-900/50 text-pastel-lavender-600 dark:text-pastel-lavender-300 font-semibold"
                      : "text-slate-500 dark:text-neutral-400 hover:text-slate-800 dark:hover:text-neutral-200"
=======
                      ? "bg-pastel-lavender-100 dark:bg-pastel-lavender-500/20 text-pastel-lavender-600 dark:text-pastel-lavender-200 font-semibold"
                      : "text-slate-500 dark:text-carbon-400 hover:text-slate-800 dark:hover:text-carbon-200"
>>>>>>> main
                  }`}
                >
                  {r.name.replace(" (Executive)", "").replace("Admin / ", "")}
                </button>
              ))}
            </div>
          </div>

<<<<<<< HEAD
          {/* Members Table */}
          <div className="rounded-lg border border-slate-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-soft-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-100 dark:border-neutral-800 bg-slate-50/70 dark:bg-neutral-800/50 text-[11px] font-semibold text-slate-500 dark:text-neutral-400 uppercase tracking-wider">
=======
          {/* Members Directory: Mobile Cards + Desktop Table */}
          <div className="rounded-lg border border-slate-200/80 dark:border-carbon-800 bg-white dark:bg-carbon-900 shadow-soft-sm overflow-hidden">
            {/* Mobile Card List */}
            <div className="divide-y divide-slate-100 dark:divide-carbon-800 md:hidden">
              {loading ? (
                <div className="py-12 text-center text-xs text-slate-400 dark:text-carbon-500">
                  Loading team members...
                </div>
              ) : filtered.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400 dark:text-carbon-500">
                  No team members found matching your search.
                </div>
              ) : (
                filtered.map((member) => {
                  const isCurrent = member.id === currentUser?.uid;
                  const matchedRole = customRoles.find((r) => r.id === member.role);

                  return (
                    <div key={member.id} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-pastel-lavender-200 dark:border-pastel-lavender-400/30 bg-pastel-lavender-100 dark:bg-pastel-lavender-500/15 font-semibold text-pastel-lavender-500 dark:text-pastel-lavender-300 shadow-soft-sm text-xs">
                            {member.avatar_initials}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-carbon-100 text-sm">
                              <span className="truncate">{member.name}</span>
                              {isCurrent && (
                                <span className="shrink-0 rounded bg-slate-100 dark:bg-carbon-800 px-1.5 py-0.2 text-[9px] text-slate-500 dark:text-carbon-400 font-medium">
                                  You
                                </span>
                              )}
                            </div>
                            <p className="font-mono text-xs text-slate-500 dark:text-carbon-400 break-all">
                              {member.email}
                            </p>
                          </div>
                        </div>

                        {isCurrent ? (
                          <span className="shrink-0 text-[10px] text-slate-400 dark:text-carbon-500 font-medium italic">
                            Protected
                          </span>
                        ) : deleteConfirmId === member.id ? (
                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              onClick={() => handleDeleteUser(member.id, member.name, member.email)}
                              className="rounded border border-rose-300 dark:border-rose-400/40 bg-rose-50 dark:bg-rose-500/20 px-2 py-1 text-[11px] font-semibold text-rose-600 dark:text-rose-300"
                            >
                              Confirm
                            </button>
                            <button
                              onClick={() => setDeleteConfirmId(null)}
                              className="rounded border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-800 px-2 py-1 text-[11px] text-slate-500 dark:text-carbon-300"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setDeleteConfirmId(member.id)}
                            title="Remove team member"
                            className="shrink-0 rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-800 p-1.5 text-slate-400 dark:text-carbon-400 hover:border-rose-200 dark:hover:border-rose-400/40 hover:bg-rose-50 dark:hover:bg-rose-500/20 hover:text-rose-500 dark:hover:text-rose-300"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <select
                          value={member.role}
                          disabled={isCurrent}
                          onChange={(e) =>
                            handleRoleChange(member.id, e.target.value as UserRole, member.email)
                          }
                          className={`rounded-md border px-2.5 py-1.5 text-xs font-semibold transition-all ${roleBadgeStyle(
                            member.role
                          )} focus:outline-none disabled:opacity-80`}
                        >
                          {customRoles.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.name}
                            </option>
                          ))}
                        </select>

                        <div className="text-[11px] text-slate-500 dark:text-carbon-400">
                          {member.role === "admin"
                            ? "Full Access • CMS • RBAC"
                            : member.role === "ceo"
                            ? "Executive • Tasks • CRM"
                            : [
                                matchedRole?.can_access_tasks && "Tasks",
                                matchedRole?.can_access_crm && "CRM",
                                matchedRole?.can_access_cms && "CMS",
                                matchedRole?.can_manage_team && "Team",
                              ]
                                .filter(Boolean)
                                .join(" • ") || "Restricted Access"}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-100 dark:border-carbon-800 bg-slate-50/70 dark:bg-carbon-800/60 text-[11px] font-semibold text-slate-500 dark:text-carbon-400 uppercase tracking-wider">
>>>>>>> main
                  <tr>
                    <th className="px-5 py-3.5">Team Member</th>
                    <th className="px-5 py-3.5">Agency Email</th>
                    <th className="px-5 py-3.5">Assigned Role</th>
                    <th className="px-5 py-3.5">Permissions Granted</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
<<<<<<< HEAD
                <tbody className="divide-y divide-slate-100 dark:divide-neutral-800">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-xs text-slate-400 dark:text-neutral-500">
=======
                <tbody className="divide-y divide-slate-100 dark:divide-carbon-800">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-xs text-slate-400 dark:text-carbon-500">
>>>>>>> main
                        Loading team members...
                      </td>
                    </tr>
                  ) : filtered.length === 0 ? (
                    <tr>
<<<<<<< HEAD
                      <td colSpan={5} className="py-12 text-center text-xs text-slate-400 dark:text-neutral-500">
=======
                      <td colSpan={5} className="py-12 text-center text-xs text-slate-400 dark:text-carbon-500">
>>>>>>> main
                        No team members found matching your search.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((member) => {
                      const isCurrent = member.id === currentUser?.uid;
                      const matchedRole = customRoles.find((r) => r.id === member.role);

                      return (
                        <tr
                          key={member.id}
<<<<<<< HEAD
                          className="transition-colors hover:bg-slate-50/60 dark:hover:bg-neutral-800/40"
=======
                          className="transition-colors hover:bg-slate-50/60 dark:hover:bg-carbon-800/50"
>>>>>>> main
                        >
                          {/* Avatar & Name */}
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
<<<<<<< HEAD
                              <div className="flex h-9 w-9 items-center justify-center rounded-md border border-pastel-lavender-200 dark:border-pastel-lavender-800/50 bg-pastel-lavender-100 dark:bg-pastel-lavender-950/50 font-semibold text-pastel-lavender-600 dark:text-pastel-lavender-300 shadow-soft-sm">
                                {member.avatar_initials}
                              </div>
                              <div>
                                <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-neutral-100">
                                  <span>{member.name}</span>
                                  {isCurrent && (
                                    <span className="rounded bg-slate-100 dark:bg-neutral-800 px-1.5 py-0.2 text-[9px] text-slate-500 dark:text-neutral-400 font-medium">
=======
                              <div className="flex h-9 w-9 items-center justify-center rounded-md border border-pastel-lavender-200 dark:border-pastel-lavender-400/30 bg-pastel-lavender-100 dark:bg-pastel-lavender-500/15 font-semibold text-pastel-lavender-500 dark:text-pastel-lavender-300 shadow-soft-sm">
                                {member.avatar_initials}
                              </div>
                              <div>
                                <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-carbon-100">
                                  <span>{member.name}</span>
                                  {isCurrent && (
                                    <span className="rounded bg-slate-100 dark:bg-carbon-800 px-1.5 py-0.2 text-[9px] text-slate-500 dark:text-carbon-400 font-medium">
>>>>>>> main
                                      You
                                    </span>
                                  )}
                                </div>
<<<<<<< HEAD
                                <span className="font-mono text-[10px] text-slate-400 dark:text-neutral-500 truncate max-w-[120px] block">
=======
                                <span className="font-mono text-[10px] text-slate-400 dark:text-carbon-500 truncate max-w-[120px] block">
>>>>>>> main
                                  {member.id.substring(0, 12)}...
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* Email */}
<<<<<<< HEAD
                          <td className="px-5 py-3.5 font-mono text-slate-600 dark:text-neutral-300">
=======
                          <td className="px-5 py-3.5 font-mono text-slate-600 dark:text-carbon-300">
>>>>>>> main
                            {member.email}
                          </td>

                          {/* Role Selector (Dynamic from customRoles) */}
                          <td className="px-5 py-3.5">
                            <select
                              value={member.role}
                              disabled={isCurrent}
                              onChange={(e) =>
                                handleRoleChange(member.id, e.target.value as UserRole, member.email)
                              }
                              className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition-all ${roleBadgeStyle(
                                member.role
                              )} focus:outline-none disabled:opacity-80`}
                            >
                              {customRoles.map((r) => (
                                <option key={r.id} value={r.id} className="bg-white dark:bg-neutral-900 text-slate-800 dark:text-neutral-100">
                                  {r.name}
                                </option>
                              ))}
                            </select>
                          </td>

                          {/* Permissions Description */}
<<<<<<< HEAD
                          <td className="px-5 py-3.5 text-slate-500 dark:text-neutral-400">
                            {member.role === "admin" && (
                              <span className="text-pastel-lavender-600 dark:text-pastel-lavender-400 font-medium">
=======
                          <td className="px-5 py-3.5 text-slate-500 dark:text-carbon-400">
                            {member.role === "admin" && (
                              <span className="text-pastel-lavender-500 dark:text-pastel-lavender-300 font-medium">
>>>>>>> main
                                Full Access • CMS (Core Tech) • Team RBAC
                              </span>
                            )}
                            {member.role === "ceo" && (
<<<<<<< HEAD
                              <span className="text-pastel-peach-600 dark:text-pastel-peach-400 font-medium">
=======
                              <span className="text-pastel-peach-500 dark:text-pastel-peach-300 font-medium">
>>>>>>> main
                                Executive Oversight • All Tasks • CRM & Pipeline
                              </span>
                            )}
                            {member.role !== "admin" && member.role !== "ceo" && (
<<<<<<< HEAD
                              <span className="text-slate-600 dark:text-neutral-300 font-medium">
=======
                              <span className="text-slate-600 dark:text-carbon-300 font-medium">
>>>>>>> main
                                {[
                                  matchedRole?.can_access_tasks && "Tasks",
                                  matchedRole?.can_access_crm && "CRM",
                                  matchedRole?.can_access_cms && "CMS",
                                  matchedRole?.can_manage_team && "Team",
                                ]
                                  .filter(Boolean)
                                  .join(" • ") || "Restricted Access"}
                              </span>
                            )}
                          </td>

                          {/* Actions */}
                          <td className="px-5 py-3.5 text-right">
                            {isCurrent ? (
<<<<<<< HEAD
                              <span className="text-[11px] text-slate-400 dark:text-neutral-500 font-medium italic">
                                Protected Admin
                              </span>
                            ) : (
                              <button
                                onClick={() => handleOpenDeleteModal(member)}
                                title="Remove team member (Requires Admin Password)"
                                className="rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 p-1.5 text-slate-400 transition-colors hover:border-rose-200 hover:bg-rose-50 dark:hover:bg-rose-950/30 hover:text-rose-500"
=======
                              <span className="text-[11px] text-slate-400 dark:text-carbon-500 font-medium italic">
                                Protected Admin
                              </span>
                            ) : deleteConfirmId === member.id ? (
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  onClick={() => handleDeleteUser(member.id, member.name, member.email)}
                                  className="rounded border border-rose-300 dark:border-rose-400/40 bg-rose-50 dark:bg-rose-500/20 px-2 py-1 text-[11px] font-semibold text-rose-600 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-500/30"
                                >
                                  Confirm
                                </button>
                                <button
                                  onClick={() => setDeleteConfirmId(null)}
                                  className="rounded border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-800 px-2 py-1 text-[11px] text-slate-500 dark:text-carbon-300 hover:bg-slate-50 dark:hover:bg-carbon-700"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => setDeleteConfirmId(member.id)}
                                title="Remove team member"
                                className="rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-800 p-1.5 text-slate-400 dark:text-carbon-400 transition-colors hover:border-rose-200 dark:hover:border-rose-400/40 hover:bg-rose-50 dark:hover:bg-rose-500/20 hover:text-rose-500 dark:hover:text-rose-300"
>>>>>>> main
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Provision User Modal */}
      {isModalOpen && (
<<<<<<< HEAD
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md max-h-[92vh] overflow-y-auto rounded-lg border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 shadow-soft-lg">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-neutral-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-md border border-pastel-lavender-200 dark:border-pastel-lavender-800/50 bg-pastel-lavender-100 dark:bg-pastel-lavender-950/50 text-pastel-lavender-500 shadow-soft-sm">
                  <UserPlus className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-800 dark:text-white">
                    Provision Team Member
                  </h3>
                  <p className="text-[11px] text-slate-400 dark:text-neutral-500">
=======
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 dark:bg-carbon-950/70 p-3 sm:p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-lg border border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 p-4 sm:p-6 shadow-soft-lg">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-carbon-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-pastel-lavender-200 dark:border-pastel-lavender-400/30 bg-pastel-lavender-100 dark:bg-pastel-lavender-500/15 text-pastel-lavender-500 dark:text-pastel-lavender-300 shadow-soft-sm">
                  <UserPlus className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-800 dark:text-carbon-100">
                    Provision Team Member
                  </h3>
                  <p className="text-[11px] text-slate-400 dark:text-carbon-500">
>>>>>>> main
                    Create Firebase credentials and assign RBAC role
                  </p>
                </div>
              </div>
              <button
                onClick={handleCloseModal}
<<<<<<< HEAD
                className="rounded-md border border-slate-200 dark:border-neutral-700 p-1 text-slate-400 hover:bg-slate-50 dark:hover:bg-neutral-800 hover:text-slate-600 dark:hover:text-neutral-200"
=======
                className="rounded-md border border-slate-200 dark:border-carbon-700 p-1 text-slate-400 dark:text-carbon-500 hover:bg-slate-50 dark:hover:bg-carbon-800 hover:text-slate-600 dark:hover:text-carbon-200"
>>>>>>> main
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleCreateUser} className="mt-4 space-y-3.5">
              <div>
<<<<<<< HEAD
                <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1">
=======
                <label className="block text-xs font-semibold text-slate-700 dark:text-carbon-300 mb-1">
>>>>>>> main
                  Full Name
                </label>
                <div className="relative">
                  <UserIcon className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-carbon-500" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Vikram Malhotra"
<<<<<<< HEAD
                    className="w-full rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 pl-9 pr-3 py-2 text-xs text-slate-800 dark:text-neutral-100 placeholder-slate-400 dark:placeholder-neutral-500 shadow-soft-sm focus:border-pastel-lavender-400 focus:outline-none focus:ring-2 focus:ring-pastel-lavender-100 dark:focus:ring-pastel-lavender-950/40"
=======
                    className="w-full rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-950 pl-9 pr-3 py-2 text-base sm:text-xs text-slate-800 dark:text-carbon-100 placeholder-slate-400 dark:placeholder-carbon-500 shadow-soft-sm focus:border-pastel-lavender-400 focus:outline-none focus:ring-2 focus:ring-pastel-lavender-100 dark:focus:ring-pastel-lavender-500/20"
>>>>>>> main
                  />
                </div>
              </div>

              <div>
<<<<<<< HEAD
                <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1">
=======
                <label className="block text-xs font-semibold text-slate-700 dark:text-carbon-300 mb-1">
>>>>>>> main
                  Agency Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-carbon-500" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. vikram@nexusforgeagency.in"
<<<<<<< HEAD
                    className="w-full rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 pl-9 pr-3 py-2 text-xs text-slate-800 dark:text-neutral-100 placeholder-slate-400 dark:placeholder-neutral-500 shadow-soft-sm focus:border-pastel-lavender-400 focus:outline-none focus:ring-2 focus:ring-pastel-lavender-100 dark:focus:ring-pastel-lavender-950/40"
=======
                    className="w-full rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-950 pl-9 pr-3 py-2 text-base sm:text-xs text-slate-800 dark:text-carbon-100 placeholder-slate-400 dark:placeholder-carbon-500 shadow-soft-sm focus:border-pastel-lavender-400 focus:outline-none focus:ring-2 focus:ring-pastel-lavender-100 dark:focus:ring-pastel-lavender-500/20"
>>>>>>> main
                  />
                </div>
              </div>

              {/* Password with See Password option */}
              <div>
                <div className="flex items-center justify-between mb-1">
<<<<<<< HEAD
                  <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300">
                    Initial Password
                  </label>
                  <span className="text-[10px] text-slate-400 dark:text-neutral-500 font-mono">min 6 chars</span>
=======
                  <label className="block text-xs font-semibold text-slate-700 dark:text-carbon-300">
                    Initial Password
                  </label>
                  <span className="text-[10px] text-slate-400 dark:text-carbon-500 font-mono">min 6 chars</span>
>>>>>>> main
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-carbon-500" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
<<<<<<< HEAD
                    className="w-full rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 pl-9 pr-10 py-2 text-xs text-slate-800 dark:text-neutral-100 placeholder-slate-400 dark:placeholder-neutral-500 shadow-soft-sm focus:border-pastel-lavender-400 focus:outline-none focus:ring-2 focus:ring-pastel-lavender-100 dark:focus:ring-pastel-lavender-950/40"
=======
                    className="w-full rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-950 pl-9 pr-10 py-2 text-base sm:text-xs text-slate-800 dark:text-carbon-100 placeholder-slate-400 dark:placeholder-carbon-500 shadow-soft-sm focus:border-pastel-lavender-400 focus:outline-none focus:ring-2 focus:ring-pastel-lavender-100 dark:focus:ring-pastel-lavender-500/20"
>>>>>>> main
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    tabIndex={-1}
<<<<<<< HEAD
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-neutral-200 transition-colors"
=======
                    className="absolute right-3 top-2.5 text-slate-400 dark:text-carbon-500 hover:text-slate-600 dark:hover:text-carbon-300 transition-colors"
>>>>>>> main
                    title={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Confirm Password with See Password option */}
              <div>
<<<<<<< HEAD
                <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1">
=======
                <label className="block text-xs font-semibold text-slate-700 dark:text-carbon-300 mb-1">
>>>>>>> main
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-carbon-500" />
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••••••"
<<<<<<< HEAD
                    className={`w-full rounded-md border bg-white dark:bg-neutral-800 pl-9 pr-10 py-2 text-xs text-slate-800 dark:text-neutral-100 placeholder-slate-400 dark:placeholder-neutral-500 shadow-soft-sm focus:outline-none focus:ring-2 ${
                      passwordsMismatch
                        ? "border-rose-300 dark:border-rose-700 focus:border-rose-400 focus:ring-rose-100"
                        : passwordsMatch
                        ? "border-pastel-mint-300 dark:border-pastel-mint-700 focus:border-pastel-mint-400 focus:ring-pastel-mint-100"
                        : "border-slate-200 dark:border-neutral-700 focus:border-pastel-lavender-400 focus:ring-pastel-lavender-100"
=======
                    className={`w-full rounded-md border bg-white dark:bg-carbon-950 pl-9 pr-10 py-2 text-base sm:text-xs text-slate-800 dark:text-carbon-100 placeholder-slate-400 dark:placeholder-carbon-500 shadow-soft-sm focus:outline-none focus:ring-2 ${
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
                    tabIndex={-1}
<<<<<<< HEAD
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-neutral-200 transition-colors"
=======
                    className="absolute right-3 top-2.5 text-slate-400 dark:text-carbon-500 hover:text-slate-600 dark:hover:text-carbon-300 transition-colors"
>>>>>>> main
                    title={showConfirmPassword ? "Hide password" : "Show password"}
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>

                {/* Password match indicator */}
                {passwordsMatch && (
<<<<<<< HEAD
                  <div className="flex items-center gap-1.5 text-[11px] text-pastel-mint-600 dark:text-pastel-mint-400 font-medium mt-1">
=======
                  <div className="flex items-center gap-1.5 text-[11px] text-pastel-mint-600 dark:text-pastel-mint-300 font-medium mt-1">
>>>>>>> main
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Passwords match perfectly</span>
                  </div>
                )}
                {passwordsMismatch && (
                  <div className="flex items-center gap-1.5 text-[11px] text-rose-500 dark:text-rose-400 font-medium mt-1">
                    <AlertCircle className="h-3.5 w-3.5" />
                    <span>Passwords do not match</span>
                  </div>
                )}
              </div>

              {/* Dynamic Role Selection */}
              <div>
<<<<<<< HEAD
                <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1">
=======
                <label className="block text-xs font-semibold text-slate-700 dark:text-carbon-300 mb-1">
>>>>>>> main
                  RBAC Role & Clearance
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
<<<<<<< HEAD
                  className="w-full rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-3 py-2 text-xs text-slate-800 dark:text-neutral-100 shadow-soft-sm focus:border-pastel-lavender-400 focus:outline-none focus:ring-2 focus:ring-pastel-lavender-100"
=======
                  className="w-full rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-950 px-3 py-2 text-base sm:text-xs text-slate-800 dark:text-carbon-100 shadow-soft-sm focus:border-pastel-lavender-400 focus:outline-none focus:ring-2 focus:ring-pastel-lavender-100 dark:focus:ring-pastel-lavender-500/20"
>>>>>>> main
                >
                  {customRoles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} {r.is_system ? "(System)" : ""}
                    </option>
                  ))}
                </select>
              </div>

<<<<<<< HEAD
              {/* Admin Security Password Verification */}
              <div className="rounded-md border border-pastel-peach-200 dark:border-pastel-peach-800/50 bg-pastel-peach-50/60 dark:bg-pastel-peach-950/30 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-neutral-100">
                    <ShieldCheck className="h-3.5 w-3.5 text-pastel-peach-500" />
                    <span>Admin Security Password</span>
                  </label>
                  <span className="text-[10px] font-medium text-pastel-peach-600 dark:text-pastel-peach-400">Required</span>
                </div>

                {!securityStatus.configured ? (
                  <div className="rounded border border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/40 p-2 text-[11px] text-amber-800 dark:text-amber-300 space-y-1.5">
                    <p className="font-medium">
                      Admin Security Password is not configured yet.
                    </p>
                    {isAdmin ? (
                      <Link
                        href="/security"
                        onClick={handleCloseModal}
                        className="inline-flex items-center gap-1 font-semibold text-pastel-peach-600 dark:text-pastel-peach-400 underline hover:text-pastel-peach-700"
                      >
                        <KeyRound className="h-3 w-3" />
                        <span>Set password in Admin Security Vault →</span>
                      </Link>
                    ) : (
                      <p>Please ask an Admin / CTO to configure it in Admin Security.</p>
                    )}
                  </div>
                ) : (
                  <div className="relative">
                    <KeyRound className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type={showAdminPassword ? "text" : "password"}
                      required
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="Enter Admin Security Password to authorize"
                      className="w-full rounded-md border border-pastel-peach-200 dark:border-pastel-peach-800/60 bg-white dark:bg-neutral-800 pl-9 pr-10 py-2 text-xs text-slate-800 dark:text-neutral-100 placeholder-slate-400 dark:placeholder-neutral-500 shadow-soft-sm focus:border-pastel-peach-400 focus:outline-none focus:ring-2 focus:ring-pastel-peach-100 dark:focus:ring-pastel-peach-950/40"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAdminPassword(!showAdminPassword)}
                      tabIndex={-1}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-neutral-200 transition-colors"
                      title={showAdminPassword ? "Hide password" : "Show password"}
                    >
                      {showAdminPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-5 flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-neutral-300 hover:bg-slate-50 dark:hover:bg-neutral-700"
=======
              <div className="mt-5 flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-carbon-800">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="rounded-md border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-800 px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-carbon-300 hover:bg-slate-50 dark:hover:bg-carbon-700"
>>>>>>> main
                >
                  Cancel
                </button>
                <button
                  type="submit"
<<<<<<< HEAD
                  disabled={submitting || passwordsMismatch || !securityStatus.configured || !adminPassword.trim()}
                  className="rounded-md border border-pastel-lavender-300 bg-pastel-lavender-500 px-4 py-2 text-xs font-semibold text-white shadow-soft-sm hover:bg-pastel-lavender-400 disabled:opacity-50 transition-all active:scale-95"
=======
                  disabled={submitting || passwordsMismatch}
                  className="rounded-md border border-pastel-lavender-300 dark:border-pastel-lavender-400/50 bg-pastel-lavender-500 px-4 py-2 text-xs font-semibold text-white shadow-soft-sm hover:bg-pastel-lavender-400 disabled:opacity-50 transition-all active:scale-95"
>>>>>>> main
                >
                  {submitting ? "Provisioning..." : "Provision Account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Member Authorization Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-lg border border-rose-200 dark:border-rose-900/60 bg-white dark:bg-neutral-900 p-6 shadow-soft-lg">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-neutral-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-md border border-rose-200 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/40 text-rose-500 shadow-soft-sm">
                  <ShieldAlert className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Authorize Member Deletion
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                    Admin Security Password required to permanently remove account
                  </p>
                </div>
              </div>
              <button
                onClick={handleCloseDeleteModal}
                disabled={deletingUser}
                className="rounded-md border border-slate-200 dark:border-neutral-700 p-1 text-slate-400 hover:bg-slate-50 dark:hover:bg-neutral-800 hover:text-slate-600 dark:hover:text-neutral-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleDeleteUser} className="mt-4 space-y-4">
              <div className="rounded-md border border-rose-100 dark:border-rose-900/50 bg-rose-50/60 dark:bg-rose-950/30 p-3 text-xs">
                <p className="text-slate-700 dark:text-neutral-300">
                  You are about to permanently remove{" "}
                  <span className="font-bold text-slate-900 dark:text-white">{deleteTarget.name}</span>{" "}
                  (<span className="font-mono text-slate-600 dark:text-neutral-400">{deleteTarget.email}</span>).
                </p>
                <p className="mt-1 text-[11px] text-rose-600 dark:text-rose-400 font-medium">
                  This deletes their Firebase credentials and revokes workspace access immediately.
                </p>
              </div>

              {!securityStatus.configured ? (
                <div className="rounded-md border border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/40 p-3 text-xs text-amber-800 dark:text-amber-300 space-y-1.5">
                  <p className="font-semibold">Admin Security Password Not Configured</p>
                  <p className="text-[11px]">
                    Deletion is locked until an Admin Security Password is set.
                  </p>
                  {isAdmin ? (
                    <Link
                      href="/security"
                      onClick={handleCloseDeleteModal}
                      className="inline-flex items-center gap-1 font-semibold text-pastel-peach-600 dark:text-pastel-peach-400 underline hover:text-pastel-peach-700"
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      <span>Configure in Admin Security Vault →</span>
                    </Link>
                  ) : (
                    <p className="text-[11px]">Please ask an Admin / CTO to configure it.</p>
                  )}
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-neutral-300 mb-1.5">
                    Admin Security Password
                  </label>
                  <div className="relative">
                    <KeyRound className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type={showDeleteAdminPassword ? "text" : "password"}
                      required
                      autoFocus
                      value={deleteAdminPassword}
                      onChange={(e) => setDeleteAdminPassword(e.target.value)}
                      placeholder="Enter Admin Security Password"
                      className="w-full rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 pl-9 pr-10 py-2 text-xs text-slate-800 dark:text-neutral-100 placeholder-slate-400 dark:placeholder-neutral-500 shadow-soft-sm focus:border-rose-400 focus:outline-none focus:ring-2 focus:ring-rose-100 dark:focus:ring-rose-950/40"
                    />
                    <button
                      type="button"
                      onClick={() => setShowDeleteAdminPassword(!showDeleteAdminPassword)}
                      tabIndex={-1}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-neutral-200 transition-colors"
                      title={showDeleteAdminPassword ? "Hide password" : "Show password"}
                    >
                      {showDeleteAdminPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 border-t border-slate-100 dark:border-neutral-800 pt-3">
                <button
                  type="button"
                  disabled={deletingUser}
                  onClick={handleCloseDeleteModal}
                  className="rounded-md border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-neutral-300 hover:bg-slate-50 dark:hover:bg-neutral-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={deletingUser || !securityStatus.configured || !deleteAdminPassword.trim()}
                  className="rounded-md border border-rose-300 bg-rose-500 px-4 py-2 text-xs font-semibold text-white shadow-soft-sm hover:bg-rose-600 disabled:opacity-50 transition-all active:scale-95"
                >
                  {deletingUser ? "Deleting..." : "Authorize & Delete"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
