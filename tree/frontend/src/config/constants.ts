import type { Role } from "@/types";

export const APP_NAME = "Animal Classification";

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

export const GROUP_ICONS: { value: string; label: string }[] = [
  { value: "tree", label: "Tree" },
  { value: "leaf", label: "Leaf" },
  { value: "fish", label: "Fish" },
];

export const ROLE_LABEL: Record<Role, string> = {
  admin: "Admin",
  user: "User",
};

export const ACTION_LABEL: Record<string, string> = {
  login: "Log In",
  logout: "Log Out",
  signup: "Sign Up",
  node_create: "Item Added",
  node_update: "Item Edited",
  node_delete: "Item Deleted",
  summary_save: "Summary Saved",
  summary_delete: "Summary Deleted",
  user_create: "User Added",
  user_update: "User Updated",
  profile_update: "Profile Updated",
  password_change: "Password Changed",
  avatar_update: "Photo Changed",
  avatar_remove: "Photo Removed",
};

export const action_label = (action: string) => ACTION_LABEL[action] ?? action.replace(/_/g, " ");

export const PAGE_SIZE = 15;
export const SELECTION_LIMIT = 50;
