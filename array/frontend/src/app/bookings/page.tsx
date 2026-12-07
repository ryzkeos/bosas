"use client";
import Link from "next/link";
import { useState } from "react";
import { RoleGuard } from "@/components/auth/role_guard";
import { ConfirmDialog } from "@/components/common/confirm_dialog";
import { DataBoundary } from "@/components/common/data_boundary";
import { PageHead } from "@/components/common/page_head";
import { Pagination } from "@/components/common/pagination";
import { use_toast } from "@/components/common/toast";
import { BookingsTable } from "@/components/hotel/bookings_table";
import { api, api_data, query_string } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { apply_api_error } from "@/shared/utils/error_utils";
import type { Booking, Paged } from "@/types/api";

const PAGE_SIZE = 12;

function MyBookings() {
  const toast = use_toast();
  const [page, set_page] = useState(1);
  const [target, set_target] = useState<Booking | null>(null);
  const [busy, set_busy] = useState(false);
  const list = use_async_data((signal) => api<Paged<Booking>>("/bookings" + query_string({ page, page_size: PAGE_SIZE }), { signal }), [page]);
  const rows = list.data?.data ?? [];
  const confirm = async () => {
    if (!target) return;
    set_busy(true);
    try {
      await api_data("/bookings/cancel", { method: "POST", body: { reference: target.reference } });
      toast.show("success", "Booking Cancelled");
      set_target(null);
      list.reload();
    } catch (error) { apply_api_error(error, () => undefined, (message) => toast.show("error", message)); }
    finally { set_busy(false); }
  };
  return (
    <>
      <PageHead title="My Bookings" subtitle="Your bookings and receipts." actions={<Link href="/" className="button button_primary">Book A Room</Link>} />
      <DataBoundary status={list.status} error={list.error} onRetry={list.reload} is_empty={rows.length === 0} empty_title="No Bookings Yet" empty_body="Bookings made while logged in show here." empty_action={<Link href="/" className="button button_primary">Book A Room</Link>}>
        <BookingsTable rows={rows} admin={false} onCancel={set_target} />
        <Pagination page={page} page_size={PAGE_SIZE} total={list.data?.meta.total ?? 0} onChange={set_page} />
      </DataBoundary>
      <ConfirmDialog open={target !== null} title="Cancel Booking" message={target ? `Cancel ${target.reference}? The room becomes available.` : ""} confirm_label="Cancel Booking" danger loading={busy} onConfirm={confirm} onClose={() => set_target(null)} />
    </>
  );
}

export default function MyBookingsPage() {
  return <RoleGuard><MyBookings /></RoleGuard>;
}
