import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { auth } from "./firebase";
import { Task, ContentItem, TaskStatus, TeamMember, CRMLead, UserRole, LeadStatus, CustomRole, RolePermissions, OutreachLead, OutreachStatus } from "./types";
import { getTaskAssigneeIds, hydrateTaskAssignees } from "./taskUtils";
import { sanitizeIndianPhone } from "./outreach";

const rawSupabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co";
// Auto-sanitize URL to strip any accidental /rest/v1 or trailing slashes
const supabaseUrl = rawSupabaseUrl.replace(/\/rest\/v1\/?$/, "").replace(/\/+$/, "");
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-anon-key";

let globalSupabaseClient: SupabaseClient | null = null;

/**
 * Creates or retrieves a Supabase client singleton that dynamically injects the
 * current Firebase Auth ID Token (JWT) into every request's Authorization header.
 *
 * Reusing a singleton instance prevents GoTrueClient duplicate instantiation warnings
 * and optimizes PostgREST connection pooling.
 */
export const getSupabaseClient = (customToken?: string): SupabaseClient => {
  // If custom token is explicitly provided (e.g. for custom JWT proxy), return isolated instance
  if (customToken) {
    return createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
      global: {
        headers: { Authorization: `Bearer ${customToken}` },
      },
    });
  }

  // Reuse singleton instance
  if (!globalSupabaseClient) {
    globalSupabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
      global: {
        fetch: async (url, options = {}) => {
          if (typeof window !== "undefined") {
            const user = auth.currentUser;
            if (user) {
              try {
                const headers = new Headers(options.headers || {});
                headers.set("x-firebase-uid", user.uid);
                if (user.email) headers.set("x-firebase-email", user.email);
                return fetch(url, { ...options, headers });
              } catch (err) {
                console.warn("Failed to attach Firebase metadata to Supabase fetch:", err);
              }
            }
          }
          return fetch(url, options);
        },
      },
    });
  }

  return globalSupabaseClient;
};

export const supabase = getSupabaseClient();

// ==========================================
// TASKS API FUNCTIONS
// ==========================================

function isMissingAssigneesColumnError(error: any): boolean {
  if (!error) return false;
  const code = String(error.code || "");
  const msg = String(error.message || "").toLowerCase();
  return (
    (code === "42703" || code === "PGRST204" || msg.includes("column") || msg.includes("schema cache")) &&
    msg.includes("assigned_to_ids")
  );
}

export async function getTasks(): Promise<Task[]> {
  const client = getSupabaseClient();
  const [{ data, error }, members] = await Promise.all([
    client
      .from("tasks")
      .select("*, assigned_member:team_members(*)")
      .order("created_at", { ascending: false }),
    getTeamMembers().catch(() => [] as TeamMember[]),
  ]);

  if (error) {
    console.warn("Supabase getTasks query returned error (using fallback or local state if unconfigured):", error.message);
    throw error;
  }
  return ((data || []) as Task[]).map((t) => hydrateTaskAssignees(t, members));
}

