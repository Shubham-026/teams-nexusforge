"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { TeamMember, UserRole } from "@/lib/types";
import { getTeamMembers, getSupabaseClient } from "@/lib/supabase";
import {
  createTeamUser,
  deleteTeamUser,
  updateTeamUserRole,
} from "@/app/actions/adminUserActions";
import { getAdminSecurityStatusAction } from "@/app/actions/adminSecurityActions";
import type { AdminSecurityStatus } from "@/lib/adminSecurity";
import { useToast } from "@/context/ToastContext";
import { useAuth } from "@/context/AuthContext";
import { Drawer } from "@/components/ui/Drawer";
import { RoleManagement } from "./RoleManagement";
import {
  UserPlus,
  Trash2,
  Lock,
  Search,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
} from "lucide-react";

export const TeamManagement: React.FC = () => {
  const { user: currentUser, customRoles, canManageRoles, isAdmin } = useAuth();
  const { success, error: toastError, info } = useToast();

  const [activeTab, setActiveTab] = useState<"members" | "roles">("members");
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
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

  const [deleteTarget, setDeleteTarget] = useState<TeamMember | null>(null);
  const [deleteAdminPassword, setDeleteAdminPassword] = useState("");
  const [showDeleteAdminPassword, setShowDeleteAdminPassword] = useState(false);
  const [deletingUser, setDeletingUser] = useState(false);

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

  const resetDrawerState = () => {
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

  const handleOpenProvisionDrawer = () => {
    resetDrawerState();
    fetchSecurityStatus();
    setIsDrawerOpen(true);
  };

  const handleCloseProvisionDrawer = () => {
    resetDrawerState();
    setIsDrawerOpen(false);
  };

  const handleOpenDeleteDrawer = (member: TeamMember) => {
    setDeleteTarget(member);
    setDeleteAdminPassword("");
    setShowDeleteAdminPassword(false);
    fetchSecurityStatus();
  };

  const handleCloseDeleteDrawer = () => {
    setDeleteTarget(null);
    setDeleteAdminPassword("");
    setShowDeleteAdminPassword(false);
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password.length < 6) {
      toastError("Password too short", "Password must be at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      toastError("Password mismatch", "Password and Confirm Password do not match.");
      return;
    }

    if (!adminPassword.trim()) {
      toastError("Authorization required", "Enter the Admin Security Password.");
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
      } catch {
        actionThrew = true;
      }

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

      success("Member provisioned", `Account created for ${name} (${role}).`);
      handleCloseProvisionDrawer();
      await fetchMembers();
    } catch (err: any) {
      toastError("Provision failed", err?.message || "Failed to create user");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteTarget) return;

    const { id: uid, name: memberName, email: memberEmail } = deleteTarget;

    if (uid === currentUser?.uid || memberEmail === currentUser?.email) {
      toastError("Restricted action", "You cannot delete your own account.");
      return;
    }

    if (!deleteAdminPassword.trim()) {
      toastError("Authorization required", "Enter the Admin Security Password.");
      return;
    }

    setDeletingUser(true);
    try {
      let res: any = null;
      let actionThrew = false;

      try {
        res = await deleteTeamUser(uid, memberEmail, deleteAdminPassword);
      } catch {
        actionThrew = true;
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
        success("Member deleted", `${memberName} removed from Firebase Auth & Supabase.`);
      } else {
        info("Removed from directory", `${memberName} removed from Supabase directory.`);
      }
      handleCloseDeleteDrawer();
      await fetchMembers();
    } catch (err: any) {
      toastError("Delete failed", err?.message || "Failed to delete user");
    } finally {
      setDeletingUser(false);
    }
  };

  const handleRoleChange = async (uid: string, newRole: UserRole, memberEmail?: string) => {
    if (uid === currentUser?.uid || (memberEmail && memberEmail === currentUser?.email)) {
      toastError("Restricted action", "You cannot change your own Administrator role");
      return;
    }

    const matchedCustomRole = customRoles.find((r) => r.id === newRole);
    const assignedColor = matchedCustomRole?.color || "lavender";

    setMembers((prev) =>
      prev.map((m) =>
        m.id === uid || (memberEmail && m.email === memberEmail)
          ? { ...m, role: newRole, color: assignedColor }
          : m
      )
    );

    try {
      try {
        const client = getSupabaseClient();
        let query = client
          .from("team_members")
          .update({ role: newRole, color: assignedColor });
        if (memberEmail) {
          query = query.or(`id.eq.${uid},email.ilike.${memberEmail}`);
        } else {
          query = query.eq("id", uid);
        }
        await query;
      } catch {}

      const res = await updateTeamUserRole(uid, newRole, memberEmail);
      if (!res.success) throw new Error(res.error);

      success("Role updated", `Assigned ${matchedCustomRole?.name || newRole}`);
      await fetchMembers();
    } catch (err: any) {
      toastError("Update failed", err?.message || "Failed to update role");
      await fetchMembers();
    }
  };

  const filtered = members.filter((m) => {
    const matchSearch =
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.email.toLowerCase().includes(search.toLowerCase());
    const matchRole = roleFilter === "all" || m.role === roleFilter;
    return matchSearch && matchRole;
  });

  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;
  const passwordsMismatch = confirmPassword.length > 0 && password !== confirmPassword;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("members")}
            className={`whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              activeTab === "members"
                ? "border-pastel-lavender-border bg-pastel-lavender-bg text-pastel-lavender-ink"
                : "border-hairline bg-surface-elevated text-ink-2 hover:text-ink"
            }`}
          >
            Team ({members.length})
          </button>
          {canManageRoles && (
            <button
              type="button"
              onClick={() => setActiveTab("roles")}
              className={`whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                activeTab === "roles"
                  ? "border-pastel-lavender-border bg-pastel-lavender-bg text-pastel-lavender-ink"
                  : "border-hairline bg-surface-elevated text-ink-2 hover:text-ink"
              }`}
            >
              Roles ({customRoles.length})
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={handleOpenProvisionDrawer}
          className="nf-btn-primary self-start sm:self-auto"
        >
          <UserPlus className="h-3.5 w-3.5" />
          <span>Provision member</span>
        </button>
      </div>

      {!securityStatus.configured && isAdmin && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-pastel-amber-border bg-pastel-amber-bg px-4 py-2.5 text-xs text-pastel-amber-ink">
          <span>Admin Security Password is not set yet. Configure it in the Security tab before provisioning accounts.</span>
          <Link href="/settings?tab=security" className="font-semibold underline whitespace-nowrap">
            Open Security Vault
          </Link>
        </div>
      )}

      {activeTab === "roles" && canManageRoles ? (
        <RoleManagement onRoleUpdated={fetchMembers} />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center border-y border-hairline py-3">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-muted" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search members…"
                className="nf-input pl-9"
              />
            </div>

            <select
              aria-label="Filter by role"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="nf-input sm:w-48"
            >
              <option value="all">All roles</option>
              {customRoles.map((cr) => (
                <option key={cr.id} value={cr.id}>
                  {cr.name}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="space-y-3 animate-pulse">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-12 w-full rounded bg-surface-subtle" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="border-y border-hairline py-10 text-center text-xs text-ink-muted">
              No team members match your filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="nf-table">
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Role</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((m) => {
                    const isSelf = m.id === currentUser?.uid || m.email === currentUser?.email;
                    return (
                      <tr key={m.id}>
                        <td>
                          <div className="flex items-center gap-3">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-pastel-lavender-border bg-pastel-lavender-bg text-xs font-semibold text-pastel-lavender-ink">
                              {m.avatar_initials || "NF"}
                            </span>
                            <div className="min-w-0">
                              <p className="font-medium text-ink truncate">
                                {m.name}{" "}
                                {isSelf && (
                                  <span className="ml-1 text-[11px] text-ink-muted">(You)</span>
                                )}
                              </p>
                              <p className="font-mono text-[11px] text-ink-muted truncate">
                                {m.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td>
                          <select
                            aria-label={`Change role for ${m.name}`}
                            disabled={isSelf}
                            value={m.role}
                            onChange={(e) =>
                              handleRoleChange(m.id, e.target.value as UserRole, m.email)
                            }
                            className="rounded-md border border-hairline bg-surface-elevated px-2.5 py-1 text-xs font-medium text-ink disabled:opacity-60 focus:border-[var(--focus-ring)] focus:outline-none"
                          >
                            {customRoles.map((cr) => (
                              <option key={cr.id} value={cr.id}>
                                {cr.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="text-right">
                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() => handleOpenDeleteDrawer(m)}
                            aria-label={`Remove ${m.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-muted hover:bg-pastel-rose-bg hover:text-pastel-rose-ink disabled:opacity-35 disabled:pointer-events-none"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Provision Drawer */}
      <Drawer
        open={isDrawerOpen}
        onClose={handleCloseProvisionDrawer}
        title="Provision Team Account"
        subtitle="Creates Firebase Auth credentials and syncs Supabase role profile."
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleCloseProvisionDrawer}
              className="nf-btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="provision-user-form"
              disabled={submitting}
              className="nf-btn-primary"
            >
              {submitting ? "Provisioning…" : "Create account"}
            </button>
          </div>
        }
      >
        <form id="provision-user-form" onSubmit={handleCreateUser} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="prov-name" className="mb-1 block text-xs font-medium text-ink-2">
                Full name
              </label>
              <input
                id="prov-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Rivera"
                className="nf-input"
              />
            </div>

            <div>
              <label htmlFor="prov-role" className="mb-1 block text-xs font-medium text-ink-2">
                Initial role
              </label>
              <select
                id="prov-role"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="nf-input"
              >
                {customRoles.map((cr) => (
                  <option key={cr.id} value={cr.id}>
                    {cr.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="prov-email" className="mb-1 block text-xs font-medium text-ink-2">
              Agency email
            </label>
            <input
              id="prov-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@nexusforgeagency.in"
              className="nf-input"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label htmlFor="prov-pw" className="text-xs font-medium text-ink-2">
                  Password
                </label>
                <span className="text-[11px] text-ink-muted">Min 6 chars</span>
              </div>
              <div className="relative">
                <input
                  id="prov-pw"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="nf-input pr-9"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Toggle password"
                  className="absolute right-2.5 top-2 text-ink-muted hover:text-ink"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="prov-pw-conf" className="mb-1 block text-xs font-medium text-ink-2">
                Confirm password
              </label>
              <div className="relative">
                <input
                  id="prov-pw-conf"
                  type={showConfirmPassword ? "text" : "password"}
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="nf-input pr-9"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label="Toggle confirm password"
                  className="absolute right-2.5 top-2 text-ink-muted hover:text-ink"
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>

          {passwordsMatch && (
            <p className="flex items-center gap-1 text-[11px] text-pastel-mint-ink">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Passwords match
            </p>
          )}
          {passwordsMismatch && (
            <p className="flex items-center gap-1 text-[11px] text-pastel-rose-ink">
              <AlertCircle className="h-3.5 w-3.5" />
              Passwords do not match
            </p>
          )}

          <div className="border-t border-hairline pt-4">
            <label htmlFor="prov-admin-pw" className="mb-1 block text-xs font-medium text-ink-2">
              Admin security password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-muted" />
              <input
                id="prov-admin-pw"
                type={showAdminPassword ? "text" : "password"}
                required
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="Required authorization key"
                className="nf-input pl-9 pr-9"
              />
              <button
                type="button"
                onClick={() => setShowAdminPassword(!showAdminPassword)}
                aria-label="Toggle admin password"
                className="absolute right-2.5 top-2 text-ink-muted hover:text-ink"
              >
                {showAdminPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </form>
      </Drawer>

      {/* Delete Member Drawer */}
      <Drawer
        open={Boolean(deleteTarget)}
        onClose={handleCloseDeleteDrawer}
        title="Remove Team Member"
        subtitle="Revokes workspace access and deletes directory record."
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleCloseDeleteDrawer}
              className="nf-btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="delete-member-form"
              disabled={deletingUser}
              className="nf-btn-danger"
            >
              {deletingUser ? "Deleting…" : "Confirm removal"}
            </button>
          </div>
        }
      >
        {deleteTarget && (
          <form id="delete-member-form" onSubmit={handleDeleteUser} className="space-y-4">
            <div className="rounded-xl border border-pastel-rose-border bg-pastel-rose-bg p-4 text-xs">
              <p className="font-semibold text-pastel-rose-ink">{deleteTarget.name}</p>
              <p className="font-mono text-[11px] text-ink-2 mt-0.5">{deleteTarget.email}</p>
            </div>

            <div>
              <label htmlFor="del-admin-pw" className="mb-1 block text-xs font-medium text-ink-2">
                Admin security password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-muted" />
                <input
                  id="del-admin-pw"
                  type={showDeleteAdminPassword ? "text" : "password"}
                  required
                  value={deleteAdminPassword}
                  onChange={(e) => setDeleteAdminPassword(e.target.value)}
                  placeholder="Enter Admin Security Password"
                  className="nf-input pl-9 pr-9"
                />
                <button
                  type="button"
                  onClick={() => setShowDeleteAdminPassword(!showDeleteAdminPassword)}
                  aria-label="Toggle admin password"
                  className="absolute right-2.5 top-2 text-ink-muted hover:text-ink"
                >
                  {showDeleteAdminPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </form>
        )}
      </Drawer>
    </div>
  );
};
