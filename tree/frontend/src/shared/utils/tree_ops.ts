import type { TreeNode } from "@/types";
import { ancestors, type TreeIndex } from "./tree_index";

export function preorder(index: TreeIndex, start_id: number): TreeNode[] {
  const out: TreeNode[] = [];
  const walk = (node: TreeNode) => {
    out.push(node);
    for (const child of index.children.get(node.id) ?? []) walk(child);
  };
  const start = index.by_id.get(start_id);
  if (start) walk(start);
  return out;
}

export function level_order(index: TreeIndex, start_id: number): TreeNode[] {
  const start = index.by_id.get(start_id);
  const out: TreeNode[] = [];
  const queue: TreeNode[] = start ? [start] : [];
  while (queue.length > 0) {
    const node = queue.shift() as TreeNode;
    out.push(node);
    queue.push(...(index.children.get(node.id) ?? []));
  }
  return out;
}

export function subtree_stats(index: TreeIndex, start_id: number) {
  const start = index.by_id.get(start_id);
  const nodes = preorder(index, start_id);
  const leaves = nodes.filter((node) => !(index.children.get(node.id) ?? []).length).length;
  const height = start ? Math.max(...nodes.map((node) => node.level - start.level)) : 0;
  return { height, nodes: nodes.length, leaves };
}

export function search_nodes(index: TreeIndex, query: string): TreeNode[] {
  const text = query.trim().toLowerCase();
  if (!text || !index.root) return [];
  const exact = (node: TreeNode) => Number(node.name.toLowerCase() === text);
  return level_order(index, index.root.id).filter((node) => node.level > 1 && (node.name.toLowerCase().includes(text) || node.species?.scientific_name.toLowerCase().includes(text))).sort((a, b) => exact(b) - exact(a));
}

export function path_text(index: TreeIndex, id: number): string {
  return ancestors(index, id)
    .map((node) => node.name)
    .join(" → ");
}
