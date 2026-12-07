import type { PathStep } from "@/types";
import styles from "./path_list.module.css";

export function PathList({ label, steps }: { label: string; steps: PathStep[] }) {
  return (
    <div className={styles.path}>
      <span className={styles.label}>{`${label} (${steps.length} ${steps.length === 1 ? "Node" : "Nodes"})`}</span>
      <ol className={styles.nodes}>
        {steps.map((step) => (
          <li key={step.level} className={styles.step}>
            <span className={styles.rank}>{`${step.level}. ${step.rank}`}</span>
            <span className={styles.name}>{step.name}</span>
            <span className={styles.description}>{step.description || "No description yet."}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
