import type { Species } from "@/types";
import styles from "./species_facts.module.css";

const FIELDS: [keyof Omit<Species, "id">, string][] = [
  ["scientific_name", "Scientific Name"],
  ["habitat", "Habitat"],
  ["diet", "Diet"],
  ["lifespan", "Lifespan"],
  ["size", "Size"],
  ["conservation_status", "Conservation Status"],
  ["fun_fact", "Fun Fact"],
];

export function SpeciesFacts({ species }: { species: Species }) {
  return (
    <dl className={styles.facts}>
      {FIELDS.map(([key, label]) => (
        <div key={key} className={styles.fact}>
          <dt>{label}</dt>
          <dd>{species[key] || "Not recorded"}</dd>
        </div>
      ))}
    </dl>
  );
}
