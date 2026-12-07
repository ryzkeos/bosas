import { query_all, query_one, run, with_transaction } from "../../infrastructure/database/database_connection";
import { bad_request, conflict, not_found } from "../../core/errors/application_error";
import { MAX_NIGHTS } from "../../shared/constants/user_roles";
import { room_by_index, write_operation, type RoomRow } from "../hotel/hotel_service";

export interface Viewer { id: number; role: string }
export interface BookingInput { room_index: number; guest_name: string; contact_number: string; email: string | null; address: string; guests: number; check_in: string; check_out: string }

const BOOKING_COLUMNS = `b.id, b.reference, b.room_index, b.room_no, b.type_name, b.price_cents, b.guest_name, b.contact_number, b.email, b.address, b.guests,
  b.check_in, b.check_out, b.nights, b.total_cents, b.status, b.created_at, b.checked_out_at, b.cancelled_at, b.user_id`;

export function nights_between(check_in: string, check_out: string): number {
  return Math.round((Date.parse(`${check_out}T00:00:00Z`) - Date.parse(`${check_in}T00:00:00Z`)) / 86400000);
}

export function get_by_reference(reference: string) {
  const booking = query_one(`SELECT ${BOOKING_COLUMNS} FROM bookings b WHERE b.reference = ?`, reference.trim().toUpperCase());
  if (!booking) throw not_found("Booking");
  return booking;
}

