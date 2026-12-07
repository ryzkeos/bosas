import type { CSSProperties } from "react";
import { cx } from "@/shared/utils/cx";
import { format_text } from "@/shared/utils/format_text";
import styles from "./tree_preview.module.css";

const STEPS: { kind: string; name: string }[] = [
  { kind: "Kingdom", name: "Animals" },
  { kind: "Group", name: "Vertebrates" },
  { kind: "Class", name: "Mammals" },
  { kind: "Order", name: "Carnivora" },
  { kind: "Family", name: "Felidae" },
  { kind: "Genus", name: "Felis" },
  { kind: "Species", name: "Cat" },
];

export function TreePreview() {
  return (
    <ol className={cx("plain_list", styles.levels)} aria-label="Example Of The Seven Tree Levels">
      {STEPS.map((step, index) => (
        <li key={step.kind} className={cx(styles.level, index === STEPS.length - 1 && styles.last)} style={{ "--depth": index } as CSSProperties}>
          <span className={styles.dot} aria-hidden="true" />
          <span className={styles.text}>
            <span className={styles.name}>{step.name}</span>
            <span className={styles.kind}>{format_text(step.kind)}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
