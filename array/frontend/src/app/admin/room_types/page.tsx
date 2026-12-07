"use client";
import { useState } from "react";
import { RoleGuard } from "@/components/auth/role_guard";
import { Button } from "@/components/common/button";
import { ConfirmDialog } from "@/components/common/confirm_dialog";
import { DataBoundary } from "@/components/common/data_boundary";
import { IconButton } from "@/components/common/icon_button";
import { Modal } from "@/components/common/modal";
import { PageHead } from "@/components/common/page_head";
import { Row } from "@/components/common/row";
import { TableWrapper } from "@/components/common/table_wrapper";
import { TextField } from "@/components/common/text_field";
import { use_toast } from "@/components/common/toast";
import { api_data } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { apply_api_error } from "@/shared/utils/error_utils";
import { cents_to_input, format_money, money_to_cents } from "@/shared/utils/formatters";
import type { HotelInfo, RoomType } from "@/types/api";

function TypeForm({ type, onClose, onSaved }: { type: RoomType | null; onClose: () => void; onSaved: () => void }) {
  const toast = use_toast();
  const [name, set_name] = useState(type?.name ?? "");
  const [description, set_description] = useState(type?.description ?? "");
  const [price, set_price] = useState(type ? cents_to_input(type.price_cents) : "");
  const [capacity, set_capacity] = useState(String(type?.capacity ?? 2));
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [busy, set_busy] = useState(false);
  const save = async () => {
    if (busy) return;
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = "Enter The Type Name";
    if (price === "" || !Number.isFinite(money_to_cents(price)) || money_to_cents(price) < 0) next.price_cents = "Enter The Price";
    if (!Number.isInteger(Number(capacity)) || Number(capacity) < 1) next.capacity = "Use 1 To 20";
    set_errors(next);
    if (Object.keys(next).length) return;
    set_busy(true);
    try {
      await api_data(type ? `/room_types/${type.id}` : "/room_types", { method: type ? "PATCH" : "POST", body: { name, description, price_cents: money_to_cents(price), capacity: Number(capacity) } });
      toast.show("success", type ? "Room Type Saved" : "Room Type Added");
      onSaved();
      onClose();
    } catch (error) { apply_api_error(error, set_errors, (message) => toast.show("error", message)); }
    finally { set_busy(false); }
  };
  return (
    <Modal open title={type ? `Edit ${type.name}` : "Add Room Type"} onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon="check" loading={busy} onClick={save}>Save Type</Button></>}>
      <TextField label="Type Name" value={name} onChange={set_name} error={errors.name} maxLength={40} />
      <TextField label="Description" value={description} onChange={set_description} error={errors.description} maxLength={200} />
      <div className="form_row">
        <TextField label="Price Per Night (PHP)" type="number" step="0.01" min={0} value={price} onChange={set_price} error={errors.price_cents} />
        <TextField label="Guests It Sleeps" type="number" min={1} max={20} value={capacity} onChange={set_capacity} error={errors.capacity} />
      </div>
    </Modal>
  );
}

function RoomTypes() {
  const toast = use_toast();
  const hotel = use_async_data((signal) => api_data<HotelInfo>("/hotel", { signal }), []);
  const [form, set_form] = useState<RoomType | "new" | null>(null);
  const [remove, set_remove] = useState<RoomType | null>(null);
  const [busy, set_busy] = useState(false);
  const rows = hotel.data?.room_types ?? [];
  const confirm = async () => {
    if (!remove) return;
    set_busy(true);
    try {
      await api_data(`/room_types/${remove.id}`, { method: "DELETE" });
      toast.show("success", "Room Type Deleted");
      set_remove(null);
      hotel.reload();
    } catch (error) { apply_api_error(error, () => undefined, (message) => toast.show("error", message)); }
    finally { set_busy(false); }
  };
  return (
    <>
      <PageHead title="Room Types" subtitle="Categories and the price per night of each one." actions={<Button variant="primary" icon="plus" onClick={() => set_form("new")}>Add Type</Button>} />
      <DataBoundary status={hotel.status} error={hotel.error} onRetry={hotel.reload} is_empty={rows.length === 0} empty_title="No Room Types Yet" empty_body="Add types like Standard, Deluxe and Suite." empty_action={<Button variant="primary" icon="plus" onClick={() => set_form("new")}>Add Type</Button>}>
        <TableWrapper label="Room Types">
          <table className="data_table">
            <thead><tr><th data-align="left">Type</th><th data-align="left">Description</th><th>Price Per Night</th><th>Sleeps</th><th>Rooms</th><th>Actions</th></tr></thead>
            <tbody>
              {rows.map((t) => (
                <tr key={t.id}>
                  <td data-align="left">{t.name}</td><td data-align="left" title={t.description ?? undefined}>{t.description ?? "-"}</td><td>{format_money(t.price_cents)}</td><td>{t.capacity}</td><td>{t.room_count}</td>
                  <td><Row justify="center"><IconButton icon="edit" label={`Edit ${t.name}`} onClick={() => set_form(t)} /><IconButton icon="trash" danger label={`Delete ${t.name}`} onClick={() => set_remove(t)} /></Row></td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrapper>
      </DataBoundary>
      {form && <TypeForm type={form === "new" ? null : form} onClose={() => set_form(null)} onSaved={hotel.reload} />}
      <ConfirmDialog open={remove !== null} title="Delete Room Type" message={remove ? `Delete ${remove.name}? It only works when no room uses it.` : ""} confirm_label="Delete" danger loading={busy} onConfirm={confirm} onClose={() => set_remove(null)} />
    </>
  );
}

export default function RoomTypesPage() {
  return <RoleGuard roles={["admin"]}><RoomTypes /></RoleGuard>;
}
