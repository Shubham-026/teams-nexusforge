import crypto from "crypto";
import { getAdminAuth } from "./firebaseAdmin";
import { getSupabaseClient } from "./supabase";

const ADMIN_PASSWORD_KEY = "admin_action_password_hash";

export interface AdminSecurityStatus {
  configured: boolean;
  tableMissing: boolean;
  updatedAt: string | null;
  updatedBy: string | null;
}

function isTableMissingError(err: any): boolean {
  if (!err) return false;
  const code = String(err.code || "");
  const msg = String(err.message || "").toLowerCase();
  return (
    code === "42P01" ||
    code === "PGRST205" ||
    msg.includes("does not exist") ||
    msg.includes("could not find the table") ||
    msg.includes("schema cache")
  );
}

/**
 * Generates a salted scrypt hash string formatted as `salt:hashHex`.
 */
export function hashSecurityPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = crypto.scryptSync(password, salt, 64);
  return `${salt}:${derivedKey.toString("hex")}`;
}

/**
 * Timing-safe verification of a plaintext password against a stored `salt:hashHex`.
 */
export function verifySecurityPasswordHash(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;

  const keyBuffer = Buffer.from(keyHex, "hex");
  const derivedBuffer = crypto.scryptSync(password, salt, 64);

  if (keyBuffer.length !== derivedBuffer.length) return false;
  return crypto.timingSafeEqual(keyBuffer, derivedBuffer);
}

/**
 * Checks whether the Admin Security Password is configured in Supabase `admin_settings`.
 */
export async function getAdminSecurityStatus(): Promise<AdminSecurityStatus> {
  try {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from("admin_settings")
      .select("value, updated_at, updated_by")
      .eq("key", ADMIN_PASSWORD_KEY)
      .maybeSingle();

    if (error) {
      if (isTableMissingError(error)) {
        return { configured: false, tableMissing: true, updatedAt: null, updatedBy: null };
      }
      console.warn("getAdminSecurityStatus query warning:", error.message);
      return { configured: false, tableMissing: false, updatedAt: null, updatedBy: null };
    }

    const configured = Boolean(data?.value && data.value.includes(":"));
    return {
      configured,
      tableMissing: false,
      updatedAt: data?.updated_at || null,
      updatedBy: data?.updated_by || null,
    };
  } catch (err: any) {
    if (isTableMissingError(err)) {
      return { configured: false, tableMissing: true, updatedAt: null, updatedBy: null };
    }
    return { configured: false, tableMissing: false, updatedAt: null, updatedBy: null };
  }
}

/**
 * Verifies the provided Admin Security Password against the stored scrypt hash.
 */
export async function verifyAdminSecurityPassword(
  password: string | undefined | null
): Promise<{
  valid: boolean;
  error?: string;
  notConfigured?: boolean;
  tableMissing?: boolean;
}> {
  if (!password || !password.trim()) {
    return { valid: false, error: "Admin security password is required to perform this action." };
  }

  try {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from("admin_settings")
      .select("value")
      .eq("key", ADMIN_PASSWORD_KEY)
      .maybeSingle();

    if (error) {
      if (isTableMissingError(error)) {
        return {
          valid: false,
          tableMissing: true,
          notConfigured: true,
          error:
            "Admin security settings table is not initialized yet. An Admin must run the database schema update and set the security password in Admin Security.",
        };
      }
      return { valid: false, error: error.message || "Could not verify admin security password." };
    }

    if (!data?.value) {
      return {
        valid: false,
        notConfigured: true,
        error:
          "Admin security password is not configured yet. An Admin must set it in the Admin Security page first.",
      };
    }

    const matches = verifySecurityPasswordHash(password, data.value);
    if (!matches) {
      return { valid: false, error: "Incorrect admin security password. Authorization denied." };
    }

    return { valid: true };
  } catch (err: any) {
    return {
      valid: false,
      error: err?.message || "Failed to verify admin security password.",
    };
  }
}

/**
 * Verifies a Firebase ID token belongs to a user with the `admin` role.
 */
