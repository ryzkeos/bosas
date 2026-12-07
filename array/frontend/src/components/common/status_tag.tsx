import { format_text } from "@/shared/utils/format_text";
import { Icon } from "./icon";

const TONES: Record<string, { tone: string; icon: string }> = {
  vacant: { tone: "success", icon: "check" },
  occupied: { tone: "info", icon: "bed" },
  maintenance: { tone: "warning", icon: "alert" },
  booked: { tone: "info", icon: "clock" },
  checked_out: { tone: "success", icon: "check" },
  cancelled: { tone: "error", icon: "close" },
  active: { tone: "success", icon: "check" },
  inactive: { tone: "error", icon: "close" },
};

const LABELS: Record<string, string> = { checked_out: "Checked Out", vacant: "Available" };

export function StatusTag({ status }: { status: string }) {
  const meta = TONES[status] ?? { tone: "info", icon: "help" };
  return (
    <span className={`status_tag status_tag_${meta.tone}`}>
      <Icon name={meta.icon} size={14} />
      {LABELS[status] ?? format_text(status)}
    </span>
  );
}
