import type { Room } from "@/types/api";

export interface RoomCounts { total: number; vacant: number; occupied: number; maintenance: number }

export function count_rooms(rooms: Room[]): RoomCounts {
  const by_status = (status: string) => rooms.filter((room) => room.status === status).length;
  return { total: rooms.length, vacant: by_status("vacant"), occupied: by_status("occupied"), maintenance: by_status("maintenance") };
}
