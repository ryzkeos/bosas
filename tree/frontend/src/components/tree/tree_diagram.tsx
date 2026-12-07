"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/common/icon";
import { IconButton } from "@/components/common/icon_button";
import { LEVEL_LABELS } from "@/config/constants";
import { cx } from "@/shared/utils/cx";
import { format_text } from "@/shared/utils/format_text";
import { ancestors, type TreeIndex } from "@/shared/utils/tree_index";
import type { TreeNode } from "@/types";
import styles from "./tree_diagram.module.css";

const W = 148;
const H = 32;
const GX = 44;
const GY = 6;
const PAD = 12;
const HEAD = 28;
const ZOOM_STEPS = [0.5, 0.65, 0.8, 1, 1.25];
const DEFAULT_ZOOM = ZOOM_STEPS.indexOf(0.8);

interface TreeDiagramProps {
  index: TreeIndex;
  selected_id: number;
  chosen: number[];
  on_select: (id: number) => void;
}

export function TreeDiagram({ index, selected_id, chosen, on_select }: TreeDiagramProps) {
  const scroll = useRef<HTMLDivElement>(null);
  const keyboard = useRef(false);
  const [step, set_step] = useState(DEFAULT_ZOOM);
  const zoom = ZOOM_STEPS[step] as number;

  const layout = useMemo(() => {
    const pos = new Map<number, { col: number; y: number }>();
    let row = 0;
    const place = (node: TreeNode): number => {
      const kids = index.children.get(node.id) ?? [];
      let y: number;
      if (kids.length === 0) {
        y = row * (H + GY);
        row += 1;
      } else {
        const ys = kids.map(place);
        y = ((ys[0] as number) + (ys[ys.length - 1] as number)) / 2;
      }
      pos.set(node.id, { col: node.level - 1, y });
      return y;
    };
    if (index.root) place(index.root);
    const nodes = [...index.by_id.values()].filter((node) => pos.has(node.id));
    const cols = Math.max(1, ...nodes.map((node) => node.level));
    return { pos, nodes, cols, height: Math.max(H, row * (H + GY) - GY) };
  }, [index]);

  const path_ids = useMemo(() => new Set(ancestors(index, selected_id).map((node) => node.id)), [index, selected_id]);
  const width = layout.cols * W + (layout.cols - 1) * GX;

  useEffect(() => {
    const box = scroll.current;
    const at = layout.pos.get(selected_id);
    if (!box || !at) return;
    box.scrollTo({ left: Math.max(0, at.col * (W + GX) * zoom - (box.clientWidth - W * zoom) / 2), top: Math.max(0, (HEAD + at.y) * zoom - (box.clientHeight - H * zoom) / 2), behavior: "smooth" });
    if (keyboard.current) {
      keyboard.current = false;
      box.querySelector<HTMLElement>(`[data-node="${selected_id}"]`)?.focus({ preventScroll: true });
    }
  }, [selected_id, layout, zoom]);

  function on_key(event: React.KeyboardEvent) {
    const id = Number((event.target as HTMLElement).dataset.node);
    const node = index.by_id.get(id);
    if (!node) return;
    const siblings = node.parent_id === null ? [] : (index.children.get(node.parent_id) ?? []);
    const position = siblings.findIndex((item) => item.id === id);
    let next: number | undefined;
    if (event.key === "ArrowRight") next = (index.children.get(id) ?? [])[0]?.id;
    else if (event.key === "ArrowLeft") next = node.parent_id ?? undefined;
    else if (event.key === "ArrowDown") next = siblings[position + 1]?.id;
    else if (event.key === "ArrowUp") next = siblings[position - 1]?.id;
    else return;
    event.preventDefault();
    if (next !== undefined) {
      keyboard.current = true;
      on_select(next);
    }
  }

  return (
    <div className={styles.frame}>
      <div className={styles.bar}>
        <ul className={styles.legend}>
          <li>
            <span className={cx(styles.swatch, styles.swatch_path)} />
            On Path
          </li>
          <li>
            <span className={cx(styles.swatch, styles.swatch_selected)} />
            Selected
          </li>
          <li>
            <Icon name="check" size={14} />
            In Summary
          </li>
        </ul>
        <div className={styles.zoom}>
          <IconButton compact icon="minus" label="Zoom Out" disabled={step === 0} onClick={() => set_step(step - 1)} />
          <button type="button" className={styles.zoom_value} aria-label={`Zoom ${Math.round(zoom * 100)} percent, reset zoom`} onClick={() => set_step(DEFAULT_ZOOM)}>
            {`${Math.round(zoom * 100)}%`}
          </button>
          <IconButton compact icon="plus" label="Zoom In" disabled={step === ZOOM_STEPS.length - 1} onClick={() => set_step(step + 1)} />
        </div>
      </div>
      <div className={styles.scroll} ref={scroll}>
        <div className={styles.sizer} style={{ width: width * zoom, height: (HEAD + layout.height + PAD) * zoom }}>
          <div className={styles.canvas} style={{ width, height: HEAD + layout.height + PAD, transform: `scale(${zoom})` }} role="group" aria-label="Animal Classification Tree Diagram" onKeyDown={on_key}>
            <svg className={styles.edges} width={width} height={HEAD + layout.height + PAD} aria-hidden="true">
              {layout.nodes
                .filter((node) => node.parent_id !== null)
                .sort((a, b) => Number(path_ids.has(a.id)) - Number(path_ids.has(b.id)))
                .map((node) => {
                  const from = layout.pos.get(node.parent_id as number);
                  const to = layout.pos.get(node.id);
                  if (!from || !to) return null;
                  const x1 = from.col * (W + GX) + W;
                  const y1 = HEAD + from.y + H / 2;
                  const x2 = to.col * (W + GX);
                  const y2 = HEAD + to.y + H / 2;
                  const mid = (x1 + x2) / 2;
                  const active = path_ids.has(node.id) && path_ids.has(node.parent_id as number);
                  return <path key={node.id} className={cx(styles.edge, active && styles.edge_active)} d={`M${x1} ${y1} C${mid} ${y1} ${mid} ${y2} ${x2} ${y2}`} />;
                })}
            </svg>
            {Array.from({ length: layout.cols }, (_, column) => (
              <span key={column} className={styles.head} style={{ left: column * (W + GX), width: W }}>
                {LEVEL_LABELS[column + 1]}
              </span>
            ))}
            {layout.nodes.map((node) => {
              const at = layout.pos.get(node.id) as { col: number; y: number };
              const is_selected = node.id === selected_id;
              const label = LEVEL_LABELS[node.level] ?? "";
              return (
                <button
                  key={node.id}
                  type="button"
                  data-node={node.id}
                  className={cx(styles.node, path_ids.has(node.id) && styles.on_path, is_selected && styles.selected)}
                  style={{ left: at.col * (W + GX), top: HEAD + at.y, width: W, height: H }}
                  aria-current={is_selected ? "true" : undefined}
                  aria-label={format_text(`${label}: ${node.name}${node.species ? `, ${node.species.scientific_name}` : `, ${node.species_count} species`}${chosen.includes(node.id) ? ", in summary" : ""}`)}
                  onClick={() => on_select(node.id)}
                >
                  <span className={styles.name} title={node.description ? `${node.name}: ${node.description}` : node.name}>
                    {node.name}
                  </span>
                  {chosen.includes(node.id) ? (
                    <span className={styles.check}>
                      <Icon name="check" size={14} />
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
