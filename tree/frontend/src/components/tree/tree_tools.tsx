"use client";

import { useRef, useState } from "react";
import { NodeFormModal } from "@/components/admin/node_form_modal";
import { Button } from "@/components/common/button";
import { ConfirmDialog } from "@/components/common/confirm_dialog";
import { TextField } from "@/components/common/text_field";
import { use_toast } from "@/components/common/toast";
import { MAX_LEVEL } from "@/config/constants";
import { to_api_error } from "@/services/api_client";
import { tree_service } from "@/services/tree_service";
import { level_order, path_text, preorder, search_nodes, subtree_stats } from "@/shared/utils/tree_ops";
import type { TreeIndex } from "@/shared/utils/tree_index";
import { use_auth } from "@/state/auth_context";
import type { TreeNode } from "@/types";
import styles from "./tree_tools.module.css";

interface TreeToolsProps {
  index: TreeIndex;
  selected: TreeNode;
  on_select: (id: number) => void;
  push: (text: string) => void;
  reload: () => void;
}

const list_text = (nodes: TreeNode[]) => `${nodes.slice(0, 14).map((node) => node.name).join(", ")}${nodes.length > 14 ? `, ... (${nodes.length} nodes)` : ""}`;

export function TreeTools({ index, selected, on_select, push, reload }: TreeToolsProps) {
  const { user } = use_auth();
  const { notify } = use_toast();
  const admin = user?.role === "admin";
  const [query, set_query] = useState("");
  const [form_open, set_form_open] = useState(false);
  const [confirming, set_confirming] = useState(false);
  const [busy, set_busy] = useState(false);
  const cycle = useRef({ query: "", at: -1 });

  function search() {
    const text = query.trim();
    if (!text) {
      notify("Type a name to search.", "error");
      return;
    }
    const found = search_nodes(index, text);
    if (found.length === 0) {
      push(`SEARCH "${text}" found nothing`);
      return;
    }
    const at = cycle.current.query === text ? (cycle.current.at + 1) % found.length : 0;
    cycle.current = { query: text, at };
    const node = found[at] as TreeNode;
    on_select(node.id);
    push(`SEARCH path: ${path_text(index, node.id)}${found.length > 1 ? ` (match ${at + 1} of ${found.length})` : ""}`);
  }

  async function add() {
    const name = query.trim();
    if (!name) return notify("Type a name first.", "error");
    if (selected.level >= MAX_LEVEL) return notify("Pack sizes are the last level.", "error");
    if (selected.level + 1 === MAX_LEVEL) return set_form_open(true);
    set_busy(true);
    try {
      const result = await tree_service.create(selected.id, { name, description: "" });
      push(`INSERT "${name}" as a child of "${selected.name}"`);
      set_query("");
      reload();
      on_select(result.node.id);
    } catch (caught) {
      notify(to_api_error(caught).message, "error");
    } finally {
      set_busy(false);
    }
  }

  async function remove() {
    set_busy(true);
    try {
      const result = await tree_service.remove(selected.id);
      push(`DELETE "${selected.name}" with ${result.removed - 1} items below it`);
      set_confirming(false);
      reload();
      if (selected.parent_id !== null) on_select(selected.parent_id);
    } catch (caught) {
      notify(to_api_error(caught).message, "error");
    } finally {
      set_busy(false);
    }
  }

  return (
    <div className={styles.tools}>
      <div className={styles.line}>
        <div className={styles.field}>
          <TextField
            label="Name"
            name="name"
            autoComplete="off"
            value={query}
            onChange={(event) => set_query(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                search();
              }
            }}
          />
        </div>
        {admin ? (
          <Button variant="primary" loading={busy} onClick={add}>
            Add Under Selected
          </Button>
        ) : null}
        <Button onClick={search}>Search</Button>
        {admin ? (
          <Button variant="danger" disabled={selected.level === 1} title={selected.level === 1 ? "The root cannot be deleted" : undefined} onClick={() => set_confirming(true)}>
            Delete Selected
          </Button>
        ) : null}
      </div>
      <div className={styles.line}>
        <Button onClick={() => push(`PREORDER (DFS) from "${selected.name}": ${list_text(preorder(index, selected.id))}`)}>Preorder (DFS)</Button>
        <Button onClick={() => push(`LEVEL ORDER (BFS) from "${selected.name}": ${list_text(level_order(index, selected.id))}`)}>Level Order (BFS)</Button>
        <Button
          onClick={() => {
            const stats = subtree_stats(index, selected.id);
            push(`HEIGHT of "${selected.name}" = ${stats.height} edges, nodes = ${stats.nodes}, leaves = ${stats.leaves}`);
          }}
        >
          Height And Leaves
        </Button>
      </div>
      <p className={styles.helper}>
        Tap a node to select it. Selected: <strong>{selected.name}</strong>
      </p>
      {admin ? (
        <>
          <NodeFormModal
            open={form_open}
            mode="create"
            parent={selected}
            node={null}
            index={index}
            initial_name={query.trim()}
            on_close={() => set_form_open(false)}
            on_saved={(id) => {
              push(`INSERT "${query.trim()}" as a child of "${selected.name}"`);
              set_form_open(false);
              set_query("");
              reload();
              on_select(id);
            }}
          />
          <ConfirmDialog
            open={confirming}
            title="Delete Selected"
            message={`This deletes ${selected.name} and everything below it. Saved summaries are not changed. This action cannot be undone.`}
            confirm_label="Delete"
            danger
            loading={busy}
            on_confirm={remove}
            on_cancel={() => set_confirming(false)}
          />
        </>
      ) : null}
    </div>
  );
}
