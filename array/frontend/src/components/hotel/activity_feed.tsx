import { SectionHead } from "@/components/common/section_head";

export function ActivityFeed({ entries }: { entries: string[] }) {
  return (
    <section className="card" aria-label="Recent Activity">
      <SectionHead title="Recent Activity" note="Newest first" />
      {entries.length === 0 ? (
        <p className="muted">No activity yet. Your actions will appear here.</p>
      ) : (
        <ul className="activity_feed">
          {entries.map((entry, position) => <li key={`${position}_${entry}`}><span className="activity_dot" aria-hidden="true" /><span>{entry}</span></li>)}
        </ul>
      )}
    </section>
  );
}
