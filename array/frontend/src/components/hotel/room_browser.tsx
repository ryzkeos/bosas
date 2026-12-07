"use client";
import { useState } from "react";
import { TabButtons } from "@/components/common/tab_buttons";
import { RoomGrid } from "@/components/hotel/room_grid";
import { RoomInfo } from "@/components/hotel/room_info";
import { count_rooms } from "@/shared/utils/room_stats";
import type { Room } from "@/types/api";

interface RoomBrowserProps { rooms: Room[]; selected: number | null; found: number | null; admin: boolean; onPick: (room: Room) => void }

export function RoomBrowser({ rooms, selected, found, admin, onPick }: RoomBrowserProps) {
  const [filter, set_filter] = useState("all");
  const counts = count_rooms(rooms);
  const tabs = [
    { value: "all", label: `All (${counts.total})` },
    { value: "vacant", label: `Available (${counts.vacant})` },
    { value: "occupied", label: `Occupied (${counts.occupied})` },
    { value: "maintenance", label: `Maintenance (${counts.maintenance})` },
  ];
  const visible = filter === "all" ? rooms : rooms.filter((room) => room.status === filter);
  const room = rooms.find((item) => item.index === selected);
  return (
    <div className="room_browser">
      <TabButtons items={tabs} value={filter} onChange={set_filter} label="Filter Rooms" />
      <div className="split_grid">
        {visible.length > 0 ? <RoomGrid rooms={visible} selected={selected} found={found} admin={admin} onPick={onPick} /> : <p className="muted">No rooms match this filter.</p>}
        <RoomInfo room={room} admin={admin} />
      </div>
    </div>
  );
}
