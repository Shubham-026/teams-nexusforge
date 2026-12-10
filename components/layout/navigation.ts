import {
  LayoutGrid,
  CheckSquare,
  TrendingUp,
  FileText,
  SlidersHorizontal,
  LucideIcon,
} from "lucide-react";

export interface NavItem {
  id: "overview" | "tasks" | "growth" | "content" | "settings";
  name: string;
  href: string;
  matchPrefixes: string[];
  icon: LucideIcon;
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
 * Returns RBAC-filtered navigation hubs for the top minimalist workspace bar.
 */
export function getNavItems({
  canAccessCRM,
  canAccessCMS,
  isAdmin,
}: NavPermissions): NavItem[] {
  const items: NavItem[] = [
    {
      id: "overview",
      name: "Overview",
      href: "/dashboard",
      matchPrefixes: ["/dashboard"],
      icon: LayoutGrid,
      visible: true,
    },
    {
      id: "tasks",
      name: "Tasks",
      href: "/tasks",
      matchPrefixes: ["/tasks"],
      icon: CheckSquare,
      visible: true,
    },
    {
      id: "growth",
      name: "Growth",
      href: "/growth",
      matchPrefixes: ["/growth", "/crm", "/outreach"],
      icon: TrendingUp,
      visible: canAccessCRM,
    },
    {
      id: "content",
      name: "Content",
      href: "/cms",
      matchPrefixes: ["/cms"],
      icon: FileText,
      visible: Boolean(isAdmin || canAccessCMS),
    },
    {
      id: "settings",
      name: "Settings",
      href: "/settings",
      matchPrefixes: ["/settings", "/team", "/security", "/profile"],
      icon: SlidersHorizontal,
      visible: true,
    },
  ];
  return items.filter((item) => item.visible);
}

export function isNavItemActive(item: NavItem, pathname: string): boolean {
  return item.matchPrefixes.some((prefix) => pathname.startsWith(prefix));
}
