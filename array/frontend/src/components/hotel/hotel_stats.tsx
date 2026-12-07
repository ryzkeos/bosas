import { Row } from "@/components/common/row";
import { StatCard } from "@/components/common/stat_card";
import { format_number } from "@/shared/utils/formatters";
import { count_rooms } from "@/shared/utils/room_stats";
import type { Room } from "@/types/api";

export function HotelStats({ rooms }: { rooms: Room[] }) {
  const counts = count_rooms(rooms);
  return (
    <Row justify="around" wrap fill className="stat_grid">
      <StatCard label="Total Rooms" value={format_number(counts.total)} />
      <StatCard label="Available" value={format_number(counts.vacant)} tone="success" />
      <StatCard label="Occupied" value={format_number(counts.occupied)} tone="info" />
      <StatCard label="Maintenance" value={format_number(counts.maintenance)} tone="warning" />
    </Row>
  );
}
