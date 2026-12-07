"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { DataBoundary } from "@/components/common/data_boundary";
import { PageHead } from "@/components/common/page_head";
import { ReceiptView } from "@/components/hotel/receipt_view";
import { api_data, query_string } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import type { Booking } from "@/types/api";

export default function ReceiptPage() {
  const params = useParams<{ reference: string }>();
  const reference = params.reference;
  const booking = use_async_data((signal) => api_data<Booking>("/bookings/lookup" + query_string({ reference }), { signal }), [reference]);
  return (
    <>
      <PageHead title="Receipt" subtitle={reference} actions={<Link href="/" className="button button_secondary">Back To Rooms</Link>} />
      <DataBoundary status={booking.status} error={booking.error} onRetry={booking.reload} is_empty={!booking.data} empty_title="Booking Not Found" empty_body="Check the reference number.">
        {booking.data && <ReceiptView booking={booking.data} />}
      </DataBoundary>
    </>
  );
}
