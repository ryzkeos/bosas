import { SectionHead } from "@/components/common/section_head";

export function OperationLog({ entries }: { entries: string[] }) {
  return (
    <section className="card" aria-label="Operation Log">
      <SectionHead title="Operation Log" note="Newest first" />
      <ol className="op_log">
        {entries.length === 0 ? <li>1. No actions yet.</li> : entries.map((entry, index) => <li key={`${index}_${entry}`}>{index + 1}. {entry}</li>)}
      </ol>
    </section>
  );
}
