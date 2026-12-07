import { load_node_map, load_species, path_steps, type PathStep, type SpeciesDetail } from "./tree_service.js";

export interface SummaryItem extends SpeciesDetail {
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

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

export function build_summary(ids: number[]): SummaryResult {
  const unique = [...new Set(ids)];
  const map = load_node_map();
  const found = new Map(load_species(unique).map((item) => [item.id, item]));
  const items: SummaryItem[] = [];
  for (const id of unique) {
    const detail = found.get(id);
    const node = map.get(id);
    if (!detail || !node) continue;
    const path = path_steps(map, id);
    items.push({ ...detail, name: node.name, group: path[1]?.name ?? "", class_name: path[2]?.name ?? "", path });
  }
  const group_counts = new Map<string, number>();
  for (const item of items) group_counts.set(item.group, (group_counts.get(item.group) ?? 0) + 1);
  const groups = [...group_counts].map(([name, count]) => ({ name, count }));
  const classes = [...new Set(items.map((item) => item.class_name))];
  const totals = { count: items.length, group_count: groups.length, class_count: classes.length };
  const text = items.length
    ? `Your selection has ${plural(totals.count, "animal", "animals")} from ${plural(totals.group_count, "group", "groups")} (${groups.map((item) => item.name).join(", ")}) and ${plural(totals.class_count, "class", "classes")} (${classes.join(", ")}). ${items.map((item) => `${item.name} (${item.scientific_name}) is classified under ${item.class_name}.`).join(" ")}`
    : "No animals are selected yet.";
  return { items, totals, groups, text };
}
