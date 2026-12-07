"use client";
import { useEffect, useRef, useState } from "react";
import { RoleGuard } from "@/components/auth/role_guard";
import { Button } from "@/components/common/button";
import { ConfirmDialog } from "@/components/common/confirm_dialog";
import { DataBoundary } from "@/components/common/data_boundary";
import { PageHead } from "@/components/common/page_head";
import { Row } from "@/components/common/row";
import { SectionHead } from "@/components/common/section_head";
import { StatCard } from "@/components/common/stat_card";
import { TableWrapper } from "@/components/common/table_wrapper";
import { TextField } from "@/components/common/text_field";
import { use_toast } from "@/components/common/toast";
import { BookingModal } from "@/components/hotel/booking_modal";
import { OperationLog } from "@/components/hotel/operation_log";
import { RoomGrid } from "@/components/hotel/room_grid";
import { RoomInfo } from "@/components/hotel/room_info";
import { api_data, api_log } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { use_operation_log } from "@/shared/hooks/use_operation_log";
import { display_date } from "@/shared/utils/calendar_utils";
import { apply_api_error } from "@/shared/utils/error_utils";
import { format_number } from "@/shared/utils/formatters";
import type { OperationEntry, Room, SearchResult, TraverseResult } from "@/types/api";

function FrontDesk() {
  const toast = use_toast();
  const log = use_operation_log();
  const rooms = use_async_data((signal) => api_data<Room[]>("/rooms", { signal }), []);
  const history = use_async_data((signal) => api_data<OperationEntry[]>("/operations", { signal }), []);
  const loaded = useRef(false);
  const [selected, set_selected] = useState<number | null>(null);
  const [found, set_found] = useState<number | null>(null);
  const [name, set_name] = useState("");
  const [room_no, set_room_no] = useState("");
  const [booking_open, set_booking_open] = useState(false);
  const [checkout, set_checkout] = useState(false);
  const [busy, set_busy] = useState(false);
  const list = rooms.data ?? [];
  const room = list.find((item) => item.index === selected);
  const count = (status: string) => list.filter((item) => item.status === status).length;

  useEffect(() => {
    if (history.data && !loaded.current) { loaded.current = true; log.set_entries(history.data.map((entry) => entry.message)); }
  }, [history.data, log]);

  const run = async (work: () => Promise<{ log: string | null }>, success: string) => {
    if (busy) return;
    set_busy(true);
    try {
      const result = await work();
      log.push(result.log);
      toast.show("success", success);
      rooms.reload();
    } catch (error) { apply_api_error(error, () => undefined, (message) => toast.show("error", message)); }
    finally { set_busy(false); }
  };

  const pick = (item: Room) => { set_selected(item.index); set_found(null); log.push(`ACCESS rooms[${item.index}] -> Room ${item.room_no} (${item.type_name}, ${item.status}).`); };
  const need_guest = () => { if (!room || room.status !== "occupied" || !room.reference) { toast.show("error", "Select an occupied room first"); return null; } return room.reference; };

  const edit_name = () => {
    const reference = need_guest();
    if (!reference) return;
    if (name.trim().length < 2) { toast.show("error", "Enter the new guest name"); return; }
    run(() => api_log(`/bookings/${reference}`, { method: "PATCH", body: { guest_name: name } }), "Guest Name Updated");
  };
  const transfer = () => {
    const reference = need_guest();
    if (!reference) return;
    if (!room_no.trim()) { toast.show("error", "Enter the room number to move to"); return; }
    run(() => api_log(`/bookings/${reference}/transfer`, { method: "POST", body: { room_no } }), "Guest Transferred").then(() => set_room_no(""));
  };
  const maintenance = () => {
    if (!room) { toast.show("error", "Select a room first"); return; }
    if (room.status === "occupied") { toast.show("error", "An occupied room cannot go to maintenance"); return; }
    run(() => api_log(`/rooms/${room.index}/maintenance`, { method: "POST", body: { on: room.status === "vacant", note: "" } }), room.status === "vacant" ? "Room Under Maintenance" : "Room Is Vacant Again");
  };
  const search = async () => {
    if (name.trim().length < 2) { toast.show("error", "Enter the guest name to search"); return; }
    set_busy(true);
    try {
      const { data, log: message } = await api_log<SearchResult>("/rooms/search?guest=" + encodeURIComponent(name.trim()));
      log.push(message);
      set_found(data.found ? data.index : null);
      if (data.found && data.index !== null) set_selected(data.index);
      toast.show(data.found ? "success" : "info", data.found ? `Found at index ${data.index} after ${data.checks} checks` : `Not found after ${data.checks} checks`);
    } catch (error) { apply_api_error(error, () => undefined, (message) => toast.show("error", message)); }
    finally { set_busy(false); }
  };
  const traverse = async () => {
    try {
      const { data, log: message } = await api_log<TraverseResult>("/rooms/traverse");
      log.push(message);
      toast.show("info", `${data.vacant} of ${data.visited} rooms are vacant`);
    } catch (error) { apply_api_error(error, () => undefined, (message) => toast.show("error", message)); }
  };
  const confirm_checkout = async () => {
    const reference = need_guest();
    if (!reference) { set_checkout(false); return; }
    await run(() => api_log(`/bookings/${reference}/check_out`, { method: "POST", body: {} }), "Guest Checked Out");
    set_checkout(false);
  };

  const guests = list.filter((item) => item.status === "occupied");

  return (
    <>
      <PageHead title="Array: Hotel Booking System (Admin)" subtitle="Front desk: access rooms by index, book, check out, search and transfer guests." />
      <Row justify="around" wrap fill className="stat_grid">
        <StatCard label="Total Rooms" value={format_number(list.length)} />
        <StatCard label="Occupied" value={format_number(count("occupied"))} tone="info" />
        <StatCard label="Vacant" value={format_number(count("vacant"))} tone="success" />
        <StatCard label="Maintenance" value={format_number(count("maintenance"))} tone="warning" />
      </Row>
      <section className="card" aria-label="Front Desk">
        <Row justify="between" fill wrap>
          <TextField compact label="Guest Name" value={name} onChange={set_name} autoComplete="off" maxLength={120} />
          <Button variant="primary" icon="bed" disabled={!room || room.status !== "vacant"} onClick={() => set_booking_open(true)}>Book Selected Room</Button>
          <Button onClick={edit_name} disabled={busy}>Edit Guest Name</Button>
          <Button onClick={() => (need_guest() ? set_checkout(true) : undefined)} disabled={busy}>Check Out</Button>
          <Button onClick={search} disabled={busy}>Search Guest</Button>
          <Button onClick={traverse}>Count Vacant</Button>
        </Row>
        <Row justify="between" fill wrap>
          <TextField compact label="Room No." value={room_no} onChange={set_room_no} autoComplete="off" maxLength={12} />
          <Button onClick={transfer} disabled={busy}>Transfer Guest</Button>
          <Button onClick={maintenance} disabled={busy}>{room?.status === "maintenance" ? "End Maintenance" : "Set Maintenance"}</Button>
        </Row>
        <p className="desk_info">Tap a room to access it by index. Selected: {room ? `rooms[${room.index}]` : "none"}</p>
        <DataBoundary status={rooms.status} error={rooms.error} onRetry={rooms.reload} is_empty={list.length === 0} empty_title="No Rooms Yet" empty_body="Add rooms from Manage Rooms.">
          <div className="split_grid">
            <RoomGrid rooms={list} selected={selected} found={found} admin onPick={pick} />
            <RoomInfo room={room} admin />
          </div>
        </DataBoundary>
      </section>
      <section className="card" aria-label="Current Guests">
        <SectionHead title="Current Guests" />
        <TableWrapper label="Current Guests">
          <table className="data_table" style={{ minWidth: "44rem" }}>
            <thead><tr><th>Index</th><th>Room</th><th>Type</th><th data-align="left">Guest</th><th>Check-In</th><th>Until</th><th>Reference</th></tr></thead>
            <tbody>
              {guests.map((item) => (
                <tr key={item.id}><td>[{item.index}]</td><td>{item.room_no}</td><td>{item.type_name}</td><td data-align="left" title={item.guest_name ?? undefined}>{item.guest_name}</td><td>{item.check_in ? display_date(item.check_in) : "-"}</td><td>{item.check_out ? display_date(item.check_out) : "-"}</td><td>{item.reference}</td></tr>
              ))}
            </tbody>
          </table>
        </TableWrapper>
      </section>
      <OperationLog entries={log.entries} />
      {booking_open && room && <BookingModal room={room} guest_name={name} onClose={() => set_booking_open(false)} onBooked={(_booking, message) => { log.push(message); rooms.reload(); }} />}
      <ConfirmDialog open={checkout} title="Check Out Guest" message={room?.guest_name ? `Check out ${room.guest_name} from Room ${room.room_no}? The room becomes vacant.` : ""} confirm_label="Check Out" danger loading={busy} onConfirm={confirm_checkout} onClose={() => set_checkout(false)} />
    </>
  );
}

export default function FrontDeskPage() {
  return <RoleGuard roles={["admin"]}><FrontDesk /></RoleGuard>;
}
