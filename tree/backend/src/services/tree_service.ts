import { get_all } from "../db/connection.js";
import { LEVEL_LABELS } from "../types.js";

export interface SpeciesDetail {
  id: number;
  scientific_name: string;
  habitat: string | null;
  diet: string | null;
  lifespan: string | null;
  size: string | null;
  conservation_status: string | null;
  fun_fact: string | null;
}

export interface NodeLite {
  id: number;
  parent_id: number | null;
  level: number;
  name: string;
  description: string | null;
}

export interface PathStep {
  level: number;
  rank: string;
  name: string;
  description: string;
}

export function load_node_map(): Map<number, NodeLite> {
  const rows = get_all<NodeLite>("SELECT id, parent_id, level, name, description FROM nodes");
  return new Map(rows.map((row) => [row.id, row]));
}

export function path_steps(map: Map<number, NodeLite>, id: number): PathStep[] {
  const steps: PathStep[] = [];
  let current = map.get(id);
  while (current) {
    steps.unshift({ level: current.level, rank: LEVEL_LABELS[current.level] ?? "", name: current.name, description: current.description ?? "" });
    current = current.parent_id === null ? undefined : map.get(current.parent_id);
  }
  return steps;
}

export function load_species(ids?: number[]): SpeciesDetail[] {
  const where = ids && ids.length > 0 ? `WHERE node_id IN (${ids.map(() => "?").join(", ")})` : "";
  return get_all<SpeciesDetail>(
    `SELECT node_id AS id, scientific_name, habitat, diet, lifespan, size, conservation_status, fun_fact FROM species ${where}`,
    ...(ids ?? []),
  );
}
