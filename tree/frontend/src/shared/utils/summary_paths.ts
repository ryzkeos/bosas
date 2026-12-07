import { LEVEL_LABELS } from "@/config/constants";
import type { PathStep, SummaryResult } from "@/types";
import { ancestors, type TreeIndex } from "./tree_index";

export const path_steps = (index: TreeIndex, id: number): PathStep[] =>
  ancestors(index, id).map((node) => ({ level: node.level, rank: LEVEL_LABELS[node.level] ?? "", name: node.name, description: node.description ?? "" }));

export function summary_copy_text(title: string, result: SummaryResult): string {
  const paths = result.items.flatMap((item, position) => [
    "",
    `Path ${position + 1}: ${item.name} (${item.scientific_name})`,
    ...item.path.map((step) => `${step.level}. ${step.rank}: ${step.name}. ${step.description}`),
  ]);
  return [title, "", result.text, ...paths].join("\n");
}
