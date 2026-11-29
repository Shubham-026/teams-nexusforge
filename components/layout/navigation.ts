import {
  LayoutDashboard,
  Kanban,
  FileText,
  Users,
  Briefcase,
  UserCheck,
  LucideIcon,
} from "lucide-react";

export type NavAccent = "lavender" | "mint" | "sky" | "peach";

export interface NavItem {
  name: string;
  shortName: string;
  href: string;
  icon: LucideIcon;
  badge: string;
  accent: NavAccent;
  visible: boolean;
}

export interface NavPermissions {
  canAccessCRM: boolean;
  canAccessCMS: boolean;
  canManageUsers: boolean;
  canManageRoles: boolean;
}

/**
 * Returns RBAC-filtered navigation items shared between the desktop sidebar and mobile top bar.
 */
export function getNavItems({
  canAccessCRM,
  canAccessCMS,
  canManageUsers,
  canManageRoles,
}: NavPermissions): NavItem[] {
  return [
    {
      name: "Dashboard",
      shortName: "Dashboard",
      href: "/dashboard",
      icon: LayoutDashboard,
      badge: "Overview",
      accent: "lavender" as const,
      visible: true,
    },
    {
      name: "Task Board",
      shortName: "Tasks",
      href: "/tasks",
      icon: Kanban,
      badge: "Active",
      accent: "lavender" as const,
      visible: true,
    },
    {
      name: "CRM & Leads",
      shortName: "CRM",
      href: "/crm",
      icon: Briefcase,
      badge: "Pipeline",
      accent: "sky" as const,
      visible: canAccessCRM,
    },
    {
      name: "Website CMS",
      shortName: "CMS",
      href: "/cms",
      icon: FileText,
      badge: "Admin",
      accent: "mint" as const,
      visible: canAccessCMS,
    },
    {
      name: "Team & Roles",
      shortName: "Team",
      href: "/team",
      icon: Users,
      badge: "RBAC",
      accent: "peach" as const,
      visible: canManageUsers || canManageRoles,
    },
    {
      name: "My Profile",
      shortName: "Profile",
      href: "/profile",
      icon: UserCheck,
      badge: "Account",
      accent: "lavender" as const,
      visible: true,
    },
  ].filter((item) => item.visible);
}

export function getNavActiveClass(accent: NavAccent, isActive: boolean): string {
  if (!isActive) {
    return "border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900";
  }
  switch (accent) {
    case "lavender":
      return "bg-pastel-lavender-50 text-slate-900 border-pastel-lavender-200 shadow-soft-sm";
    case "mint":
      return "bg-pastel-mint-50 text-slate-900 border-pastel-mint-200 shadow-soft-sm";
    case "sky":
      return "bg-pastel-sky-50 text-slate-900 border-pastel-sky-200 shadow-soft-sm";
    case "peach":
      return "bg-pastel-peach-50 text-slate-900 border-pastel-peach-200 shadow-soft-sm";
    default:
      return "bg-slate-50 text-slate-900 border-slate-200 shadow-soft-sm";
  }
}

export function getNavIconColor(accent: NavAccent, isActive: boolean): string {
  if (!isActive) return "text-slate-400 group-hover:text-slate-600";
  switch (accent) {
    case "lavender":
      return "text-pastel-lavender-500";
    case "mint":
      return "text-pastel-mint-500";
    case "sky":
      return "text-pastel-sky-500";
    case "peach":
      return "text-pastel-peach-500";
    default:
      return "text-slate-700";
  }
}
