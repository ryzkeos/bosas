"use client";
import { useEffect, useState } from "react";
import { RoleGuard } from "@/components/auth/role_guard";
import { Button } from "@/components/common/button";
import { DataBoundary } from "@/components/common/data_boundary";
import { PageHead } from "@/components/common/page_head";
import { Row } from "@/components/common/row";
import { SectionHead } from "@/components/common/section_head";
import { TextAreaField } from "@/components/common/text_area_field";
import { TextField } from "@/components/common/text_field";
import { use_toast } from "@/components/common/toast";
import { api_data } from "@/services/api_service";
import { use_async_data } from "@/shared/hooks/use_async_data";
import { apply_api_error } from "@/shared/utils/error_utils";
import type { HotelInfo } from "@/types/api";

function HotelForm({ info, onSaved }: { info: HotelInfo; onSaved: () => void }) {
  const toast = use_toast();
  const s = info.settings;
  const [name, set_name] = useState(s?.name ?? "");
  const [tagline, set_tagline] = useState(s?.tagline ?? "");
  const [address, set_address] = useState(s?.address ?? "");
  const [city, set_city] = useState(s?.city ?? "");
  const [contact, set_contact] = useState(s?.contact_number ?? "");
  const [email, set_email] = useState(s?.email ?? "");
  const [description, set_description] = useState(s?.description ?? "");
  const [check_in, set_check_in] = useState(s?.check_in_time ?? "14:00");
  const [check_out, set_check_out] = useState(s?.check_out_time ?? "12:00");
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [busy, set_busy] = useState(false);
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    set_busy(true);
    try {
      await api_data("/hotel", { method: "PUT", body: { name, tagline, address, city, contact_number: contact, email, description, check_in_time: check_in, check_out_time: check_out } });
      set_errors({});
      toast.show("success", "Hotel Info Saved");
      onSaved();
    } catch (error) { apply_api_error(error, set_errors, (message) => toast.show("error", message)); }
    finally { set_busy(false); }
  };
  return (
    <form className="card" onSubmit={save} noValidate>
      <SectionHead title="Hotel Details" note="Shown on the guest screen and every receipt" />
      <div className="form_row">
        <TextField label="Hotel Name" value={name} onChange={set_name} error={errors.name} maxLength={80} />
        <TextField label="Tagline" value={tagline} onChange={set_tagline} error={errors.tagline} maxLength={120} />
      </div>
      <div className="form_row">
        <TextField label="Address" value={address} onChange={set_address} error={errors.address} maxLength={160} />
        <TextField label="City" value={city} onChange={set_city} error={errors.city} maxLength={60} />
      </div>
      <div className="form_row">
        <TextField label="Contact Number" value={contact} onChange={set_contact} error={errors.contact_number} inputMode="tel" maxLength={20} />
        <TextField label="Email" type="email" value={email} onChange={set_email} error={errors.email} />
      </div>
      <div className="form_row">
        <TextField label="Check-In Time (HH:MM)" value={check_in} onChange={set_check_in} error={errors.check_in_time} maxLength={5} />
        <TextField label="Check-Out Time (HH:MM)" value={check_out} onChange={set_check_out} error={errors.check_out_time} maxLength={5} />
      </div>
      <TextAreaField label="Description" value={description} onChange={set_description} error={errors.description} maxLength={600} rows={3} />
      <Row justify="between" fill><Button type="submit" variant="primary" icon="check" loading={busy}>Save Hotel Info</Button></Row>
    </form>
  );
}

function Hotel() {
  const hotel = use_async_data((signal) => api_data<HotelInfo>("/hotel", { signal }), []);
  const [key, set_key] = useState(0);
  useEffect(() => { if (hotel.data) set_key((value) => value + 1); }, [hotel.data]);
  return (
    <>
      <PageHead title="Hotel Info" subtitle="The details guests see on the booking screen and receipts." />
      <DataBoundary status={hotel.status} error={hotel.error} onRetry={hotel.reload} is_empty={!hotel.data} empty_title="No Data">
        {hotel.data && <HotelForm key={key} info={hotel.data} onSaved={hotel.reload} />}
      </DataBoundary>
    </>
  );
}

export default function HotelPage() {
  return <RoleGuard roles={["admin"]}><Hotel /></RoleGuard>;
}
