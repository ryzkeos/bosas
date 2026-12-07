"use client";
import Link from "next/link";
import { useState } from "react";
import { Banner } from "@/components/common/banner";
import { Button } from "@/components/common/button";
import { DataBoundary } from "@/components/common/data_boundary";
import { DetailList } from "@/components/common/detail_list";
import { Modal } from "@/components/common/modal";
import { Row } from "@/components/common/row";
import { SectionHead } from "@/components/common/section_head";
import { StatusTag } from "@/components/common/status_tag";
import { TextField } from "@/components/common/text_field";
import { use_toast } from "@/components/common/toast";
import { ActivityFeed } from "@/components/hotel/activity_feed";
import { BookingModal } from "@/components/hotel/booking_modal";
import { HotelHero } from "@/components/hotel/hotel_hero";
import { ReceiptView } from "@/components/hotel/receipt_view";
import { RoomBrowser } from "@/components/hotel/room_browser";
import { api_data, api_log, query_string } from "@/services/api_service";
import { use_activity_feed } from "@/shared/hooks/use_activity_feed";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { display_date } from "@/shared/utils/calendar_utils";
import { apply_api_error } from "@/shared/utils/error_utils";
import { format_money } from "@/shared/utils/formatters";
import type { Booking, HotelInfo, Room } from "@/types/api";

const REFERENCE_PATTERN = /^BK\d{4,}$/;
const REFERENCE_HINT = "Use A Reference Like BK1001";

export default function GuestDeskPage() {
  const toast = use_toast();
  const feed = use_activity_feed();
  const rooms = use_async_data((signal) => api_data<Room[]>("/rooms", { signal }), []);
  const hotel = use_async_data((signal) => api_data<HotelInfo>("/hotel", { signal }), []);
  const [selected, set_selected] = useState<number | null>(null);
  const [name, set_name] = useState("");
  const [booking_open, set_booking_open] = useState(false);
  const [receipt, set_receipt] = useState<Booking | null>(null);
  const [reference, set_reference] = useState("");
  const [reference_error, set_reference_error] = useState("");
  const [found, set_found] = useState<Booking | null>(null);
  const [busy, set_busy] = useState(false);
  const room = rooms.data?.find((item) => item.index === selected);
  const normalized_reference = reference.trim().toUpperCase();

  const find = async () => {
    if (!REFERENCE_PATTERN.test(normalized_reference)) { set_reference_error(REFERENCE_HINT); return; }
    set_reference_error("");
    set_busy(true);
    try {
      const data = await api_data<Booking>("/bookings/lookup" + query_string({ reference: normalized_reference }));
      set_found(data);
      feed.push(`Booking ${data.reference} found for Room ${data.room_no} (${data.status.replace("_", " ")}).`);
    } catch (error) { set_found(null); apply_api_error(error, (fields) => set_reference_error(fields.reference ?? ""), (message) => set_reference_error(message)); }
    finally { set_busy(false); }
  };

  const cancel = async () => {
    if (!REFERENCE_PATTERN.test(normalized_reference)) { set_reference_error(REFERENCE_HINT); return; }
    set_busy(true);
    try {
      const { data, log } = await api_log<Booking>("/bookings/cancel", { method: "POST", body: { reference: normalized_reference } });
      set_found(data);
      feed.push(log);
      toast.show("success", "Booking Cancelled");
      rooms.reload();
    } catch (error) { apply_api_error(error, () => undefined, (message) => toast.show("error", message)); }
    finally { set_busy(false); }
  };

  return (
    <>
      <HotelHero settings={hotel.data?.settings} rooms={rooms.data ?? []} />
      <section className="card" aria-label="Book A Room">
        <SectionHead title="Choose Your Room" note={room ? `Selected: Room ${room.room_no}` : "Select an available room"} />
        <Row justify="between" fill wrap>
          <TextField compact label="Guest Name" value={name} onChange={set_name} autoComplete="name" maxLength={120} />
          <Button variant="primary" icon="bed" disabled={!room || room.status !== "vacant"} title={room && room.status !== "vacant" ? "Choose an available room" : undefined} onClick={() => set_booking_open(true)}>Book Selected Room</Button>
        </Row>
        <DataBoundary status={rooms.status} error={rooms.error} onRetry={rooms.reload} is_empty={(rooms.data?.length ?? 0) === 0} empty_title="No Rooms Yet" empty_body="The hotel has not set up its rooms.">
          <RoomBrowser rooms={rooms.data ?? []} selected={selected} found={null} admin={false} onPick={(item) => set_selected(item.index)} />
        </DataBoundary>
      </section>
      <section className="card" aria-label="My Booking">
        <SectionHead title="My Booking" />
        <Row justify="between" fill wrap>
          <TextField compact label="Reference No." value={reference} onChange={(value) => { set_reference(value.toUpperCase()); set_reference_error(""); }} error={reference_error || undefined} autoComplete="off" maxLength={12} />
          <Button loading={busy} onClick={find}>Find Booking</Button>
          <Button variant="danger" disabled={busy} onClick={cancel}>Cancel Booking</Button>
        </Row>
        <p className="desk_info">Enter your reference number, e.g. BK1001.</p>
        {found && (
          <div className="stack">
            <Row justify="between"><strong>{found.reference}</strong><StatusTag status={found.status} /></Row>
            <DetailList items={[["Room", `Room ${found.room_no} (${found.type_name})`], ["Check-In", display_date(found.check_in)], ["Until", display_date(found.check_out)], ["Nights", String(found.nights)], ["Total", format_money(found.total_cents)]]} />
            <Row justify="between" fill><Button onClick={() => set_receipt(found)}>View Receipt</Button></Row>
          </div>
        )}
        {!found && <Banner kind="info">Other guests&apos; names are never shown. Only your reference number opens your booking. <Link href="/login">Log in</Link> to see all your bookings.</Banner>}
      </section>
      <ActivityFeed entries={feed.entries} />
      {booking_open && room && <BookingModal room={room} guest_name={name} onClose={() => set_booking_open(false)} onBooked={(booking, message) => { feed.push(message); set_receipt(booking); set_reference(booking.reference); rooms.reload(); }} />}
      <Modal open={receipt !== null} title="Booking Receipt" onClose={() => set_receipt(null)}>{receipt && <ReceiptView booking={receipt} />}</Modal>
    </>
  );
}
