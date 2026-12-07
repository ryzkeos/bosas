import { format_money } from "@/shared/utils/formatters";
import type { SummaryResult } from "@/types";

type Item = SummaryResult["items"][number];

export const path_nodes = (root: string | undefined, item: Item) => [...(root ? [root] : []), ...item.path, item.pack];

export function summary_copy_text(title: string, result: SummaryResult, root: string | undefined): string {
  const paths = result.items.flatMap((item, position) => [
    "",
    `Path ${position + 1}: ${item.name} (${format_money(item.price)})`,
    ...path_nodes(root, item).map((node, level) => `${level + 1}. ${node}`),
  ]);
  return [title, "", result.text, ...paths].join("\n");
}
