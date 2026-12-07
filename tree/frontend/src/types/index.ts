export type Role = "admin" | "user";

export interface User {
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

export interface UserRow extends User {
  summaries_count: number;
}

export interface Species {
  id: number;
  scientific_name: string;
  habitat: string | null;
  diet: string | null;
  lifespan: string | null;
  size: string | null;
  conservation_status: string | null;
  fun_fact: string | null;
}

export interface TreeNode {
  id: number;
  parent_id: number | null;
  level: number;
  name: string;
  description: string | null;
  icon: string | null;
  position: number;
  species_count: number;
  species: Species | null;
}

export interface LevelInfo {
  level: number;
  label: string;
}

export interface PathStep {
  level: number;
  rank: string;
  name: string;
  description: string;
}

export interface SummaryItem extends Species {
  name: string;
  group: string;
  class_name: string;
  path: PathStep[];
}

export interface SummaryResult {
  items: SummaryItem[];
  totals: { count: number; group_count: number; class_count: number };
  groups: { name: string; count: number }[];
  text: string;
}

export interface SavedSummaryRow {
  id: number;
  title: string;
  note: string | null;
  item_count: number;
  created_at: string;
  groups: string[];
}

export interface SavedSummary {
  id: number;
  title: string;
  note: string | null;
  created_at: string;
  species_ids: number[];
  result: SummaryResult;
}

export interface NodePayload {
  name: string;
  description: string;
  icon?: string | null;
  species?: {
    scientific_name: string;
    habitat: string;
    diet: string;
    lifespan: string;
    size: string;
    conservation_status: string;
    fun_fact: string;
  };
}

export interface AdminStats {
  stats: { species: number; groups: number; nodes: number; users: number; summaries: number };
  levels: { level: number; label: string; count: number }[];
  top_species: { id: number; name: string; saves: number }[];
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
}

export interface LogRow {
  id: number;
  action: string;
  entity_type: string | null;
  entity_id: number | null;
  details: string | null;
  created_at: string;
  first_name: string | null;
  last_name: string | null;
  role: Role | null;
}
