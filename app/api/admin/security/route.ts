import { NextRequest, NextResponse } from "next/server";
import { getAdminSecurityStatus, setAdminSecurityPassword } from "@/lib/adminSecurity";

export async function GET() {
  try {
    const status = await getAdminSecurityStatus();
    return NextResponse.json(status);
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to fetch security status" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { idToken, currentPassword, newPassword } = body || {};

    const result = await setAdminSecurityPassword({
      idToken,
      currentPassword,
      newPassword,
    });

    if (!result.success) {
      const status = result.error?.startsWith("Forbidden") ? 403 : 400;
      return NextResponse.json(result, { status });
    }

    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to update security password" },
      { status: 500 }
    );
  }
}
