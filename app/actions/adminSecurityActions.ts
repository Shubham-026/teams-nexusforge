"use server";

import {
  getAdminSecurityStatus,
  setAdminSecurityPassword,
  AdminSecurityStatus,
} from "@/lib/adminSecurity";

/**
 * Returns whether the Admin Security Password is configured (never returns the hash).
 */
export async function getAdminSecurityStatusAction(): Promise<AdminSecurityStatus> {
  return getAdminSecurityStatus();
}

/**
 * Sets or updates the Admin Security Password (Admin / CTO only).
 */
export async function updateAdminSecurityPasswordAction(input: {
  idToken: string;
  currentPassword?: string;
  newPassword: string;
}) {
  return setAdminSecurityPassword(input);
}