export async function verifyCallerIsAdmin(idToken?: string | null): Promise<{
  authorized: boolean;
  uid?: string;
  email?: string;
  error?: string;
}> {
  if (!idToken) {
    return { authorized: false, error: "Authentication token is required." };
  }

  let uid: string | undefined;
  let email: string | undefined;

  // Strategy A: Firebase Admin SDK
  const admin = getAdminAuth();
  if (admin) {
    try {
      const decoded = await admin.verifyIdToken(idToken);
      uid = decoded.uid;
      email = decoded.email;
    } catch (err: any) {
      return { authorized: false, error: "Invalid or expired session token." };
    }
  } else {
    // Strategy B: Firebase Identity Toolkit REST API lookup
    const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
    if (!apiKey) {
      return { authorized: false, error: "Missing Firebase API key configuration." };
    }

    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      }
    );

    const lookupData = await lookupRes.json();
    if (!lookupRes.ok || !lookupData?.users?.[0]) {
      return { authorized: false, error: "Invalid or expired authentication session." };
    }

    uid = lookupData.users[0].localId;
    email = lookupData.users[0].email;
  }

  if (!uid) {
    return { authorized: false, error: "Could not resolve authenticated user identity." };
  }

  const cleanEmail = (email || "").toLowerCase().trim();
  const isOwnerFallback = cleanEmail.includes("shubham") || cleanEmail.includes("admin");

  const client = getSupabaseClient();
  let query = client.from("team_members").select("role");
  if (cleanEmail) {
    query = query.or(`id.eq.${uid},email.ilike.${cleanEmail}`);
  } else {
    query = query.eq("id", uid);
  }

  const { data: member } = await query.maybeSingle();
  const resolvedRole = member?.role || (isOwnerFallback ? "admin" : "member");

  if (resolvedRole !== "admin") {
    return {
      authorized: false,
      uid,
      email: cleanEmail,
      error: "Forbidden: Only an Administrator (CTO) can manage the Admin Security Password.",
    };
  }

  return { authorized: true, uid, email: cleanEmail || uid };
}

/**
 * Sets or updates the Admin Security Password in Supabase `admin_settings`.
 * Requires a verified Admin caller; requires `currentPassword` when already configured.
 */
export async function setAdminSecurityPassword(params: {
  idToken: string;
  currentPassword?: string;
  newPassword: string;
}): Promise<{ success: boolean; error?: string; tableMissing?: boolean }> {
  const { idToken, currentPassword, newPassword } = params;

  const caller = await verifyCallerIsAdmin(idToken);
  if (!caller.authorized) {
    return { success: false, error: caller.error || "Unauthorized access." };
  }

  if (!newPassword || newPassword.length < 6) {
    return {
      success: false,
      error: "Admin security password must be at least 6 characters long.",
    };
  }

  const status = await getAdminSecurityStatus();
  if (status.tableMissing) {
    return {
      success: false,
      tableMissing: true,
      error: "Database table `admin_settings` does not exist yet. Please run the SQL setup first.",
    };
  }

  if (status.configured) {
    const check = await verifyAdminSecurityPassword(currentPassword);
    if (!check.valid) {
      return {
        success: false,
        error:
          check.error === "Admin security password is required to perform this action."
            ? "Current admin security password is required."
            : check.error || "Current password is incorrect.",
      };
    }
  }

  const hashed = hashSecurityPassword(newPassword);
  const client = getSupabaseClient();
  const { error } = await client.from("admin_settings").upsert(
    [
      {
        key: ADMIN_PASSWORD_KEY,
        value: hashed,
        updated_by: caller.email || caller.uid || "admin",
        updated_at: new Date().toISOString(),
      },
    ],
    { onConflict: "key" }
  );

  if (error) {
    if (isTableMissingError(error)) {
      return {
        success: false,
        tableMissing: true,
        error: "Database table `admin_settings` does not exist yet.",
      };
    }
    return { success: false, error: error.message || "Failed to update security password." };
  }

  return { success: true };
}
