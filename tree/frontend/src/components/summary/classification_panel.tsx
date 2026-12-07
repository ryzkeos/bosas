"use client";

import { Badge } from "@/components/common/badge";
import { Button } from "@/components/common/button";
import { EmptyState } from "@/components/common/empty_state";
import { Row } from "@/components/common/row";
import { SectionHead } from "@/components/common/section_head";
import { use_toast } from "@/components/common/toast";
import { Trail } from "@/components/tree/trail";
import { LEVEL_LABELS, SELECTION_LIMIT } from "@/config/constants";
import { path_steps } from "@/shared/utils/summary_paths";
import { ancestors, species_under, type TreeIndex } from "@/shared/utils/tree_index";
import { use_selection } from "@/state/selection_context";
import type { TreeNode } from "@/types";
import styles from "./classification_panel.module.css";
import { PathList } from "./path_list";
import { SpeciesFacts } from "./species_facts";

interface ClassificationPanelProps {
  index: TreeIndex;
  node: TreeNode;
  on_select: (id: number) => void;
}

export function ClassificationPanel({ index, node, on_select }: ClassificationPanelProps) {
  const selection = use_selection();
  const { notify } = use_toast();
  const species = node.species;
  const kids = index.children.get(node.id) ?? [];
  const ends = species ? [] : species_under(index, node.id);
  const next_label = LEVEL_LABELS[node.level + 1];
  const chosen = selection.has(node.id);

  function on_toggle() {
    if (!selection.toggle(node.id)) notify(`You can add up to ${SELECTION_LIMIT} animals.`, "error");
  }

  return (
    <div className={styles.panel}>
      <SectionHead title="Classification" note={LEVEL_LABELS[node.level] ?? ""} />
      <Trail items={ancestors(index, node.id)} on_select={on_select} />
      <PathList label="Path From The Root" steps={path_steps(index, node.id)} />
      {species ? (
        <>
          {chosen ? (
            <div>
              <Badge tone="success" icon="check">In Summary</Badge>
            </div>
          ) : null}
          <SpeciesFacts species={species} />
          <Row>
            <Button variant={chosen ? "secondary" : "primary"} icon={chosen ? "minus" : "plus"} onClick={on_toggle}>
              {chosen ? "Remove From Summary" : "Add To Summary"}
            </Button>
          </Row>
        </>
      ) : kids.length > 0 ? (
        <>
          <div className={styles.block}>
            <span className={styles.label}>{`Next Level: ${next_label ?? "Item"}`}</span>
            {kids.map((kid) => (
              <button key={kid.id} type="button" className={styles.choice} onClick={() => on_select(kid.id)}>
                <strong>{kid.name}</strong>
                <span>{kid.description}</span>
              </button>
            ))}
          </div>
          {ends.length > 0 ? (
            <div className={styles.block}>
              <span className={styles.label}>{`Species At The End Of This Branch (${ends.length})`}</span>
              <Row wrap basis="8rem">
                {ends.map((end) => (
                  <Button key={end.id} onClick={() => on_select(end.id)}>
                    {end.name}
                  </Button>
                ))}
              </Row>
            </div>
          ) : null}
        </>
      ) : (
        <EmptyState icon="tree" title="Nothing Below This Yet" body="An admin can add items to this branch." />
      )}
    </div>
  );
}
