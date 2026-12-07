"use client";
import { useState } from "react";
import { Button } from "@/components/common/button";
import { DateField } from "@/components/common/date_field";
import { Modal } from "@/components/common/modal";
import { Row } from "@/components/common/row";
import { TextAreaField } from "@/components/common/text_area_field";
import { TextField } from "@/components/common/text_field";
import { use_toast } from "@/components/common/toast";
import { api_log } from "@/services/api_service";
import { shift_days, to_iso_date, today_parts } from "@/shared/utils/calendar_utils";
import { apply_api_error } from "@/shared/utils/error_utils";
import { format_money } from "@/shared/utils/formatters";
import type { Booking, Room } from "@/types/api";

interface Props { room: Room; guest_name: string; onClose: () => void; onBooked: (booking: Booking, log: string | null) => void }

export function BookingModal({ room, guest_name, onClose, onBooked }: Props) {
  const toast = use_toast();
  const today = today_parts();
  const [name, set_name] = useState(guest_name);
  const [contact, set_contact] = useState("");
  const [email, set_email] = useState("");
  const [address, set_address] = useState("");
  const [guests, set_guests] = useState("1");
  const [check_in, set_check_in] = useState(to_iso_date(today));
  const [check_out, set_check_out] = useState(to_iso_date(shift_days(today, 1)));
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [busy, set_busy] = useState(false);
  const nights = check_in && check_out ? Math.round((Date.parse(`${check_out}T00:00:00Z`) - Date.parse(`${check_in}T00:00:00Z`)) / 86400000) : 0;

  const save = async () => {
    if (busy) return;
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.guest_name = "Enter The Guest Name";
    if (!/^[0-9+\- ]{7,20}$/.test(contact.trim())) next.contact_number = "Enter A Valid Contact Number";
    if (address.trim().length < 5) next.address = "Enter The Home Address";
    if (!Number.isInteger(Number(guests)) || Number(guests) < 1) next.guests = "Enter The Number Of Guests";
    if (!check_in) next.check_in = "Choose The Check-In Date";
    if (!check_out || nights < 1) next.check_out = "Choose A Later Date";
    set_errors(next);
    if (Object.keys(next).length) return;
    set_busy(true);
    try {
      const { data, log } = await api_log<Booking>("/bookings", { method: "POST", body: { room_index: room.index, guest_name: name, contact_number: contact, email, address, guests: Number(guests), check_in, check_out } });
      toast.show("success", `Booked ${data.reference}`);
      onBooked(data, log);
      onClose();
    } catch (error) {
      apply_api_error(error, set_errors, (message) => toast.show("error", message));
    } finally {
      set_busy(false);
    }
  };

  return (
    <Modal open title={`Book Room ${room.room_no}`} onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" icon="check" loading={busy} onClick={save}>Confirm Booking</Button></>}>
      <p className="muted">{room.type_name} · {format_money(room.price_cents)} per night · sleeps {room.capacity}</p>
      <TextField label="Guest Name" value={name} onChange={set_name} error={errors.guest_name} maxLength={120} autoComplete="name" />
      <div className="form_row">
        <TextField label="Contact Number" value={contact} onChange={set_contact} error={errors.contact_number} inputMode="tel" maxLength={20} autoComplete="tel" />
        <TextField label="Email" type="email" value={email} onChange={set_email} error={errors.email} autoComplete="email" />
      </div>
      <TextAreaField label="Home Address" value={address} onChange={set_address} error={errors.address} maxLength={200} rows={2} autoComplete="street-address" />
      <div className="form_row">
        <TextField label="Number Of Guests" type="number" min={1} max={room.capacity} value={guests} onChange={set_guests} error={errors.guests} />
        <DateField label="Check-In" value={check_in} onChange={set_check_in} error={errors.check_in} />
        <DateField label="Until When" value={check_out} onChange={set_check_out} error={errors.check_out} />
      </div>
      <Row justify="between" className="total_line"><span>{nights > 0 ? `${nights} ${nights === 1 ? "night" : "nights"}` : "Nights"}</span><span>{format_money(Math.max(nights, 0) * room.price_cents)}</span></Row>
    </Modal>
  );
}
