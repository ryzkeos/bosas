export function StatCard({ label, value, good }: { label: string; value: string; good?: boolean }) {
  return (
    <div className="stat_card">
      <span className="stat_label">{label}</span>
      <strong className={`stat_value${good === undefined ? '' : good ? ' stat_good' : ' stat_bad'}`} title={value}>
        {value}
      </strong>
    </div>
  );
}