export function create_booking(input: BookingInput, user_id: number | null) {
  const nights = nights_between(input.check_in, input.check_out);
  const today = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  if (input.check_in < today) throw bad_request("Check-in cannot be in the past", { check_in: "Choose Today Or Later" });
  if (nights < 1) throw bad_request("Check-out must be after check-in", { check_out: "Choose A Later Date" });
  if (nights > MAX_NIGHTS) throw bad_request(`A stay can be at most ${MAX_NIGHTS} nights`, { check_out: `Use ${MAX_NIGHTS} Nights Or Less` });
  return with_transaction(() => {
    const room: RoomRow = room_by_index(input.room_index);
    if (room.status !== "vacant") throw conflict(`Room ${room.room_no} is not vacant`, "room_not_vacant");
    if (input.guests > room.capacity) throw bad_request(`Room ${room.room_no} fits up to ${room.capacity} guests`, { guests: `Use ${room.capacity} Or Less` });
    const now = new Date().toISOString();
    const id = run(
      `INSERT INTO bookings (room_id, room_index, room_no, type_name, price_cents, guest_name, contact_number, email, address, guests, check_in, check_out, nights, total_cents, user_id, created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      room.id, room.index, room.room_no, room.type_name, room.price_cents, input.guest_name, input.contact_number, input.email, input.address, input.guests, input.check_in, input.check_out, nights, nights * room.price_cents, user_id, now,
    ).id;
    run("UPDATE bookings SET reference = ? WHERE id = ?", `BK${1000 + id}`, id);
    run("UPDATE rooms SET status = 'occupied', note = NULL WHERE id = ?", room.id);
    const log = write_operation("UPDATE", `UPDATE rooms[${room.index}] = "${input.guest_name}" (booked).`, user_id);
    return { booking: get_by_reference(`BK${1000 + id}`), log };
  });
}

function release(reference: string, status: "cancelled" | "checked_out", who: string, user_id: number | null) {
  return with_transaction(() => {
    const booking = query_one<{ id: number; status: string; room_id: number | null; room_index: number; guest_name: string }>("SELECT id, status, room_id, room_index, guest_name FROM bookings WHERE reference = ?", reference.trim().toUpperCase());
    if (!booking) throw not_found("Booking");
    if (booking.status !== "booked") throw conflict(`This booking is already ${booking.status.replace("_", " ")}`, "not_booked");
    const now = new Date().toISOString();
    run(status === "cancelled" ? "UPDATE bookings SET status = 'cancelled', cancelled_at = ? WHERE id = ?" : "UPDATE bookings SET status = 'checked_out', checked_out_at = ? WHERE id = ?", now, booking.id);
    if (booking.room_id) run("UPDATE rooms SET status = 'vacant' WHERE id = ?", booking.room_id);
    const log = write_operation("DELETE", `DELETE rooms[${booking.room_index}] ("${booking.guest_name}" ${who}).`, user_id);
    return { booking: get_by_reference(reference), log };
  });
}

export const cancel_booking = (reference: string, user_id: number | null) => release(reference, "cancelled", "cancelled", user_id);
export const check_out = (reference: string, user_id: number | null) => release(reference, "checked_out", "checked out", user_id);

export function edit_booking(reference: string, input: Partial<Pick<BookingInput, "guest_name" | "contact_number" | "email" | "address">>, user_id: number) {
  const booking = get_by_reference(reference) as { id: number; status: string; guest_name: string; contact_number: string; email: string | null; address: string; room_index: number };
  if (booking.status !== "booked") throw conflict("Only an active booking can be edited", "not_booked");
  run("UPDATE bookings SET guest_name = ?, contact_number = ?, email = ?, address = ? WHERE id = ?", input.guest_name ?? booking.guest_name, input.contact_number ?? booking.contact_number, input.email === undefined ? booking.email : input.email, input.address ?? booking.address, booking.id);
  const log = write_operation("UPDATE", `UPDATE rooms[${booking.room_index}] = "${input.guest_name ?? booking.guest_name}" (guest edited).`, user_id);
  return { booking: get_by_reference(reference), log };
}

export function transfer(reference: string, room_no: string, user_id: number) {
  return with_transaction(() => {
    const booking = query_one<{ id: number; status: string; room_id: number | null; room_index: number; nights: number; guests: number; guest_name: string }>("SELECT id, status, room_id, room_index, nights, guests, guest_name FROM bookings WHERE reference = ?", reference.trim().toUpperCase());
    if (!booking) throw not_found("Booking");
    if (booking.status !== "booked") throw conflict("Only an active booking can be transferred", "not_booked");
    const target = query_one<{ id: number; slot_index: number }>("SELECT id, slot_index FROM rooms WHERE room_no = ?", room_no.trim());
    if (!target) throw not_found(`Room ${room_no}`);
    const room: RoomRow = room_by_index(target.slot_index);
    if (room.status !== "vacant") throw conflict(`Room ${room.room_no} is not vacant`, "room_not_vacant");
    if (booking.guests > room.capacity) throw bad_request(`Room ${room.room_no} fits up to ${room.capacity} guests`, { room_no: "This Room Is Too Small" });
    if (booking.room_id) run("UPDATE rooms SET status = 'vacant' WHERE id = ?", booking.room_id);
    run("UPDATE rooms SET status = 'occupied', note = NULL WHERE id = ?", room.id);
    run("UPDATE bookings SET room_id = ?, room_index = ?, room_no = ?, type_name = ?, price_cents = ?, total_cents = ? WHERE id = ?", room.id, room.index, room.room_no, room.type_name, room.price_cents, room.price_cents * booking.nights, booking.id);
    const log = write_operation("UPDATE", `TRANSFER rooms[${booking.room_index}] -> rooms[${room.index}] ("${booking.guest_name}").`, user_id);
    return { booking: get_by_reference(reference), log };
  });
}

export function list_bookings(viewer: Viewer, filters: { scope_all: boolean; status: string | null; q: string | null; limit: number; offset: number }) {
  const where: string[] = [];
  const params: (string | number)[] = [];
  if (!filters.scope_all || viewer.role !== "admin") { where.push("b.user_id = ?"); params.push(viewer.id); }
  if (filters.status) { where.push("b.status = ?"); params.push(filters.status); }
  if (filters.q) { where.push("(b.reference LIKE ? OR b.guest_name LIKE ? OR b.room_no LIKE ?)"); params.push(...Array(3).fill(`%${filters.q}%`)); }
  const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const total = query_one<{ n: number }>(`SELECT COUNT(*) n FROM bookings b ${clause}`, ...params)?.n ?? 0;
  const items = query_all(`SELECT ${BOOKING_COLUMNS} FROM bookings b ${clause} ORDER BY b.id DESC LIMIT ? OFFSET ?`, ...params, filters.limit, filters.offset);
  return { items, total };
}

export function summary() {
  return query_one(
    `SELECT COUNT(*) AS bookings, COALESCE(SUM(CASE WHEN status <> 'cancelled' THEN total_cents ELSE 0 END), 0) AS revenue_cents,
       COALESCE(SUM(CASE WHEN status = 'booked' THEN 1 ELSE 0 END), 0) AS active, COALESCE(SUM(CASE WHEN status = 'checked_out' THEN 1 ELSE 0 END), 0) AS checked_out,
       COALESCE(SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END), 0) AS cancelled FROM bookings`,
  );
}
