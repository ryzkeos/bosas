"use client";
import { useState } from "react";
import { RoleGuard } from "@/components/auth/role_guard";
import { ConfirmDialog } from "@/components/common/confirm_dialog";
import { DataBoundary } from "@/components/common/data_boundary";
import { FilterSelect } from "@/components/common/filter_select";
import { IconButton } from "@/components/common/icon_button";
import { PageHead } from "@/components/common/page_head";
import { Pagination } from "@/components/common/pagination";
import { Row } from "@/components/common/row";
import { StatCard } from "@/components/common/stat_card";
import { TextField } from "@/components/common/text_field";
import { use_toast } from "@/components/common/toast";
import { BookingsTable } from "@/components/hotel/bookings_table";
import { api, api_data, query_string } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { apply_api_error } from "@/shared/utils/error_utils";
import { format_money, format_number } from "@/shared/utils/formatters";
import type { Booking, BookingSummary, Paged } from "@/types/api";

const STATUS_OPTIONS = [{ value: "", label: "All Bookings" }, { value: "booked", label: "Booked" }, { value: "checked_out", label: "Checked Out" }, { value: "cancelled", label: "Cancelled" }];
const PAGE_SIZE = 12;

function Bookings() {
  const toast = use_toast();
  const [search, set_search] = useState("");
  const [q, set_q] = useState("");
  const [status, set_status] = useState("");
  const [page, set_page] = useState(1);
  const [target, set_target] = useState<Booking | null>(null);
  const [busy, set_busy] = useState(false);
  const summary = use_async_data((signal) => api_data<BookingSummary>("/bookings/summary", { signal }), []);
  const list = use_async_data((signal) => api<Paged<Booking>>("/bookings" + query_string({ scope: "all", q, status, page, page_size: PAGE_SIZE }), { signal }), [q, status, page]);
  const rows = list.data?.data ?? [];
  const confirm = async () => {
    if (!target) return;
    set_busy(true);
    try {
      await api_data(`/bookings/${target.reference}/check_out`, { method: "POST", body: {} });
      toast.show("success", "Guest Checked Out");
      set_target(null);
      list.reload();
      summary.reload();
    } catch (error) { apply_api_error(error, () => undefined, (message) => toast.show("error", message)); }
    finally { set_busy(false); }
  };
  return (
    <>
      <PageHead title="Bookings" subtitle="Every booking with its receipt." />
      <Row justify="around" wrap fill className="stat_grid">
        <StatCard label="Revenue" value={format_money(summary.data?.revenue_cents)} tone="success" />
        <StatCard label="Active" value={format_number(summary.data?.active)} tone="info" />
        <StatCard label="Checked Out" value={format_number(summary.data?.checked_out)} />
        <StatCard label="Cancelled" value={format_number(summary.data?.cancelled)} tone="warning" />
      </Row>
      <form className="card toolbar" role="search" onSubmit={(event) => { event.preventDefault(); set_q(search.trim()); set_page(1); }}>
        <TextField compact label="Search" type="search" value={search} onChange={set_search} autoComplete="off" />
        <IconButton icon="search" label="Search" type="submit" className="icon_button_primary" />
        <FilterSelect label="Filter By Status" value={status} onChange={(value) => { set_status(value); set_page(1); }} options={STATUS_OPTIONS} />
      </form>
      <DataBoundary status={list.status} error={list.error} onRetry={list.reload} is_empty={rows.length === 0} empty_title="No Bookings Found" empty_body="Bookings appear here as guests book rooms.">
        <BookingsTable rows={rows} admin onCheckOut={set_target} />
        <Pagination page={page} page_size={PAGE_SIZE} total={list.data?.meta.total ?? 0} onChange={set_page} />
      </DataBoundary>
      <ConfirmDialog open={target !== null} title="Check Out Guest" message={target ? `Check out ${target.guest_name} from Room ${target.room_no}?` : ""} confirm_label="Check Out" danger loading={busy} onConfirm={confirm} onClose={() => set_target(null)} />
    </>
  );
}

export default function BookingsPage() {
  return <RoleGuard roles={["admin"]}><Bookings /></RoleGuard>;
}
