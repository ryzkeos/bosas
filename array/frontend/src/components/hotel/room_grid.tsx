import type { Room } from "@/types/api";

interface RoomGridProps { rooms: Room[]; selected: number | null; found: number | null; admin: boolean; onPick: (room: Room) => void }

const STATUS_TEXT: Record<string, string> = { vacant: "Vacant", occupied: "Occupied", maintenance: "Maintenance" };

export function RoomGrid({ rooms, selected, found, admin, onPick }: RoomGridProps) {
  return (
    <div className="room_grid" role="list" aria-label="Rooms">
      {rooms.map((room) => {
        const label = admin && room.status === "occupied" && room.guest_name ? room.guest_name : STATUS_TEXT[room.status];
        return (
          <button key={room.id} type="button" role="listitem" className={`room_cell room_${room.status} ${selected === room.index ? "room_selected" : ""} ${found === room.index ? "room_found" : ""}`} aria-pressed={selected === room.index} aria-label={`Index ${room.index}, ${room.type_name}, Room ${room.room_no}, ${label}`} onClick={() => onPick(room)}>
            <span className="room_cell_top">index [{room.index}] · {room.type_name}</span>
            <strong>Room {room.room_no}</strong>
            <span title={label}>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
