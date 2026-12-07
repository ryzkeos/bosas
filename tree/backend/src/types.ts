export const ROLES = ["admin", "user"] as const;
export type Role = (typeof ROLES)[number];

export const MAX_LEVEL = 7;

export const LEVEL_LABELS: Record<number, string> = {
  1: "Kingdom",
  2: "Group",
  3: "Class",
  4: "Order",
  5: "Family",
  6: "Genus",
  7: "Species",
};

export const GROUP_ICONS = ["tree", "leaf", "fish"] as const;

export interface AuthUser {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  role: Role;
  status: "active" | "inactive";
  created_at: string;
  last_login_at: string | null;
  avatar_version: string | null;
}

export interface NodeRow {
  id: number;
  parent_id: number | null;
  level: number;
  name: string;
  description: string | null;
  icon: string | null;
  position: number;
  created_at: string;
  updated_at: string;
}
