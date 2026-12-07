import { Icon } from "@/components/common/icon";
import { StatusTag } from "@/components/common/status_tag";
import { format_money } from "@/shared/utils/formatters";
import type { Room } from "@/types/api";

interface RoomGridProps { rooms: Room[]; selected: number | null; found: number | null; admin: boolean; onPick: (room: Room) => void }

const STATUS_TEXT: Record<string, string> = { vacant: "Available", occupied: "Occupied", maintenance: "Maintenance" };

export function RoomGrid({ rooms, selected, found, admin, onPick }: RoomGridProps) {
  return (
    <div className="room_grid" role="list" aria-label="Rooms">
      {rooms.map((room) => {
        const guest = admin && room.status === "occupied" ? room.guest_name : null;
        const label = guest ?? STATUS_TEXT[room.status];
        return (
          <button key={room.id} type="button" role="listitem" className={`room_card room_${room.status} ${selected === room.index ? "room_selected" : ""} ${found === room.index ? "room_found" : ""}`} aria-pressed={selected === room.index} aria-label={`Room ${room.room_no}, ${room.type_name}, ${label}`} onClick={() => onPick(room)}>
            <span className="room_card_top"><strong className="room_card_no">Room {room.room_no}</strong><StatusTag status={room.status} /></span>
            <span className="room_card_type" title={room.type_name}>{room.type_name}</span>
            {guest && <span className="room_card_guest" title={guest}>{guest}</span>}
            <span className="room_card_meta"><span><Icon name="users" size={14} />Sleeps {room.capacity}</span><span className="room_card_price">{format_money(room.price_cents)} / night</span></span>
          </button>
        );
      })}
    </div>
  );
}