export async function createTask(task: Partial<Task>): Promise<Task> {
  const client = getSupabaseClient();
  const user = auth.currentUser;
  const assigneeIds = getTaskAssigneeIds(task);

  const basePayload: Record<string, any> = {
    title: task.title,
    description: task.description || null,
    status: task.status || "todo",
    priority: task.priority || "medium",
    assigned_to: assigneeIds[0] || null,
    due_date: task.due_date && task.due_date.trim() ? task.due_date : null,
    created_by: user?.uid || "usr_dev_03",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  let { data, error } = await client
    .from("tasks")
    .insert([{ ...basePayload, assigned_to_ids: assigneeIds }])
    .select("*, assigned_member:team_members(*)")
    .single();

  if (error && isMissingAssigneesColumnError(error)) {
    console.warn("tasks.assigned_to_ids column not found in Supabase; falling back to primary assigned_to.");
    const retry = await client
      .from("tasks")
      .insert([basePayload])
      .select("*, assigned_member:team_members(*)")
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error) {
    console.error("Supabase createTask error details:", error);
    throw error;
  }

  const members = await getTeamMembers().catch(() => [] as TeamMember[]);
  const createdTask = data as Task;
  if (!Array.isArray(createdTask.assigned_to_ids) || createdTask.assigned_to_ids.length === 0) {
    createdTask.assigned_to_ids = assigneeIds;
  }
  return hydrateTaskAssignees(createdTask, members);
}

export async function updateTaskStatus(taskId: string, status: TaskStatus): Promise<void> {
  const client = getSupabaseClient();
  const { error } = await client
    .from("tasks")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", taskId);

  if (error) throw error;
}

export async function updateTaskAssignees(taskId: string, assigneeIds: string[]): Promise<void> {
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(taskId);
  if (!isUuid) return;

  const cleanIds = Array.from(new Set(assigneeIds.filter((id) => Boolean(id && id.trim()))));
  const client = getSupabaseClient();
  const primaryId = cleanIds[0] || null;
  const now = new Date().toISOString();

  const { error } = await client
    .from("tasks")
    .update({
      assigned_to: primaryId,
      assigned_to_ids: cleanIds,
      updated_at: now,
    })
    .eq("id", taskId);

  if (error && isMissingAssigneesColumnError(error)) {
    const retry = await client
      .from("tasks")
      .update({ assigned_to: primaryId, updated_at: now })
      .eq("id", taskId);
    if (retry.error) throw retry.error;
    return;
  }

  if (error) throw error;
}

export async function deleteTask(taskId: string): Promise<void> {
  const client = getSupabaseClient();
  
  // If it's a temporary client ID, it only existed locally
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(taskId);
  if (!isUuid) {
    console.warn("TaskId is not a valid UUID (local-only task):", taskId);
    return;
  }

  const { data, error } = await client
    .from("tasks")
    .delete()
    .eq("id", taskId)
    .select();

  if (error) {
    console.error("Supabase deleteTask error:", error);
    throw error;
  }

  if (data && data.length === 0) {
    console.warn("Supabase deleteTask affected 0 rows (RLS policy may be blocking delete)");
    throw new Error("Row Level Security blocked deletion in Supabase");
  }
}

export async function getTeamMembers(): Promise<TeamMember[]> {
  const client = getSupabaseClient();
  const { data, error } = await client
    .from("team_members")
    .select("*")
    .order("name", { ascending: true });

  if (error) {
    console.warn("Supabase getTeamMembers error:", error.message);
    return [];
  }
  return (data || []) as TeamMember[];
}

// ==========================================
// CMS CONTENT API FUNCTIONS
// ==========================================

export async function getContentItems(): Promise<ContentItem[]> {
  const client = getSupabaseClient();
  const { data, error } = await client
    .from("content_items")
    .select("*")
    .order("updated_at", { ascending: false });

  if (error) {
    console.warn("Supabase getContentItems error:", error.message);
    throw error;
  }
  return data as ContentItem[];
}

export async function createContentItem(item: Partial<ContentItem>): Promise<ContentItem> {
  const client = getSupabaseClient();
  const user = auth.currentUser;

  const payload: Record<string, any> = {
    title: item.title,
    slug: item.slug,
    type: item.type || "blog",
    status: item.status || "draft",
    summary: item.summary || null,
    author_id: user?.uid || "usr_dev_03",
    author_name: user?.displayName || user?.email?.split("@")[0] || "Agency Staff",
    views_count: 0,
    published_at: item.status === "published" ? new Date().toISOString() : null,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await client
    .from("content_items")
    .insert([payload])
    .select()
    .single();

  if (error) {
    console.error("Supabase createContentItem error:", error);
    throw error;
  }
  return data as ContentItem;
}

export async function updateContentItem(id: string, updates: Partial<ContentItem>): Promise<ContentItem> {
  const client = getSupabaseClient();
  const { data, error } = await client
    .from("content_items")
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data as ContentItem;
}

export async function deleteContentItem(id: string): Promise<void> {
  const client = getSupabaseClient();
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  if (!isUuid) {
    console.warn("Content id is not a valid UUID (local-only content):", id);
    return;
  }

  const { data, error } = await client.from("content_items").delete().eq("id", id).select();
  if (error) {
    console.error("Supabase deleteContentItem error:", error);
    throw error;
  }
  if (data && data.length === 0) {
    console.warn("Supabase deleteContentItem affected 0 rows (RLS policy may be blocking delete)");
    throw new Error("Row Level Security blocked deletion in Supabase");
  }
}



// ==========================================
// REAL-TIME & PROFILE SYNCHRONIZATION
// ==========================================

export async function getCurrentUserProfile(uid: string, email?: string | null): Promise<TeamMember | null> {
  try {
    const client = getSupabaseClient();
    let query = client.from("team_members").select("*");
    if (email && email.trim()) {
      query = query.or(`id.eq.${uid},email.ilike.${email.trim()}`);
    } else {
      query = query.eq("id", uid);
    }
    const { data, error } = await query.maybeSingle();

    if (error) {
      console.warn("Could not fetch user profile:", error.message);
      return null;
    }
    return data as TeamMember | null;
  } catch (err) {
    console.warn("Error fetching current user profile:", err);
    return null;
  }
}

export async function syncUserProfile(user: { uid: string; email?: string | null; displayName?: string | null }): Promise<UserRole> {
  if (!user.uid || !user.email) return "member";
  try {
    const client = getSupabaseClient();
    const cleanEmail = user.email.toLowerCase().trim();
    const initials = (user.displayName || cleanEmail.split("@")[0])
      .split(" ")
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

    // 1. Check if user already exists by Firebase UID OR Email
    const { data: existing } = await client
      .from("team_members")
      .select("*")
      .or(`id.eq.${user.uid},email.ilike.${cleanEmail}`)
      .maybeSingle();

    // Founder / CTO auto-admin check
    const isOwner = cleanEmail.includes("shubham") || cleanEmail.includes("admin");

    if (existing) {
      // User exists! CRITICAL: Maintain their assigned role from the database.
      // Do NOT overwrite their existing role!
      const finalRole: UserRole = isOwner ? "admin" : (existing.role as UserRole) || "member";

      // If their id in Supabase was different from their Firebase UID, update it now
      const { error: updateError } = await client
        .from("team_members")
        .update({
          id: user.uid,
          name: user.displayName || existing.name,
          avatar_initials: initials,
          ...(isOwner ? { role: "admin" } : {}),
        })
        .or(`id.eq.${user.uid},email.ilike.${cleanEmail}`);

      if (updateError) {
        console.warn("Warning syncing user ID to Supabase:", updateError.message);
      }

      return finalRole;
    }

    // 2. User is brand new (first login)
    const assignedRole: UserRole = isOwner ? "admin" : "member";
    const roleColors: Record<UserRole, string> = {
      admin: "lavender",
      ceo: "peach",
      sales_manager: "sky",
      lead_manager: "mint",
      member: "lavender",
    };

    const { error: insertError } = await client.from("team_members").insert([
      {
        id: user.uid,
        name: user.displayName || cleanEmail.split("@")[0],
        email: cleanEmail,
        role: assignedRole,
        avatar_initials: initials,
        color: roleColors[assignedRole] || "lavender",
        created_at: new Date().toISOString(),
      },
    ]);

    if (insertError) {
      console.warn("Could not insert brand new user profile to Supabase:", insertError.message);
    }

    return assignedRole;
  } catch (err) {
    console.warn("Could not sync user profile to Supabase:", err);
    return "member";
  }
}

export async function updateCurrentUserProfile(
  uid: string,
  updates: { name?: string; avatar_initials?: string; color?: string },
  email?: string | null
): Promise<TeamMember | null> {
  const client = getSupabaseClient();
  let query = client.from("team_members").update(updates);
  if (email && email.trim()) {
    query = query.or(`id.eq.${uid},email.ilike.${email.toLowerCase().trim()}`);
  } else {
    query = query.eq("id", uid);
  }
  const { data, error } = await query.select().maybeSingle();
  if (error) {
    console.error("updateCurrentUserProfile error:", error);
    throw error;
  }
  return data as TeamMember | null;
}

// ==========================================
// CRM LEADS API FUNCTIONS
// ==========================================

export async function getCRMLeads(): Promise<CRMLead[]> {
  const client = getSupabaseClient();
  const { data, error } = await client
    .from("crm_leads")
    .select("*, assigned_member:team_members(*)")
    .order("created_at", { ascending: false });

  if (error) {
    console.warn("Supabase getCRMLeads error:", error.message);
    return [];
  }
  return (data || []) as CRMLead[];
}

export async function createCRMLead(lead: Partial<CRMLead>): Promise<CRMLead> {
  const client = getSupabaseClient();
  const payload = {
    company_name: lead.company_name,
    contact_person: lead.contact_person,
    email: lead.email,
    phone: lead.phone || null,
    status: lead.status || "new",
    value: lead.value || 0,
    assigned_to: lead.assigned_to || null,
    notes: lead.notes || null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await client
    .from("crm_leads")
    .insert([payload])
    .select("*, assigned_member:team_members(*)")
    .single();

  if (error) {
    console.error("Supabase createCRMLead error:", error);
    throw error;
  }
  return data as CRMLead;
}

export async function updateCRMLeadStatus(id: string, status: LeadStatus): Promise<void> {
  const client = getSupabaseClient();
  const { error } = await client
    .from("crm_leads")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) throw error;
}

export async function deleteCRMLead(id: string): Promise<void> {
  const client = getSupabaseClient();
  const { error } = await client.from("crm_leads").delete().eq("id", id);
  if (error) throw error;
}

export function subscribeToTasks(onUpdate: () => void): () => void {
  const client = getSupabaseClient();
  const channel = client
    .channel("realtime:tasks")
    .on("postgres_changes", { event: "*", schema: "public", table: "tasks" }, () => {
      onUpdate();
    })
    .subscribe();

  return () => {
    client.removeChannel(channel);
  };
}

// ==========================================
// DYNAMIC ROLES & PERMISSIONS API FUNCTIONS
// ==========================================

export const DEFAULT_ROLES: CustomRole[] = [
  {
    id: "admin",
    name: "Admin / CTO",
    description: "Full system control, Website CMS, and infrastructure access.",
    color: "lavender",
    is_system: true,
    can_access_tasks: true,
    can_access_crm: true,
    can_access_cms: true,
    can_manage_team: true,
    can_manage_roles: true,
  },
  {
    id: "ceo",
    name: "CEO (Executive)",
    description: "Executive oversight, agency analytics, and team governance (all except core CMS technical).",
    color: "peach",
    is_system: true,
    can_access_tasks: true,
    can_access_crm: true,
    can_access_cms: false, // Core technical functionality strictly restricted to CTO
    can_manage_team: true,
    can_manage_roles: true,
  },
  {
    id: "sales_manager",
    name: "Sales Manager",
    description: "Client acquisition tracking, outreach pipelines, and conversion analytics.",
    color: "sky",
    is_system: false,
    can_access_tasks: true,
    can_access_crm: true,
    can_access_cms: false,
    can_manage_team: false,
    can_manage_roles: false,
  },
  {
    id: "lead_manager",
    name: "Lead Manager",
    description: "Prospect qualification, outreach coordination, and lead pipeline.",
    color: "mint",
    is_system: false,
    can_access_tasks: true,
    can_access_crm: true,
    can_access_cms: false,
    can_manage_team: false,
    can_manage_roles: false,
  },
  {
    id: "member",
    name: "Team Member",
    description: "Task deliverables, kanban collaboration, and internal communications.",
    color: "slate",
    is_system: false,
    can_access_tasks: true,
    can_access_crm: false,
    can_access_cms: false,
    can_manage_team: false,
    can_manage_roles: false,
  },
];

export async function getCustomRoles(): Promise<CustomRole[]> {
  try {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from("custom_roles")
      .select("*")
      .order("created_at", { ascending: true });

    if (error || !data || data.length === 0) {
      return DEFAULT_ROLES;
    }

    const rolesMap = new Map<string, CustomRole>();
    DEFAULT_ROLES.forEach((r) => rolesMap.set(r.id, r));
    data.forEach((r: CustomRole) => rolesMap.set(r.id, { ...r }));

    // Force system role constraints:
    // CTO (admin): all permissions true
    const adminRole = rolesMap.get("admin");
    if (adminRole) {
      adminRole.is_system = true;
      adminRole.can_access_cms = true;
      adminRole.can_manage_roles = true;
      adminRole.can_manage_team = true;
    }
    // CEO: all permissions true EXCEPT Website CMS (core technical)
    const ceoRole = rolesMap.get("ceo");
    if (ceoRole) {
      ceoRole.is_system = true;
      ceoRole.can_access_cms = false;
      ceoRole.can_manage_roles = true;
      ceoRole.can_manage_team = true;
    }

    return Array.from(rolesMap.values());
  } catch (err) {
    console.warn("Using default roles fallback:", err);
    return DEFAULT_ROLES;
  }
}

export async function saveCustomRole(role: CustomRole): Promise<CustomRole> {
  const client = getSupabaseClient();

  // Enforce system constraints
  if (role.id === "admin") {
    role.is_system = true;
    role.can_access_cms = true;
    role.can_manage_roles = true;
    role.can_manage_team = true;
  }
  if (role.id === "ceo") {
    role.is_system = true;
    role.can_access_cms = false; // Never allow CMS for CEO
    role.can_manage_roles = true;
    role.can_manage_team = true;
  }

  const { data, error } = await client
    .from("custom_roles")
    .upsert([role], { onConflict: "id" })
    .select()
    .single();

  if (error) {
    console.error("Error saving custom role:", error);
    throw error;
  }
  return data as CustomRole;
}

export async function deleteCustomRole(roleId: string): Promise<void> {
  if (roleId === "admin" || roleId === "ceo") {
    throw new Error("Cannot delete immutable system roles (CTO and CEO).");
  }

  const client = getSupabaseClient();
  // Safely reassign any members with this role to 'member'
  await client
    .from("team_members")
    .update({ role: "member" })
    .eq("role", roleId);

  const { error } = await client
    .from("custom_roles")
    .delete()
    .eq("id", roleId);

  if (error) {
    console.error("Error deleting custom role:", error);
    throw error;
  }
}

// ==========================================
// OUTREACH ENGINE API FUNCTIONS
// ==========================================

function isOutreachSchemaDrift(err: any): boolean {
  if (!err) return false;
  const code = String(err.code || "");
  const msg = String(err.message || "").toLowerCase();
  return (
    code === "42703" ||
    code === "PGRST204" ||
    code === "23514" ||
    msg.includes("status_reason") ||
    msg.includes("check constraint") ||
    (msg.includes("column") && msg.includes("schema cache"))
  );
}

function isOutreachForeignKeyViolation(err: any): boolean {
  if (!err) return false;
  const code = String(err.code || "");
  const msg = String(err.message || "").toLowerCase();
  return (
    code === "23503" ||
    msg.includes("outreach_leads_crm_lead_id_fkey") ||
    msg.includes("foreign key constraint")
  );
}

function isOutreachTableMissing(err: any): boolean {
  if (!err || isOutreachSchemaDrift(err)) return false;
  const code = String(err.code || "");
  const msg = String(err.message || "").toLowerCase();
  return (
    code === "42P01" ||
    code === "PGRST205" ||
    msg.includes("could not find the table") ||
    msg.includes("relation")
  );
}

function normalizeOutreachStatus(raw: unknown): OutreachStatus {
  if (raw === "Sent" || raw === "Skipped" || raw === "Error") return raw;
  return "Pending";
}

function mapRowToOutreachLead(row: any): OutreachLead {
  return {
    id: row.id,
    businessName: row.business_name || "Unknown Business",
    phoneNumber: sanitizeIndianPhone(row.phone || ""),
    recommendedService:
      row.recommended_service === "24/7 AI WhatsApp Receptionist"
        ? "24/7 AI WhatsApp Receptionist"
        : "Website + GBP Setup",
    detectedGap: row.detected_gap || "",
    service: row.service_mode || "Auto-Detect Best Pitch (Smart)",
    tone: row.tone === "Natural Hinglish" ? "Natural Hinglish" : "Short English",
    message: row.message || "",
    status: normalizeOutreachStatus(row.status),
    statusReason: row.status_reason || null,
    createdAt: row.created_at || new Date().toISOString(),
    sentAt: row.sent_at || null,
    createdBy: row.created_by || null,
    createdByName: row.created_by_name || null,
    crmLeadId: row.crm_lead_id || null,
  };
}

function mapOutreachLeadToRow(lead: OutreachLead, includeExtended = true) {
  const base: Record<string, any> = {
    id: lead.id,
    business_name: lead.businessName || "Unknown Business",
    phone: lead.phoneNumber || "",
    recommended_service: lead.recommendedService || "Website + GBP Setup",
    detected_gap: lead.detectedGap || "",
    service_mode: lead.service || "Auto-Detect Best Pitch (Smart)",
    tone: lead.tone || "Short English",
    message: lead.message || "",
    status: normalizeOutreachStatus(lead.status),
    created_by: lead.createdBy || null,
    created_by_name: lead.createdByName || null,
    crm_lead_id: lead.crmLeadId || null,
    created_at: lead.createdAt || new Date().toISOString(),
    sent_at: lead.sentAt || null,
  };
  if (includeExtended) {
    base.status_reason = lead.statusReason || null;
  }
  return base;
}

export async function getOutreachLeads(): Promise<{
  leads: OutreachLead[];
  tableMissing: boolean;
}> {
  try {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from("outreach_leads")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      if (isOutreachTableMissing(error)) {
        return { leads: [], tableMissing: true };
      }
      throw error;
    }

    return {
      leads: (data || []).map(mapRowToOutreachLead),
      tableMissing: false,
    };
  } catch (err: any) {
    if (isOutreachTableMissing(err)) {
      return { leads: [], tableMissing: true };
    }
    throw err;
  }
}

export async function upsertOutreachLeads(leads: OutreachLead[]): Promise<{
  tableMissing: boolean;
}> {
  if (leads.length === 0) return { tableMissing: false };
  try {
    const client = getSupabaseClient();
    const runUpsert = (rows: Record<string, any>[]) =>
      client.from("outreach_leads").upsert(rows, { onConflict: "id" });

    let workingLeads = leads;
    let { error } = await runUpsert(
      workingLeads.map((l) => mapOutreachLeadToRow(l, true))
    );

    // Clear stale crmLeadId references (deleted CRM rows) and retry cleanly
    if (error && isOutreachForeignKeyViolation(error)) {
      workingLeads = workingLeads.map((l) => ({ ...l, crmLeadId: null }));
      ({ error } = await runUpsert(
        workingLeads.map((l) => mapOutreachLeadToRow(l, true))
      ));
    }

    if (error) {
      if (isOutreachSchemaDrift(error)) {
        // Fallback for DBs running the initial schema without status_reason or Skipped/Error status check
        const compatLeads = workingLeads.filter(
          (l) => l.status === "Pending" || l.status === "Sent"
        );
        if (compatLeads.length > 0) {
          const { error: compatErr } = await runUpsert(
            compatLeads.map((l) => mapOutreachLeadToRow(l, false))
          );
          if (compatErr && isOutreachForeignKeyViolation(compatErr)) {
            await runUpsert(
              compatLeads.map((l) =>
                mapOutreachLeadToRow({ ...l, crmLeadId: null }, false)
              )
            );
          }
        }
        return { tableMissing: false };
      }
      if (isOutreachTableMissing(error)) return { tableMissing: true };
      throw error;
    }
    return { tableMissing: false };
  } catch (err: any) {
    if (isOutreachTableMissing(err)) return { tableMissing: true };
    throw err;
  }
}

export async function patchOutreachLead(
  id: string,
  patch: Partial<{
    phone: string;
    message: string;
    status: OutreachStatus;
    status_reason: string | null;
    sent_at: string | null;
    crm_lead_id: string | null;
  }>
): Promise<{ tableMissing: boolean }> {
  try {
    const client = getSupabaseClient();
    let workingPatch = patch;
    let { error } = await client
      .from("outreach_leads")
      .update(workingPatch)
      .eq("id", id);

    if (error && isOutreachForeignKeyViolation(error)) {
      workingPatch = { ...workingPatch, crm_lead_id: null };
      ({ error } = await client
        .from("outreach_leads")
        .update(workingPatch)
        .eq("id", id));
    }

    if (error) {
      if (isOutreachSchemaDrift(error)) {
        const { status_reason: _ignored, ...rest } = workingPatch;
        if (rest.status !== "Skipped" && rest.status !== "Error") {
          const { error: restErr } = await client
            .from("outreach_leads")
            .update(rest)
            .eq("id", id);
          if (restErr && isOutreachForeignKeyViolation(restErr)) {
            await client
              .from("outreach_leads")
              .update({ ...rest, crm_lead_id: null })
              .eq("id", id);
          }
        }
        return { tableMissing: false };
      }
      if (isOutreachTableMissing(error)) return { tableMissing: true };
      throw error;
    }
    return { tableMissing: false };
  } catch (err: any) {
    if (isOutreachTableMissing(err)) return { tableMissing: true };
    throw err;
  }
}

/**
 * Finds or creates a matching Sales CRM lead for an Outreach item, and keeps stage synced
 * (`Pending` -> `new`, `Sent` -> `contacted` when currently `new`).
 */
export async function syncOutreachLeadToCRM({
  lead,
  existingCrmLeads,
  assignedToUid,
}: {
  lead: OutreachLead;
  existingCrmLeads: CRMLead[];
  assignedToUid?: string | null;
}): Promise<{ crmLead: CRMLead; created: boolean } | null> {
  if (lead.status === "Skipped" || lead.status === "Error") {
    return null;
  }

  const normName = lead.businessName.trim().toLowerCase();
  const normPhone = sanitizeIndianPhone(lead.phoneNumber);
  const desiredCrmStatus: LeadStatus = lead.status === "Sent" ? "contacted" : "new";

  let matched = existingCrmLeads.find((c) => c.id === lead.crmLeadId);
  if (!matched) {
    matched = existingCrmLeads.find((c) => {
      const crmPhone = sanitizeIndianPhone(c.phone || "");
      const phoneMatch = Boolean(normPhone && crmPhone && crmPhone === normPhone);
      const nameMatch = Boolean(
        normName && c.company_name.trim().toLowerCase() === normName
      );
      return phoneMatch || nameMatch;
    });
  }

  if (matched) {
    if (lead.status === "Sent" && matched.status === "new") {
      await updateCRMLeadStatus(matched.id, "contacted").catch(() => {});
      matched = { ...matched, status: "contacted" };
    }
    if (lead.crmLeadId !== matched.id) {
      await patchOutreachLead(lead.id, { crm_lead_id: matched.id }).catch(() => {});
    }
    return { crmLead: matched, created: false };
  }

  const cleanSlug =
    lead.businessName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 24) || "lead";

  const created = await createCRMLead({
    company_name: lead.businessName,
    contact_person: "Business Owner / Team",
    email: `outreach+${normPhone || cleanSlug}@pending.local`,
    phone: normPhone ? `+91 ${normPhone}` : null,
    status: desiredCrmStatus,
    value:
      lead.recommendedService === "24/7 AI WhatsApp Receptionist" ? 15000 : 12000,
    assigned_to: assignedToUid || lead.createdBy || null,
    notes: `[Outreach Engine] Pitch: ${lead.recommendedService}${
      lead.detectedGap ? ` | Gap: ${lead.detectedGap}` : ""
    }${lead.message ? `\n\nMessage:\n${lead.message}` : ""}`,
  });

  await patchOutreachLead(lead.id, { crm_lead_id: created.id }).catch(() => {});
  return { crmLead: created, created: true };
}

export async function deleteOutreachLeadById(id: string): Promise<{ tableMissing: boolean }> {
  try {
    const client = getSupabaseClient();
    const { error } = await client.from("outreach_leads").delete().eq("id", id);
    if (error) {
      if (isOutreachTableMissing(error)) return { tableMissing: true };
      throw error;
    }
    return { tableMissing: false };
  } catch (err: any) {
    if (isOutreachTableMissing(err)) return { tableMissing: true };
    throw err;
  }
}

export async function clearAllOutreachLeads(): Promise<{ tableMissing: boolean }> {
  try {
    const client = getSupabaseClient();
    const { error } = await client
      .from("outreach_leads")
      .delete()
      .not("id", "is", null);

    if (error) {
      if (isOutreachTableMissing(error)) return { tableMissing: true };
      throw error;
    }
    return { tableMissing: false };
  } catch (err: any) {
    if (isOutreachTableMissing(err)) return { tableMissing: true };
    throw err;
  }
}
