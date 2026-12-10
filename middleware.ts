import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Retrieve user role and auth token from cookies
  const role = request.cookies.get("user_role")?.value;
  const token = request.cookies.get("auth_token")?.value;

  // 1. Strict Protection for Website CMS: Admin / CTO ONLY (Core Technical Functionality)
  if (pathname.startsWith("/cms")) {
    if (role !== "admin") {
      const url = request.nextUrl.clone();
      url.pathname = "/tasks";
      url.searchParams.set("access_denied", "cms_admin_only");
      return NextResponse.redirect(url);
    }
  }

  // 1b. Strict Protection for Admin Security Vault: Admin / CTO ONLY
  if (pathname.startsWith("/security")) {
    if (role !== "admin") {
      const url = request.nextUrl.clone();
      url.pathname = "/tasks";
      url.searchParams.set("access_denied", "security_admin_only");
      return NextResponse.redirect(url);
    }
  }

  // 2. Strict Protection for Team & Role Governance: Admin / CTO & CEO ONLY
  if (pathname.startsWith("/team")) {
    if (role !== "admin" && role !== "ceo") {
      const url = request.nextUrl.clone();
      url.pathname = "/tasks";
      url.searchParams.set("access_denied", "team_admin_only");
      return NextResponse.redirect(url);
    }
  }

  // 3. Strict Protection for CRM / Outreach / Growth: Sales Manager, Lead Manager, CEO, Admin ONLY
  if (
    pathname.startsWith("/growth") ||
    pathname.startsWith("/crm") ||
    pathname.startsWith("/outreach")
  ) {
    const allowed =
      role === "admin" ||
      role === "ceo" ||
      role === "sales_manager" ||
      role === "lead_manager";
    if (!allowed) {
      const url = request.nextUrl.clone();
      url.pathname = "/tasks";
      url.searchParams.set("access_denied", "crm_sales_only");
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/cms/:path*",
    "/security/:path*",
    "/team/:path*",
    "/crm/:path*",
    "/outreach/:path*",
    "/growth/:path*",
  ],
};
