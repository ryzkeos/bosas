import styles from "./path_list.module.css";

export function PathList({ label, nodes }: { label: string; nodes: string[] }) {
  return (
    <div className={styles.path}>
      <span className={styles.label}>{`${label} (${nodes.length} Nodes)`}</span>
      <ol className={styles.nodes}>
        {nodes.map((node, level) => (
          <li key={level}>{node}</li>
        ))}
      </ol>
    </div>
  );
}
