import { DetailList } from "@/components/common/detail_list";
import { SectionHead } from "@/components/common/section_head";
import { StatusTag } from "@/components/common/status_tag";
import { display_date } from "@/shared/utils/calendar_utils";
import { format_money } from "@/shared/utils/formatters";
import type { Room } from "@/types/api";

export function RoomInfo({ room, admin }: { room: Room | undefined; admin: boolean }) {
  if (!room) return <aside className="selection_panel"><SectionHead title="Room Details" /><p className="muted">Select a room to see its details.</p></aside>;
  const guest = admin && room.status === "occupied";
  return (
    <aside className="selection_panel" aria-label="Room Details">
      <SectionHead title={`Room ${room.room_no}`} note={<StatusTag status={room.status} />} />
      <DetailList items={[["Type", room.type_name], ["Price Per Night", format_money(room.price_cents)], ["Sleeps", `${room.capacity} guests`], ["Note", room.status === "maintenance" ? room.note : null], ...(guest ? [["Guest", room.guest_name], ["Reference", room.reference], ["Check-In", room.check_in ? display_date(room.check_in) : null], ["Until", room.check_out ? display_date(room.check_out) : null]] as [string, string | null][] : [])]} />
    </aside>
  );
}
