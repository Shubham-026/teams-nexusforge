import {
  LayoutDashboard,
  Kanban,
  FileText,
  Users,
  Briefcase,
  MessageSquare,
  UserCheck,
  KeyRound,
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
  isAdmin?: boolean;
}

/**
 * Returns RBAC-filtered navigation items shared between the desktop sidebar and mobile top bar.
 */
export function getNavItems({
  canAccessCRM,
  canAccessCMS,
  canManageUsers,
  canManageRoles,
  isAdmin,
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
      name: "Outreach Engine",
      shortName: "Outreach",
      href: "/outreach",
      icon: MessageSquare,
      badge: "AI",
      accent: "mint" as const,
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
      name: "Admin Security",
      shortName: "Security",
      href: "/security",
      icon: KeyRound,
      badge: "Vault",
      accent: "peach" as const,
      visible: Boolean(isAdmin),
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
    return "border-transparent text-slate-600 dark:text-carbon-300 hover:bg-slate-50 dark:hover:bg-carbon-800/70 hover:text-slate-900 dark:hover:text-white";
  }
  switch (accent) {
    case "lavender":
      return "bg-pastel-lavender-50 dark:bg-pastel-lavender-500/15 text-slate-900 dark:text-carbon-100 border-pastel-lavender-200 dark:border-pastel-lavender-400/30 shadow-soft-sm";
    case "mint":
      return "bg-pastel-mint-50 dark:bg-pastel-mint-500/15 text-slate-900 dark:text-carbon-100 border-pastel-mint-200 dark:border-pastel-mint-400/30 shadow-soft-sm";
    case "sky":
      return "bg-pastel-sky-50 dark:bg-pastel-sky-500/15 text-slate-900 dark:text-carbon-100 border-pastel-sky-200 dark:border-pastel-sky-400/30 shadow-soft-sm";
    case "peach":
      return "bg-pastel-peach-50 dark:bg-pastel-peach-500/15 text-slate-900 dark:text-carbon-100 border-pastel-peach-200 dark:border-pastel-peach-400/30 shadow-soft-sm";
    default:
      return "bg-slate-50 dark:bg-carbon-800 text-slate-900 dark:text-carbon-100 border-slate-200 dark:border-carbon-700 shadow-soft-sm";
  }
}

export function getNavIconColor(accent: NavAccent, isActive: boolean): string {
  if (!isActive) return "text-slate-400 dark:text-carbon-500 group-hover:text-slate-600 dark:group-hover:text-carbon-300";
  switch (accent) {
    case "lavender":
      return "text-pastel-lavender-500 dark:text-pastel-lavender-300";
    case "mint":
      return "text-pastel-mint-500 dark:text-pastel-mint-300";
    case "sky":
      return "text-pastel-sky-500 dark:text-pastel-sky-300";
    case "peach":
      return "text-pastel-peach-500 dark:text-pastel-peach-300";
    default:
      return "text-slate-700 dark:text-carbon-200";
  }
}
