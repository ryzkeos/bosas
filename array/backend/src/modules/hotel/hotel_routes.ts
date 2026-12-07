import { Router } from "express";
import { z } from "zod";
import { optional_auth, require_auth } from "../../core/middleware/authentication_middleware";
import { require_role } from "../../core/middleware/authorization_middleware";
import { client_ip, parse_id } from "../../shared/utils/route_utils";
import { write_audit } from "../audit/audit_service";
import { add_rooms, create_room_type, delete_room_type, get_hotel, linear_search, list_operations, list_rooms, remove_last_room, room_by_index, save_hotel, set_maintenance, traverse, update_room, update_room_type, write_operation } from "./hotel_service";

const text = (label: string, max: number) => z.string().trim().min(2, `Enter ${label}`).max(max, `Use At Most ${max} Characters`);
const optional_text = (max: number) => z.string().trim().max(max, `Use At Most ${max} Characters`).optional().nullable().transform((v) => v || null);
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use A Time Like 14:00");

const hotel_schema = z.object({
  name: text("The Hotel Name", 80), tagline: optional_text(120), address: text("The Address", 160), city: text("The City", 60),
  contact_number: z.string().trim().min(7, "Enter A Valid Contact Number").max(20).regex(/^[0-9+\- ]+$/, "Use Digits Only"),
  email: z.string().trim().email("Enter A Valid Email").optional().nullable().or(z.literal("")).transform((v) => v || null),
  description: optional_text(600), check_in_time: time, check_out_time: time,
});
const type_schema = z.object({
  name: text("The Type Name", 40), description: optional_text(200),
  price_cents: z.number({ message: "Enter The Price" }).int().min(0, "The Price Cannot Be Negative").max(100000000),
  capacity: z.number({ message: "Enter The Capacity" }).int().min(1, "Use 1 To 20").max(20, "Use 1 To 20"),
  sort_order: z.number().int().min(0).max(999).default(0),
});

export const hotel_router = Router();
const admin_only = [require_auth, require_role("admin")];
const index_param = (value: unknown) => { const n = Number(value); if (!Number.isInteger(n) || n < 0) throw new Error("bad_index"); return n; };

hotel_router.get("/hotel", (_req, res) => { res.json({ data: get_hotel() }); });

hotel_router.put("/hotel", ...admin_only, (req, res) => {
  save_hotel(hotel_schema.parse(req.body));
  write_audit(req.user!.id, "hotel_updated", "hotel", 1, null, client_ip(req));
  res.json({ data: get_hotel() });
});

hotel_router.post("/room_types", ...admin_only, (req, res) => {
  const input = type_schema.parse(req.body);
  const id = create_room_type(input);
  write_audit(req.user!.id, "room_type_created", "room_type", id, { name: input.name }, client_ip(req));
  res.status(201).json({ data: { id } });
});
hotel_router.patch("/room_types/:id", ...admin_only, (req, res) => {
  const id = parse_id(req.params.id);
  update_room_type(id, type_schema.partial().parse(req.body));
  write_audit(req.user!.id, "room_type_updated", "room_type", id, null, client_ip(req));
  res.json({ data: { ok: true } });
});
hotel_router.delete("/room_types/:id", ...admin_only, (req, res) => {
  const id = parse_id(req.params.id);
  delete_room_type(id);
  write_audit(req.user!.id, "room_type_deleted", "room_type", id, null, client_ip(req));
  res.json({ data: { ok: true } });
});

hotel_router.get("/rooms", optional_auth, (req, res) => { res.json({ data: list_rooms(req.user?.role === "admin") }); });

hotel_router.get("/rooms/traverse", optional_auth, (req, res) => {
  const count = traverse();
  const log = write_operation("TRAVERSE", `TRAVERSE visited ${count.visited} rooms, ${count.vacant} vacant.`, req.user?.id ?? null);
  res.json({ data: count, log });
});

hotel_router.get("/rooms/search", ...admin_only, (req, res) => {
  const { guest } = z.object({ guest: z.string().trim().min(2, "Enter A Guest Name").max(120) }).parse(req.query);
  const result = linear_search(guest);
  const log = write_operation("SEARCH", result.found ? `LINEAR SEARCH found ${result.room!.guest_name} at index ${result.index} after ${result.checks} check(s).` : `LINEAR SEARCH did not find "${guest}" after ${result.checks} check(s).`, req.user!.id);
  res.json({ data: result, log });
});

hotel_router.post("/rooms", ...admin_only, (req, res) => {
  const { count, type_id } = z.object({ count: z.number({ message: "Enter How Many Rooms" }).int().min(1, "Add At Least 1").max(50, "Add At Most 50"), type_id: z.number({ message: "Choose A Type" }).int().positive("Choose A Type") }).parse(req.body);
  const indexes = add_rooms(count, type_id);
  const log = write_operation("UPDATE", `RESIZE rooms grew by ${count}, indexes ${indexes[0]} to ${indexes[indexes.length - 1]}.`, req.user!.id);
  write_audit(req.user!.id, "rooms_added", "room", null, { count }, client_ip(req));
  res.status(201).json({ data: { indexes }, log });
});

hotel_router.delete("/rooms/last", ...admin_only, (req, res) => {
  const removed = remove_last_room();
  const log = write_operation("DELETE", `RESIZE removed rooms[${removed.index}] (Room ${removed.room_no}).`, req.user!.id);
  write_audit(req.user!.id, "room_removed", "room", null, removed, client_ip(req));
  res.json({ data: removed, log });
});

hotel_router.get("/rooms/:index", optional_auth, (req, res) => {
  const room = room_by_index(index_param(req.params.index));
  res.json({ data: req.user?.role === "admin" ? room : { ...room, reference: null, guest_name: null, check_in: null, check_out: null } });
});

hotel_router.patch("/rooms/:index", ...admin_only, (req, res) => {
  const index = index_param(req.params.index);
  const input = z.object({ room_no: text("The Room Number", 12).optional(), type_id: z.number().int().positive().optional() }).parse(req.body);
  update_room(index, input);
  write_audit(req.user!.id, "room_updated", "room", index, input, client_ip(req));
  res.json({ data: room_by_index(index) });
});

hotel_router.post("/rooms/:index/maintenance", ...admin_only, (req, res) => {
  const index = index_param(req.params.index);
  const { on, note } = z.object({ on: z.boolean(), note: optional_text(120) }).parse(req.body);
  const room = set_maintenance(index, on, note);
  const log = write_operation("UPDATE", `UPDATE rooms[${index}] = ${on ? "maintenance" : "vacant"} (Room ${room.room_no}).`, req.user!.id);
  write_audit(req.user!.id, on ? "maintenance_on" : "maintenance_off", "room", index, null, client_ip(req));
  res.json({ data: room_by_index(index), log });
});

hotel_router.get("/operations", ...admin_only, (_req, res) => { res.json({ data: list_operations(30) }); });
