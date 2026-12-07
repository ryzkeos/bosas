"use client";
import { Button } from "@/components/common/button";
import { DetailList } from "@/components/common/detail_list";
import { Row } from "@/components/common/row";
import { SectionHead } from "@/components/common/section_head";
import { StatusTag } from "@/components/common/status_tag";
import { api_data } from "@/services/api_service";
import { display_date } from "@/shared/utils/calendar_utils";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { format_datetime, format_money } from "@/shared/utils/formatters";
import type { Booking, HotelInfo } from "@/types/api";

export function ReceiptView({ booking }: { booking: Booking }) {
  const hotel = use_async_data((signal) => api_data<HotelInfo>("/hotel", { signal }), []);
  const settings = hotel.data?.settings;
  return (
    <div className="receipt_sheet" aria-label="Booking Receipt">
      <div className="receipt_head">
        <h2>{settings?.name ?? "Hotel"}</h2>
        {settings && <p className="muted">{settings.address}, {settings.city}</p>}
        {settings && <p className="muted">{settings.contact_number}{settings.email ? ` · ${settings.email}` : ""}</p>}
        <p className="receipt_ref">{booking.reference}</p>
        <Row justify="center"><StatusTag status={booking.status} /></Row>
      </div>
      <SectionHead title="Guest" />
      <DetailList items={[["Name", booking.guest_name], ["Contact", booking.contact_number], ["Email", booking.email], ["Home Address", booking.address], ["Guests", String(booking.guests)]]} />
      <SectionHead title="Stay" />
      <DetailList items={[["Room", `Room ${booking.room_no}`], ["Index", `rooms[${booking.room_index}]`], ["Type", booking.type_name], ["Nights", String(booking.nights)], ["Check-In", `${display_date(booking.check_in)}${settings ? `, ${settings.check_in_time}` : ""}`], ["Until", `${display_date(booking.check_out)}${settings ? `, ${settings.check_out_time}` : ""}`]]} />
      <div className="stack">
        <Row justify="between"><span className="muted">Rate Per Night</span><span>{format_money(booking.price_cents)}</span></Row>
        <Row justify="between" className="total_line"><span>Total</span><span>{format_money(booking.total_cents)}</span></Row>
      </div>
      <p className="muted">Issued {format_datetime(booking.created_at)}. Show this reference number at the front desk.</p>
      <Row justify="between" fill><Button icon="printer" onClick={() => window.print()}>Print Receipt</Button></Row>
    </div>
  );
}
