"use client";

import React, { useState } from "react";
import { CustomRole } from "@/lib/types";
import { saveCustomRole, deleteCustomRole } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { Drawer } from "@/components/ui/Drawer";
import { Plus, Trash2, Lock, Check, X } from "lucide-react";

interface RoleManagementProps {
  onRoleUpdated?: () => void;
}

export const RoleManagement: React.FC<RoleManagementProps> = ({ onRoleUpdated }) => {
  const { customRoles, refreshRoles, isAdmin } = useAuth();
  const { success, error: toastError, info: toastInfo } = useToast();

  const [savingRoleId, setSavingRoleId] = useState<string | null>(null);
  const [deleteRoleId, setDeleteRoleId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [editedRoles, setEditedRoles] = useState<Record<string, CustomRole>>({});

  const [isAddDrawerOpen, setIsAddDrawerOpen] = useState(false);
  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleId, setNewRoleId] = useState("");
  const [newRoleDesc, setNewRoleDesc] = useState("");
  const [newRoleColor, setNewRoleColor] = useState<string>("lavender");
  const [newRoleTasks, setNewRoleTasks] = useState(true);
  const [newRoleCRM, setNewRoleCRM] = useState(false);
  const [newRoleCMS, setNewRoleCMS] = useState(false);
  const [newRoleTeam, setNewRoleTeam] = useState(false);
  const [creating, setCreating] = useState(false);

  const handleNameChange = (name: string) => {
    setNewRoleName(name);
    const slug = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");
    setNewRoleId(slug);
  };

  const getActiveRoleState = (role: CustomRole): CustomRole => {
    return editedRoles[role.id] || role;
  };

  const handleTogglePermission = (
    roleId: string,
    field: keyof Pick<
      CustomRole,
      "can_access_tasks" | "can_access_crm" | "can_access_cms" | "can_manage_team"
    >
  ) => {
    const original = customRoles.find((r) => r.id === roleId);
    if (!original) return;

    if (roleId === "admin") {
      toastInfo("Protected role", "Admin / CTO maintains unrestricted access.");
      return;
    }

    if (roleId === "ceo" && field === "can_access_cms") {
      toastError(
        "Technical boundary",
        "Website CMS is core technical functionality reserved for Admin / CTO."
      );
      return;
    }

    if (field === "can_access_cms" && !isAdmin) {
      toastError("CTO authorization required", "Only the CTO can grant Website CMS access.");
      return;
    }

    const current = getActiveRoleState(original);
    setEditedRoles((prev) => ({
      ...prev,
      [roleId]: { ...current, [field]: !current[field] },
    }));
  };

  const handleSaveRole = async (roleId: string) => {
    const roleToSave = editedRoles[roleId];
    if (!roleToSave) return;

    setSavingRoleId(roleId);
    try {
      await saveCustomRole(roleToSave);
      await refreshRoles();
      setEditedRoles((prev) => {
        const copy = { ...prev };
        delete copy[roleId];
        return copy;
      });
      success("Role updated", `Permissions saved for "${roleToSave.name}".`);
      onRoleUpdated?.();
    } catch (err: any) {
      toastError("Save failed", err?.message || "Could not save role changes");
    } finally {
      setSavingRoleId(null);
    }
  };

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoleName.trim() || !newRoleId.trim()) {
      toastError("Validation error", "Role name and identifier are required.");
      return;
    }

    const cleanId = newRoleId.trim().toLowerCase();
    if (customRoles.some((r) => r.id === cleanId)) {
      toastError("Conflict", `Role "${cleanId}" already exists.`);
      return;
    }

    setCreating(true);
    try {
      const payload: CustomRole = {
        id: cleanId,
        name: newRoleName.trim(),
        description: newRoleDesc.trim() || undefined,
        color: newRoleColor,
        is_system: false,
        can_access_tasks: newRoleTasks,
        can_access_crm: newRoleCRM,
        can_access_cms: isAdmin ? newRoleCMS : false,
        can_manage_team: newRoleTeam,
        can_manage_roles: false,
      };

      await saveCustomRole(payload);
      await refreshRoles();
      success("Role created", `Custom role "${newRoleName}" is active.`);
      setIsAddDrawerOpen(false);
      setNewRoleName("");
      setNewRoleId("");
      setNewRoleDesc("");
      setNewRoleColor("lavender");
      setNewRoleTasks(true);
      setNewRoleCRM(false);
      setNewRoleCMS(false);
      setNewRoleTeam(false);
      onRoleUpdated?.();
    } catch (err: any) {
      toastError("Creation failed", err?.message || "Could not create role");
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteRole = async () => {
    if (!deleteRoleId) return;
    setDeleting(true);
    try {
      await deleteCustomRole(deleteRoleId);
      await refreshRoles();
      success("Role deleted", "Assigned members were moved to Team Member.");
      setDeleteRoleId(null);
      onRoleUpdated?.();
    } catch (err: any) {
      toastError("Delete failed", err?.message || "Could not delete role");
    } finally {
      setDeleting(false);
    }
  };

  const permissionColumns: {
    key: keyof Pick<
      CustomRole,
      "can_access_tasks" | "can_access_crm" | "can_access_cms" | "can_manage_team"
    >;
    label: string;
  }[] = [
    { key: "can_access_tasks", label: "Tasks" },
    { key: "can_access_crm", label: "Growth CRM" },
    { key: "can_access_cms", label: "Content CMS" },
    { key: "can_manage_team", label: "Team Admin" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-semibold text-ink">Role Access Matrix</h3>
          <p className="mt-0.5 text-xs text-ink-2">
            Configure module permissions per role or define new custom roles.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAddDrawerOpen(true)}
          className="nf-btn-primary self-start sm:self-auto"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New custom role</span>
        </button>
      </div>

      {/* Architectural Permissions Table */}
      <div className="overflow-x-auto">
        <table className="nf-table">
          <thead>
            <tr>
              <th>Role</th>
              {permissionColumns.map((col) => (
                <th key={col.key} className="text-center">
                  {col.label}
                </th>
              ))}
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {customRoles.map((baseRole) => {
              const role = getActiveRoleState(baseRole);
              const isDirty = Boolean(editedRoles[baseRole.id]);
              const isSystemAdmin = role.id === "admin";

              return (
                <tr key={role.id}>
                  <td>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-ink">{role.name}</span>
                      {role.is_system && (
                        <span className="inline-flex items-center gap-1 rounded border border-hairline bg-surface px-1.5 py-0.5 text-[10px] text-ink-muted">
                          <Lock className="h-2.5 w-2.5" />
                          System
                        </span>
                      )}
                    </div>
                    <p className="font-mono text-[11px] text-ink-muted">{role.id}</p>
                  </td>

                  {permissionColumns.map((col) => {
                    const enabled = Boolean(role[col.key]);
                    const locked =
                      isSystemAdmin ||
                      (role.id === "ceo" && col.key === "can_access_cms") ||
                      (col.key === "can_access_cms" && !isAdmin);

                    return (
                      <td key={col.key} className="text-center">
                        <button
                          type="button"
                          onClick={() => handleTogglePermission(role.id, col.key)}
                          disabled={locked}
                          aria-label={`${role.name} ${col.label} permission`}
                          className={`inline-flex h-7 w-7 items-center justify-center rounded-md border transition-colors ${
                            enabled
                              ? "border-pastel-mint-border bg-pastel-mint-bg text-pastel-mint-ink"
                              : "border-hairline bg-surface-elevated text-ink-muted"
                          } ${locked ? "opacity-50 cursor-not-allowed" : "hover:border-hairline-strong"}`}
                        >
                          {enabled ? <Check className="h-3.5 w-3.5" /> : <X className="h-3 w-3 opacity-50" />}
                        </button>
                      </td>
                    );
                  })}

                  <td className="text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      {isDirty && (
                        <button
                          type="button"
                          onClick={() => handleSaveRole(role.id)}
                          disabled={savingRoleId === role.id}
                          className="nf-btn-mint min-h-[30px] px-2.5 py-1 text-[11px]"
                        >
                          {savingRoleId === role.id ? "Saving…" : "Save"}
                        </button>
                      )}
                      {!role.is_system && (
                        <button
                          type="button"
                          onClick={() => setDeleteRoleId(role.id)}
                          aria-label={`Delete ${role.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-muted hover:bg-pastel-rose-bg hover:text-pastel-rose-ink"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Add Custom Role Drawer */}
      <Drawer
        open={isAddDrawerOpen}
        onClose={() => setIsAddDrawerOpen(false)}
        title="Create Custom Role"
        subtitle="Define a role identifier and module access flags."
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsAddDrawerOpen(false)}
              className="nf-btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="create-role-form"
              disabled={creating}
              className="nf-btn-primary"
            >
              {creating ? "Creating…" : "Create role"}
            </button>
          </div>
        }
      >
        <form id="create-role-form" onSubmit={handleCreateRole} className="space-y-4">
          <div>
            <label htmlFor="role-name" className="mb-1 block text-xs font-medium text-ink-2">
              Role display name
            </label>
            <input
              id="role-name"
              type="text"
              required
              value={newRoleName}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g., Content Strategist"
              className="nf-input"
            />
          </div>

          <div>
            <label htmlFor="role-id" className="mb-1 block text-xs font-medium text-ink-2">
              System key
            </label>
            <input
              id="role-id"
              type="text"
              required
              value={newRoleId}
              onChange={(e) => setNewRoleId(e.target.value)}
              placeholder="content_strategist"
              className="nf-input font-mono"
            />
          </div>

          <div>
            <label htmlFor="role-desc" className="mb-1 block text-xs font-medium text-ink-2">
              Description
            </label>
            <input
              id="role-desc"
              type="text"
              value={newRoleDesc}
              onChange={(e) => setNewRoleDesc(e.target.value)}
              placeholder="Scope and responsibilities"
              className="nf-input"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-medium text-ink-2">Badge accent</span>
            <div className="grid grid-cols-4 gap-2">
              {["lavender", "mint", "sky", "peach"].map((tone) => (
                <button
                  key={tone}
                  type="button"
                  onClick={() => setNewRoleColor(tone)}
                  className={`rounded-lg border px-2 py-1.5 text-xs capitalize transition-colors ${
                    newRoleColor === tone
                      ? "border-pastel-lavender-border bg-pastel-lavender-bg text-pastel-lavender-ink font-medium"
                      : "border-hairline bg-surface-elevated text-ink-2"
                  }`}
                >
                  {tone}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 border-t border-hairline pt-4">
            <span className="block text-xs font-medium text-ink-2">Module permissions</span>
            <label className="flex items-center justify-between rounded-lg border border-hairline bg-surface px-3 py-2 text-xs">
              <span>Tasks &amp; Deliverables</span>
              <input
                type="checkbox"
                checked={newRoleTasks}
                onChange={(e) => setNewRoleTasks(e.target.checked)}
              />
            </label>
            <label className="flex items-center justify-between rounded-lg border border-hairline bg-surface px-3 py-2 text-xs">
              <span>Growth (Sales CRM &amp; Outreach)</span>
              <input
                type="checkbox"
                checked={newRoleCRM}
                onChange={(e) => setNewRoleCRM(e.target.checked)}
              />
            </label>
            {isAdmin && (
              <label className="flex items-center justify-between rounded-lg border border-hairline bg-surface px-3 py-2 text-xs">
                <span>Website Content CMS</span>
                <input
                  type="checkbox"
                  checked={newRoleCMS}
                  onChange={(e) => setNewRoleCMS(e.target.checked)}
                />
              </label>
            )}
            <label className="flex items-center justify-between rounded-lg border border-hairline bg-surface px-3 py-2 text-xs">
              <span>Team Management</span>
              <input
                type="checkbox"
                checked={newRoleTeam}
                onChange={(e) => setNewRoleTeam(e.target.checked)}
              />
            </label>
          </div>
        </form>
      </Drawer>

      {/* Delete Confirmation Drawer */}
      <Drawer
        open={Boolean(deleteRoleId)}
        onClose={() => setDeleteRoleId(null)}
        title="Delete Custom Role"
        subtitle="Members assigned to this role will fall back to Team Member."
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeleteRoleId(null)}
              className="nf-btn-secondary"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDeleteRole}
              disabled={deleting}
              className="nf-btn-danger"
            >
              {deleting ? "Deleting…" : "Confirm delete"}
            </button>
          </div>
        }
      >
        <p className="text-xs leading-relaxed text-ink-2">
          Removing custom role <span className="font-mono font-semibold text-ink">{deleteRoleId}</span> takes effect immediately across RBAC guards.
        </p>
      </Drawer>
    </div>
  );
};
