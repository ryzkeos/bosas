"use client";
import { useState } from "react";
import { RoleGuard } from "@/components/auth/role_guard";
import { Button } from "@/components/common/button";
import { ConfirmDialog } from "@/components/common/confirm_dialog";
import { DataBoundary } from "@/components/common/data_boundary";
import { IconButton } from "@/components/common/icon_button";
import { Modal } from "@/components/common/modal";
import { PageHead } from "@/components/common/page_head";
import { SelectField } from "@/components/common/select_field";
import { StatusTag } from "@/components/common/status_tag";
import { TableWrapper } from "@/components/common/table_wrapper";
import { TextField } from "@/components/common/text_field";
import { use_toast } from "@/components/common/toast";
import { api_data } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { apply_api_error } from "@/shared/utils/error_utils";
import { format_money } from "@/shared/utils/formatters";
import type { HotelInfo, Room, RoomType } from "@/types/api";

function RoomModal({ room, types, onClose, onSaved }: { room: Room | "add"; types: RoomType[]; onClose: () => void; onSaved: () => void }) {
  const toast = use_toast();
  const adding = room === "add";
  const [room_no, set_room_no] = useState(adding ? "" : room.room_no);
  const [type_id, set_type_id] = useState(adding ? "" : String(room.type_id));
  const [count, set_count] = useState("1");
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [busy, set_busy] = useState(false);
  const save = async () => {
    if (busy) return;
    const next: Record<string, string> = {};
    if (!type_id) next.type_id = "Choose A Type";
    if (adding && (!Number.isInteger(Number(count)) || Number(count) < 1)) next.count = "Add At Least 1";
    if (!adding && !room_no.trim()) next.room_no = "Enter The Room Number";
    set_errors(next);
    if (Object.keys(next).length) return;
    set_busy(true);
    try {
      if (adding) await api_data("/rooms", { method: "POST", body: { count: Number(count), type_id: Number(type_id) } });
      else await api_data(`/rooms/${room.index}`, { method: "PATCH", body: { room_no, type_id: Number(type_id) } });
      toast.show("success", adding ? "Rooms Added" : "Room Saved");
      onSaved();
      onClose();
    } catch (error) { apply_api_error(error, set_errors, (message) => toast.show("error", message)); }
    finally { set_busy(false); }
  };
  return (
    <Modal open title={adding ? "Add Rooms" : `Edit rooms[${room.index}]`} onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon="check" loading={busy} onClick={save}>Save</Button></>}>
      {adding ? <TextField label="How Many Rooms" type="number" min={1} max={50} value={count} onChange={set_count} error={errors.count} /> : <TextField label="Room Number" value={room_no} onChange={set_room_no} error={errors.room_no} maxLength={12} />}
      <SelectField label="Room Type" value={type_id} onChange={set_type_id} options={types.map((t) => ({ value: String(t.id), label: `${t.name} · ${format_money(t.price_cents)}` }))} error={errors.type_id} />
      {adding && <p className="muted">New rooms are added at the end, with the next room numbers.</p>}
    </Modal>
  );
}

function ManageRooms() {
  const toast = use_toast();
  const rooms = use_async_data((signal) => api_data<Room[]>("/rooms?x=1", { signal }), []);
  const hotel = use_async_data((signal) => api_data<HotelInfo>("/hotel", { signal }), []);
  const [form, set_form] = useState<Room | "add" | null>(null);
  const [remove, set_remove] = useState(false);
  const [busy, set_busy] = useState(false);
  const list = rooms.data ?? [];
  const reload = () => { rooms.reload(); hotel.reload(); };
  const confirm = async () => {
    set_busy(true);
    try {
      await api_data("/rooms/last", { method: "DELETE" });
      toast.show("success", "Last Room Removed");
      set_remove(false);
      reload();
    } catch (error) { apply_api_error(error, () => undefined, (message) => toast.show("error", message)); set_remove(false); }
    finally { set_busy(false); }
  };
  const last = list[list.length - 1];
  return (
    <>
      <PageHead title="Manage Rooms" subtitle={`${list.length} rooms in the hotel. Adjust the number of rooms and connect each room to a type.`} actions={<><Button variant="primary" icon="plus" onClick={() => set_form("add")} disabled={(hotel.data?.room_types.length ?? 0) === 0}>Add Rooms</Button><Button variant="danger" icon="trash" onClick={() => set_remove(true)} disabled={list.length === 0}>Remove Last</Button></>} />
      <DataBoundary status={rooms.status} error={rooms.error} onRetry={rooms.reload} is_empty={list.length === 0} empty_title="No Rooms Yet" empty_body="Add a room type first, then add rooms.">
        <TableWrapper label="Rooms">
          <table className="data_table">
            <thead><tr><th>Index</th><th>Room</th><th>Type</th><th>Price Per Night</th><th>Sleeps</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {list.map((r) => (
                <tr key={r.id}><td>[{r.index}]</td><td>{r.room_no}</td><td>{r.type_name}</td><td>{format_money(r.price_cents)}</td><td>{r.capacity}</td><td><StatusTag status={r.status} /></td><td><IconButton icon="edit" label={`Edit Room ${r.room_no}`} onClick={() => set_form(r)} /></td></tr>
              ))}
            </tbody>
          </table>
        </TableWrapper>
      </DataBoundary>
      {form && <RoomModal room={form} types={hotel.data?.room_types ?? []} onClose={() => set_form(null)} onSaved={reload} />}
      <ConfirmDialog open={remove} title="Remove Last Room" message={last ? `Remove Room ${last.room_no} at index ${last.index}? It must be vacant.` : ""} confirm_label="Remove" danger loading={busy} onConfirm={confirm} onClose={() => set_remove(false)} />
    </>
  );
}

export default function ManageRoomsPage() {
  return <RoleGuard roles={["admin"]}><ManageRooms /></RoleGuard>;
}
