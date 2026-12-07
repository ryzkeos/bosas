import { Router } from "express";
import { z } from "zod";
import { optional_auth, require_auth } from "../../core/middleware/authentication_middleware";
import { require_role } from "../../core/middleware/authorization_middleware";
import { client_ip, parse_page } from "../../shared/utils/route_utils";
import { write_audit } from "../audit/audit_service";
import { cancel_booking, check_out, create_booking, edit_booking, get_by_reference, list_bookings, summary, transfer } from "./bookings_service";

const date = (label: string) => z.string().regex(/^\d{4}-\d{2}-\d{2}$/, `Choose ${label}`);
const booking_schema = z.object({
  room_index: z.number({ message: "Choose A Room" }).int().min(0, "Choose A Room"),
  guest_name: z.string().trim().min(2, "Enter The Guest Name").max(120, "Use At Most 120 Characters"),
  contact_number: z.string().trim().min(7, "Enter A Valid Contact Number").max(20).regex(/^[0-9+\- ]+$/, "Use Digits Only"),
  email: z.string().trim().email("Enter A Valid Email").optional().nullable().or(z.literal("")).transform((v) => v || null),
  address: z.string().trim().min(5, "Enter The Home Address").max(200, "Use At Most 200 Characters"),
  guests: z.number({ message: "Enter The Number Of Guests" }).int().min(1, "Use 1 Or More").max(20, "Use 20 Or Less"),
  check_in: date("The Check-In Date"),
  check_out: date("The Check-Out Date"),
});
const reference_schema = z.object({ reference: z.string().trim().toUpperCase().regex(/^BK\d{4,}$/, "Use A Reference Like BK1001") });

export const bookings_router = Router();
const admin_only = [require_auth, require_role("admin")];

bookings_router.get("/", require_auth, (req, res) => {
  const { page, page_size, offset } = parse_page(req);
  const status = typeof req.query.status === "string" && req.query.status ? req.query.status : null;
  const q = typeof req.query.q === "string" && req.query.q.trim() ? req.query.q.trim() : null;
  const { items, total } = list_bookings(req.user!, { scope_all: req.query.scope === "all", status, q, limit: page_size, offset });
  res.json({ data: items, meta: { page, page_size, total } });
});

bookings_router.get("/summary", ...admin_only, (_req, res) => { res.json({ data: summary() }); });

bookings_router.get("/lookup", (req, res) => {
  const { reference } = reference_schema.parse({ reference: req.query.reference });
  res.json({ data: get_by_reference(reference) });
});

bookings_router.post("/", optional_auth, (req, res) => {
  const input = booking_schema.parse(req.body);
  const { booking, log } = create_booking(input, req.user?.id ?? null);
  write_audit(req.user?.id ?? null, "booking_created", "booking", (booking as { id: number }).id, { room_index: input.room_index }, client_ip(req));
  res.status(201).json({ data: booking, log });
});

bookings_router.post("/cancel", (req, res) => {
  const { reference } = reference_schema.parse(req.body);
  const { booking, log } = cancel_booking(reference, null);
  write_audit(null, "booking_cancelled", "booking", (booking as { id: number }).id, null, client_ip(req));
  res.json({ data: booking, log });
});

bookings_router.post("/:reference/check_out", ...admin_only, (req, res) => {
  const { reference } = reference_schema.parse({ reference: req.params.reference });
  const { booking, log } = check_out(reference, req.user!.id);
  write_audit(req.user!.id, "guest_checked_out", "booking", (booking as { id: number }).id, null, client_ip(req));
  res.json({ data: booking, log });
});

bookings_router.patch("/:reference", ...admin_only, (req, res) => {
  const { reference } = reference_schema.parse({ reference: req.params.reference });
  const input = booking_schema.pick({ guest_name: true, contact_number: true, email: true, address: true }).partial().parse(req.body);
  const { booking, log } = edit_booking(reference, input, req.user!.id);
  write_audit(req.user!.id, "booking_edited", "booking", (booking as { id: number }).id, null, client_ip(req));
  res.json({ data: booking, log });
});

bookings_router.post("/:reference/transfer", ...admin_only, (req, res) => {
  const { reference } = reference_schema.parse({ reference: req.params.reference });
  const { room_no } = z.object({ room_no: z.string().trim().min(1, "Enter The Room Number").max(12) }).parse(req.body);
  const { booking, log } = transfer(reference, room_no, req.user!.id);
  write_audit(req.user!.id, "guest_transferred", "booking", (booking as { id: number }).id, { room_no }, client_ip(req));
  res.json({ data: booking, log });
});
